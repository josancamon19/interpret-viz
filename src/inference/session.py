"""Session management for inference and activation streaming."""
import asyncio
import uuid
from typing import Dict, Optional, List
from enum import Enum
from dataclasses import dataclass, asdict
from datetime import datetime


class SessionStatus(str, Enum):
    """Session status values."""
    CREATED = "created"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class Session:
    """Inference session."""
    id: str
    model_id: str
    prompt: str
    status: SessionStatus
    created_at: str
    num_frames: int = 0
    current_frame: int = 0
    error: Optional[str] = None


class SessionManager:
    """Manages inference sessions and WebSocket connections."""
    
    def __init__(self):
        self.sessions: Dict[str, Session] = {}
        self.connections: Dict[str, List] = {}  # session_id -> list of websocket connections
        self.activation_cache: Dict[str, List] = {}  # session_id -> activation frames
    
    def create_session(self, model_id: str, prompt: str) -> Session:
        """Create a new inference session."""
        session_id = str(uuid.uuid4())
        session = Session(
            id=session_id,
            model_id=model_id,
            prompt=prompt,
            status=SessionStatus.CREATED,
            created_at=datetime.now().isoformat()
        )
        self.sessions[session_id] = session
        self.connections[session_id] = []
        return session
    
    def get_session(self, session_id: str) -> Optional[Session]:
        """Get a session by ID."""
        return self.sessions.get(session_id)
    
    def update_session_status(self, session_id: str, status: SessionStatus, error: Optional[str] = None):
        """Update session status."""
        if session_id in self.sessions:
            self.sessions[session_id].status = status
            if error:
                self.sessions[session_id].error = error
    
    def add_connection(self, session_id: str, websocket):
        """Add a WebSocket connection for a session."""
        if session_id not in self.connections:
            self.connections[session_id] = []
        self.connections[session_id].append(websocket)
    
    def remove_connection(self, session_id: str, websocket):
        """Remove a WebSocket connection."""
        if session_id in self.connections:
            if websocket in self.connections[session_id]:
                self.connections[session_id].remove(websocket)
    
    async def broadcast_to_session(self, session_id: str, message: dict):
        """Broadcast a message to all connections for a session."""
        if session_id not in self.connections:
            return
        
        # Remove closed connections
        active_connections = []
        for websocket in self.connections[session_id]:
            try:
                await websocket.send_json(message)
                active_connections.append(websocket)
            except Exception as e:
                print(f"Error sending to websocket: {e}")
        
        self.connections[session_id] = active_connections
    
    def cache_activations(self, session_id: str, frames: List):
        """Cache activation frames for a session."""
        self.activation_cache[session_id] = frames
        if session_id in self.sessions:
            self.sessions[session_id].num_frames = len(frames)
    
    def get_cached_activations(self, session_id: str) -> Optional[List]:
        """Get cached activation frames."""
        return self.activation_cache.get(session_id)

