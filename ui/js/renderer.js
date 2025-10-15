/**
 * Activation renderer - handles WebSocket communication and visualization updates
 */

class ActivationRenderer {
    constructor(brain) {
        this.brain = brain;
        this.ws = null;
        this.sessionId = null;
        this.frames = [];
        this.currentFrameIndex = 0;
        this.isPlaying = false;
        this.playbackSpeed = 5; // frames per second
        this.playbackInterval = null;
        
        this.modelConfig = null;
        
        // Callbacks
        this.onSessionInfo = null;
        this.onModelConfig = null;
        this.onActivation = null;
        this.onComplete = null;
        this.onError = null;
    }
    
    connect(sessionId) {
        this.sessionId = sessionId;
        this.frames = [];
        this.currentFrameIndex = 0;
        
        // WebSocket URL
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/sessions/${sessionId}`;
        
        console.log(`Connecting to WebSocket: ${wsUrl}`);
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
        };
        
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            if (this.onError) {
                this.onError('WebSocket connection error');
            }
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket closed');
        };
    }
    
    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.stop();
    }
    
    handleMessage(data) {
        switch (data.type) {
            case 'session_info':
                console.log('Session info:', data);
                if (this.onSessionInfo) {
                    this.onSessionInfo(data);
                }
                break;
                
            case 'model_config':
                console.log('Model config:', data);
                this.modelConfig = data;
                
                // Generate brain mesh
                this.brain.generateBrainMesh(data.num_layers, data.num_heads);
                
                if (this.onModelConfig) {
                    this.onModelConfig(data);
                }
                break;
                
            case 'activation':
                // Store frame
                this.frames.push(data);
                
                if (this.onActivation) {
                    this.onActivation(data);
                }
                break;
                
            case 'complete':
                console.log(`Received ${this.frames.length} activation frames`);
                if (this.onComplete) {
                    this.onComplete(this.frames.length);
                }
                break;
                
            case 'error':
                console.error('Server error:', data.message);
                if (this.onError) {
                    this.onError(data.message);
                }
                break;
                
            case 'inference_complete':
                console.log('Inference complete');
                break;
                
            default:
                console.log('Unknown message type:', data.type);
        }
    }
    
    play() {
        if (this.isPlaying || this.frames.length === 0) {
            return;
        }
        
        this.isPlaying = true;
        
        const frameDelay = 1000 / this.playbackSpeed;
        
        this.playbackInterval = setInterval(() => {
            if (this.currentFrameIndex < this.frames.length) {
                this.renderFrame(this.currentFrameIndex);
                this.currentFrameIndex++;
            } else {
                // Loop or stop at end
                this.stop();
            }
        }, frameDelay);
    }
    
    pause() {
        this.isPlaying = false;
        if (this.playbackInterval) {
            clearInterval(this.playbackInterval);
            this.playbackInterval = null;
        }
    }
    
    stop() {
        this.pause();
        this.currentFrameIndex = 0;
        this.brain.resetActivations();
    }
    
    stepForward() {
        if (this.currentFrameIndex < this.frames.length) {
            this.renderFrame(this.currentFrameIndex);
            this.currentFrameIndex++;
        }
    }
    
    stepBackward() {
        if (this.currentFrameIndex > 0) {
            this.currentFrameIndex--;
            this.renderFrame(this.currentFrameIndex);
        }
    }
    
    seekToFrame(index) {
        if (index >= 0 && index < this.frames.length) {
            this.currentFrameIndex = index;
            this.renderFrame(index);
        }
    }
    
    setPlaybackSpeed(speed) {
        this.playbackSpeed = speed;
        
        // Restart playback if playing
        if (this.isPlaying) {
            this.pause();
            this.play();
        }
    }
    
    renderFrame(index) {
        if (index < 0 || index >= this.frames.length) {
            return;
        }
        
        const frame = this.frames[index];
        
        // Update brain visualization
        this.brain.updateActivations(
            frame.layer,
            frame.head_activations,
            frame.mlp_activation
        );
        
        // Emit frame rendered event
        if (this.onActivation) {
            this.onActivation(frame);
        }
    }
    
    getCurrentFrame() {
        if (this.currentFrameIndex > 0 && this.currentFrameIndex <= this.frames.length) {
            return this.frames[this.currentFrameIndex - 1];
        }
        return null;
    }
    
    getTotalFrames() {
        return this.frames.length;
    }
    
    getProgress() {
        if (this.frames.length === 0) {
            return 0;
        }
        return this.currentFrameIndex / this.frames.length;
    }
}

