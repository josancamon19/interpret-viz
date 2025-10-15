# 🧠 Brain Activation Visualizer

Interactive 3D visualization of transformer model activations. Watch neural networks "think" in real-time as you step through each layer and token.

![Status: Working V1](https://img.shields.io/badge/status-working%20v1-green)

## Features

- **3D Brain Visualization**: Beautiful Three.js rendered brain-like mesh showing model architecture
- **Real-time Activation Streaming**: WebSocket-based frame-by-frame activation updates
- **Interactive Playback**: Play/pause, step forward/backward, adjustable speed controls
- **Model Config Support**: Automatically loads HuggingFace model configs
- **TransformerLens Integration**: Optional real model inference or fast mock data
- **CLI Tool**: Trigger inference sessions from command line
- **Token-level Granularity**: See activations for each token as it flows through layers

## Quick Start

### 1. Install Dependencies
```bash
uv pip install -e .
```

### 2. Start the Server
```bash
./start.sh
# Or: uv run python main.py
```

### 3. Open the UI
Open your browser to [http://localhost:8000/ui](http://localhost:8000/ui)

### 4. Run Inference
- **Via UI**: Select model, enter prompt, click "Run Inference"
- **Via CLI**: 
  ```bash
  uv run python cli/send_prompt.py --prompt "The capital of France is"
  ```

## Architecture

### Backend (Python/FastAPI)
- **API Server** (`src/api/server.py`): REST API + WebSocket endpoints
- **Model Manager** (`src/models/manager.py`): Loads HuggingFace configs from `data/configs/`
- **Activation Extractor** (`src/inference/activations.py`): TransformerLens integration or mock data
- **Session Manager** (`src/inference/session.py`): Manages inference sessions and streaming

### Frontend (JavaScript/Three.js)
- **Brain Mesh** (`ui/js/brain.js`): 3D visualization with layer/head nodes
- **Renderer** (`ui/js/renderer.js`): WebSocket client and activation updates
- **Controls** (`ui/js/controls.js`): UI interactions and playback controls
- **Main** (`ui/js/main.js`): Application initialization

## How It Works

1. **Configuration Loading**: Model configs (JSON) define architecture (layers, heads, hidden size)
2. **Session Creation**: POST request creates inference session with model + prompt
3. **Inference**: Background task runs inference (real or mock) and extracts activations
4. **Streaming**: WebSocket streams activation frames layer-by-layer, token-by-token
5. **Visualization**: 3D brain mesh updates in real-time, color-coded by activation intensity
6. **Playback**: User controls timeline to step through activations

## API Endpoints

- `GET /api/models` - List available models
- `POST /api/sessions/create` - Create inference session
  ```json
  {
    "model_id": "qwen-0.6b",
    "prompt": "Hello world",
    "use_real_model": false
  }
  ```
- `GET /api/sessions/{id}` - Get session status
- `WS /ws/sessions/{id}` - WebSocket activation stream

## Adding Models

Add HuggingFace `config.json` files to `data/configs/`:

```bash
curl -o data/configs/my-model.json \
  https://huggingface.co/org/model-name/raw/main/config.json
```

Required fields: `num_hidden_layers`, `num_attention_heads`, `hidden_size`

## Configuration

Mock vs Real Inference:
- **Mock** (default): Fast synthetic activations, great for testing
- **Real**: Uses TransformerLens to load actual model (check "Use real model" in UI)

## Project Structure

```
interpret-viz/
├── src/
│   ├── api/server.py          # FastAPI server
│   ├── models/manager.py      # Model config loader
│   └── inference/
│       ├── activations.py     # Activation extraction
│       └── session.py         # Session management
├── ui/
│   ├── index.html             # Main UI
│   ├── css/style.css          # Styling
│   └── js/
│       ├── brain.js           # 3D visualization
│       ├── renderer.js        # Activation renderer
│       ├── controls.js        # UI controls
│       └── main.js            # App initialization
├── cli/
│   └── send_prompt.py         # CLI tool
├── data/configs/              # Model configurations
├── main.py                    # Server entry point
└── start.sh                   # Startup script
```

## Future Enhancements

- GPU acceleration for real models
- Attention pattern visualization
- Multi-model comparison view
- Export activation videos
- Support for larger models (>1B params)
- Token-to-token attention flows
- Interactive neuron probing

## Tech Stack

- **Backend**: FastAPI, TransformerLens, PyTorch, Uvicorn
- **Frontend**: Three.js, vanilla JavaScript
- **Communication**: WebSocket (real-time streaming)
- **Package Manager**: uv
