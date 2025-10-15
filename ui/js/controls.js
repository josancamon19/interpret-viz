/**
 * UI Controls handler
 */

class UIControls {
    constructor(renderer) {
        this.renderer = renderer;
        
        // Elements
        this.modelSelect = document.getElementById('model-select');
        this.promptInput = document.getElementById('prompt-input');
        this.useRealModelCheckbox = document.getElementById('use-real-model');
        this.runBtn = document.getElementById('run-btn');
        this.statusEl = document.getElementById('status');
        
        this.playBtn = document.getElementById('play-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.prevBtn = document.getElementById('prev-btn');
        this.nextBtn = document.getElementById('next-btn');
        
        this.speedSlider = document.getElementById('speed-slider');
        this.speedValue = document.getElementById('speed-value');
        
        this.progressText = document.getElementById('progress-text');
        this.progressFill = document.getElementById('progress-fill');
        
        // Info elements
        this.currentLayerEl = document.getElementById('current-layer');
        this.totalLayersEl = document.getElementById('total-layers');
        this.currentTokenEl = document.getElementById('current-token');
        this.currentTokenIdxEl = document.getElementById('current-token-idx');
        
        this.maxHeadEl = document.getElementById('max-head');
        this.maxActivationEl = document.getElementById('max-activation');
        this.mlpActivationEl = document.getElementById('mlp-activation');
        
        this.modelLayersEl = document.getElementById('model-layers');
        this.modelHeadsEl = document.getElementById('model-heads');
        this.modelHiddenEl = document.getElementById('model-hidden');
        
        this.setupEventListeners();
        this.loadModels();
    }
    
    setupEventListeners() {
        // Run inference
        this.runBtn.addEventListener('click', () => this.runInference());
        
        // Playback controls
        this.playBtn.addEventListener('click', () => this.play());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.prevBtn.addEventListener('click', () => this.stepBackward());
        this.nextBtn.addEventListener('click', () => this.stepForward());
        
        // Speed control
        this.speedSlider.addEventListener('input', (e) => {
            const speed = parseInt(e.target.value);
            this.speedValue.textContent = `${speed}x`;
            this.renderer.setPlaybackSpeed(speed);
        });
        
        // Update progress periodically
        setInterval(() => this.updateProgress(), 100);
    }
    
    async loadModels() {
        try {
            console.log('Fetching models from /api/models...');
            const response = await fetch('/api/models');
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('Models API response:', data);
            
            this.modelSelect.innerHTML = '';
            
            if (!data.models || data.models.length === 0) {
                this.modelSelect.innerHTML = '<option value="">No models available</option>';
                this.setStatus('No models found', 'error');
                return;
            }
            
            data.models.forEach(model => {
                const option = document.createElement('option');
                option.value = model.id;
                option.textContent = `${model.id} (${model.layers} layers, ${model.heads} heads)`;
                this.modelSelect.appendChild(option);
            });
            
            console.log('Successfully loaded models:', data.models);
            this.setStatus('Ready', 'completed');
        } catch (error) {
            console.error('Error loading models:', error);
            this.modelSelect.innerHTML = '<option value="">Error loading models</option>';
            this.setStatus(`Failed to load models: ${error.message}`, 'error');
        }
    }
    
    async runInference() {
        const modelId = this.modelSelect.value;
        const prompt = this.promptInput.value.trim();
        const useRealModel = this.useRealModelCheckbox.checked;
        
        if (!modelId) {
            this.setStatus('Please select a model', 'error');
            return;
        }
        
        if (!prompt) {
            this.setStatus('Please enter a prompt', 'error');
            return;
        }
        
        this.runBtn.disabled = true;
        this.setStatus('Creating session...', 'running');
        
        try {
            // Disconnect existing session
            this.renderer.disconnect();
            
            // Create new session
            const response = await fetch('/api/sessions/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model_id: modelId,
                    prompt: prompt,
                    use_real_model: useRealModel
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Session created:', data);
            
            this.setStatus('Connecting...', 'running');
            
            // Connect to WebSocket
            this.setupRendererCallbacks();
            this.renderer.connect(data.session_id);
            
        } catch (error) {
            console.error('Error running inference:', error);
            this.setStatus(`Error: ${error.message}`, 'error');
            this.runBtn.disabled = false;
        }
    }
    
    setupRendererCallbacks() {
        this.renderer.onSessionInfo = (data) => {
            this.setStatus('Receiving activations...', 'running');
        };
        
        this.renderer.onModelConfig = (config) => {
            this.modelLayersEl.textContent = config.num_layers;
            this.modelHeadsEl.textContent = config.num_heads;
            this.modelHiddenEl.textContent = config.hidden_size;
            this.totalLayersEl.textContent = config.num_layers;
        };
        
        this.renderer.onActivation = (frame) => {
            this.updateFrameInfo(frame);
        };
        
        this.renderer.onComplete = (numFrames) => {
            this.setStatus(`Ready! ${numFrames} frames loaded`, 'completed');
            this.runBtn.disabled = false;
            this.enablePlaybackControls();
        };
        
        this.renderer.onError = (message) => {
            this.setStatus(`Error: ${message}`, 'error');
            this.runBtn.disabled = false;
        };
    }
    
    play() {
        this.renderer.play();
        this.playBtn.disabled = true;
        this.pauseBtn.disabled = false;
    }
    
    pause() {
        this.renderer.pause();
        this.playBtn.disabled = false;
        this.pauseBtn.disabled = true;
    }
    
    stepForward() {
        this.renderer.stepForward();
        this.updateFrameInfo(this.renderer.getCurrentFrame());
    }
    
    stepBackward() {
        this.renderer.stepBackward();
        this.updateFrameInfo(this.renderer.getCurrentFrame());
    }
    
    updateFrameInfo(frame) {
        if (!frame) return;
        
        this.currentLayerEl.textContent = frame.layer + 1;
        this.currentTokenEl.textContent = frame.token;
        this.currentTokenIdxEl.textContent = frame.token_idx;
        
        // Find max head activation
        const maxActivation = Math.max(...frame.head_activations);
        const maxHeadIdx = frame.head_activations.indexOf(maxActivation);
        
        this.maxHeadEl.textContent = `Head ${maxHeadIdx + 1}`;
        this.maxActivationEl.textContent = maxActivation.toFixed(3);
        this.mlpActivationEl.textContent = frame.mlp_activation.toFixed(3);
    }
    
    updateProgress() {
        const totalFrames = this.renderer.getTotalFrames();
        const currentFrame = this.renderer.currentFrameIndex;
        const progress = this.renderer.getProgress();
        
        this.progressText.textContent = `${currentFrame} / ${totalFrames} frames`;
        this.progressFill.style.width = `${progress * 100}%`;
        
        // Auto-pause at end
        if (this.renderer.isPlaying && currentFrame >= totalFrames) {
            this.pause();
        }
    }
    
    enablePlaybackControls() {
        this.playBtn.disabled = false;
        this.prevBtn.disabled = false;
        this.nextBtn.disabled = false;
    }
    
    disablePlaybackControls() {
        this.playBtn.disabled = true;
        this.pauseBtn.disabled = true;
        this.prevBtn.disabled = true;
        this.nextBtn.disabled = true;
    }
    
    setStatus(message, type = '') {
        this.statusEl.textContent = message;
        this.statusEl.className = `status ${type}`;
    }
}

