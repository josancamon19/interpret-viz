# Quick Start Guide

## 🚀 Get Started in 3 Steps

### Step 1: Start the Server
```bash
./start.sh
```

Wait for the message:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Step 2: Open Your Browser
Navigate to: **http://localhost:8000/ui**

### Step 3: Run Your First Inference

1. **Select Model**: Choose "qwen-0.6b" from the dropdown
2. **Enter Prompt**: Type something like "The capital of France is"
3. **Click "Run Inference"**: Wait for activations to load
4. **Explore**: Use the playback controls to step through layers

## 🎮 Controls Guide

### Playback Controls
- **▶ Play**: Auto-play through all frames
- **⏸ Pause**: Stop playback
- **⏮ Prev**: Go to previous frame
- **⏭ Next**: Go to next frame
- **Speed Slider**: Adjust playback speed (1-10x)

### 3D Navigation
- **Left Click + Drag**: Rotate the view
- **Right Click + Drag**: Pan the view
- **Scroll**: Zoom in/out

### Info Panel (Top Right)
- **Current Position**: Shows layer and token being visualized
- **Activation Stats**: Max activated head and values
- **Model Info**: Architecture details

## 🎨 Understanding the Visualization

### Brain Structure
- **Spherical Nodes**: Each sphere is an attention head
- **Larger Spheres**: MLP (feed-forward) layers
- **Left to Right**: Layer progression (embedding → output)
- **Top to Bottom**: Attention heads within a layer

### Color Coding
- **Blue**: Low activation (0.0 - 0.25)
- **Purple**: Low-medium activation (0.25 - 0.5)
- **Pink**: Medium-high activation (0.5 - 0.75)
- **Orange/Yellow**: High activation (0.75 - 1.0)

The brighter and larger a node, the more active it is for that token.

## 💡 Examples to Try

### Short Prompts
```
The capital of France is
```
Watch how different layers activate as the model predicts "Paris"

### Questions
```
What is 2 plus 2?
```
Observe attention patterns in mathematical reasoning

### Creative Text
```
Once upon a time in a
```
See how story continuation engages different heads

## 🛠️ CLI Usage

For automated/scripted usage:

```bash
# Basic usage
uv run python cli/send_prompt.py --prompt "Hello world"

# With real TransformerLens model (slower, first time downloads model)
uv run python cli/send_prompt.py --prompt "Hello world" --real-model

# Custom model
uv run python cli/send_prompt.py --model my-model --prompt "Test"
```

## 📊 API Usage

### List Models
```bash
curl http://localhost:8000/api/models
```

### Create Session
```bash
curl -X POST http://localhost:8000/api/sessions/create \
  -H "Content-Type: application/json" \
  -d '{"model_id": "qwen-0.6b", "prompt": "Hello", "use_real_model": false}'
```

### Check Session Status
```bash
curl http://localhost:8000/api/sessions/{session-id}
```

### WebSocket Stream
Connect to `ws://localhost:8000/ws/sessions/{session-id}` to receive:
- Session info
- Model configuration
- Activation frames (one per layer per token)
- Completion notification

## 🔧 Troubleshooting

### Server won't start
- Check port 8000 is available: `lsof -i :8000`
- Make sure dependencies are installed: `uv pip install -e .`

### Mock vs Real Model
- **Mock** (default): Fast, synthetic data, great for testing UI
- **Real**: Slower, actual model inference, needs model download

First time using `--real-model` will download the model (~500MB) which takes time.

### Performance Tips
- Use mock mode for UI testing
- Real mode best on machines with good CPU/RAM
- GPU support coming in V2

## 📁 Adding Your Own Models

1. Get the model's config.json from HuggingFace:
   ```bash
   curl -o data/configs/gpt2.json \
     https://huggingface.co/gpt2/raw/main/config.json
   ```

2. Restart the server

3. New model appears in the dropdown!

## 🎯 What to Look For

### Interesting Patterns
- **Early layers**: More diffuse, general features
- **Middle layers**: Specific patterns emerge
- **Late layers**: Focused on prediction
- **Attention heads**: Each specializes in different patterns

### Common Observations
- Some heads activate strongly for punctuation
- Others focus on semantic relationships
- Position-based patterns in early layers
- Task-specific activation in later layers

## 📚 Next Steps

- Read `IMPLEMENTATION_SUMMARY.md` for technical details
- Explore the code in `src/` and `ui/js/`
- Try different models by adding configs
- Check API docs at http://localhost:8000/docs

## 🆘 Getting Help

- Check server logs for errors
- Run `./test_system.sh` to verify everything works
- API documentation: http://localhost:8000/docs
- Review README.md for architecture details

---

**Enjoy exploring neural network activations!** 🧠✨

