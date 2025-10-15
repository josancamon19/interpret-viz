"""FastAPI server for brain visualization."""
import asyncio
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn

from src.models.manager import ModelManager
from src.inference.activations import ActivationExtractor
from src.inference.session import SessionManager, SessionStatus


# Pydantic models for API
class CreateSessionRequest(BaseModel):
    model_id: str
    prompt: str
    use_real_model: bool = False  # Flag to try real TransformerLens


class CreateSessionResponse(BaseModel):
    session_id: str
    status: str


# Initialize FastAPI app
app = FastAPI(title="Brain Visualization API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize managers
model_manager = ModelManager()
session_manager = SessionManager()
activation_extractor = ActivationExtractor()


@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Brain Visualization API", "docs": "/docs"}


@app.get("/api/models")
async def list_models():
    """List all available models."""
    return {"models": model_manager.list_models()}


@app.post("/api/sessions/create", response_model=CreateSessionResponse)
async def create_session(request: CreateSessionRequest):
    """Create a new inference session."""
    
    # Validate model exists
    config = model_manager.get_config(request.model_id)
    if not config:
        raise HTTPException(status_code=404, detail=f"Model {request.model_id} not found")
    
    # Create session
    session = session_manager.create_session(request.model_id, request.prompt)
    
    # Start inference in background
    asyncio.create_task(run_inference(session.id, config, request.prompt, request.use_real_model))
    
    return CreateSessionResponse(
        session_id=session.id,
        status=session.status.value
    )


@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    """Get session status and info."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return {
        "id": session.id,
        "model_id": session.model_id,
        "prompt": session.prompt,
        "status": session.status.value,
        "created_at": session.created_at,
        "num_frames": session.num_frames,
        "error": session.error
    }


@app.websocket("/ws/sessions/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for streaming activations."""
    await websocket.accept()
    
    session = session_manager.get_session(session_id)
    if not session:
        await websocket.send_json({"error": "Session not found"})
        await websocket.close()
        return
    
    # Add connection
    session_manager.add_connection(session_id, websocket)
    
    try:
        # Send initial session info
        await websocket.send_json({
            "type": "session_info",
            "session_id": session_id,
            "model_id": session.model_id,
            "prompt": session.prompt,
            "status": session.status.value
        })
        
        # If activations are already cached, send them
        cached_frames = session_manager.get_cached_activations(session_id)
        if cached_frames:
            config = model_manager.get_config(session.model_id)
            await websocket.send_json({
                "type": "model_config",
                "num_layers": config.num_layers,
                "num_heads": config.num_heads,
                "hidden_size": config.hidden_size
            })
            
            # Stream frames
            for frame in cached_frames:
                await websocket.send_json({
                    "type": "activation",
                    "layer": frame.layer_idx,
                    "token_idx": frame.token_idx,
                    "token": frame.token,
                    "head_activations": frame.head_activations,
                    "mlp_activation": frame.mlp_activation,
                    "residual_norm": frame.residual_norm
                })
                await asyncio.sleep(0.05)  # Throttle for visualization
            
            await websocket.send_json({"type": "complete"})
        
        # Keep connection alive and handle client messages
        while True:
            data = await websocket.receive_text()
            # Could handle client commands here (pause, resume, etc.)
            
    except WebSocketDisconnect:
        session_manager.remove_connection(session_id, websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        session_manager.remove_connection(session_id, websocket)


async def run_inference(session_id: str, config, prompt: str, use_real_model: bool):
    """Run inference and extract activations."""
    try:
        session_manager.update_session_status(session_id, SessionStatus.RUNNING)
        
        # Try to load real model if requested
        if use_real_model:
            success = activation_extractor.load_model(config.model_id)
            if not success:
                print("Real model loading failed, using mock activations")
        
        # Extract activations
        frames = activation_extractor.extract_activations(
            prompt,
            config.num_layers,
            config.num_heads
        )
        
        # Cache the activations
        session_manager.cache_activations(session_id, frames)
        
        # Broadcast completion
        await session_manager.broadcast_to_session(session_id, {
            "type": "inference_complete",
            "num_frames": len(frames)
        })
        
        session_manager.update_session_status(session_id, SessionStatus.COMPLETED)
        
    except Exception as e:
        print(f"Inference error: {e}")
        session_manager.update_session_status(session_id, SessionStatus.FAILED, str(e))
        await session_manager.broadcast_to_session(session_id, {
            "type": "error",
            "message": str(e)
        })


# Mount static files (UI)
ui_path = Path(__file__).parent.parent.parent / "ui"
if ui_path.exists():
    app.mount("/ui", StaticFiles(directory=str(ui_path), html=True), name="ui")
    
    @app.get("/ui")
    async def serve_ui():
        """Serve the main UI."""
        index_path = ui_path / "index.html"
        if index_path.exists():
            return FileResponse(index_path)
        return {"error": "UI not found"}


def main():
    """Run the server."""
    print("Starting Brain Visualization Server...")
    print("UI available at: http://localhost:8000/ui")
    print("API docs at: http://localhost:8000/docs")
    
    uvicorn.run(
        "src.api.server:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )


if __name__ == "__main__":
    main()

