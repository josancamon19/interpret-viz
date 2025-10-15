/**
 * Main application entry point
 */

console.log('main.js loaded');

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('🧠 Brain Activation Visualizer starting...');
    console.log('Current URL:', window.location.href);
    console.log('API Base:', window.location.origin);
    
    try {
        // Create brain visualization
        console.log('Creating brain visualization...');
        const brain = new BrainVisualization('brain-canvas');
        
        // Create activation renderer
        console.log('Creating activation renderer...');
        const renderer = new ActivationRenderer(brain);
        
        // Create UI controls
        console.log('Creating UI controls...');
        const controls = new UIControls(renderer);
        
        console.log('✓ Application initialized successfully');
        
        // Make available globally for debugging
        window.brain = brain;
        window.renderer = renderer;
        window.controls = controls;
    } catch (error) {
        console.error('❌ Error initializing application:', error);
        alert('Failed to initialize application. Check console for details.');
    }
});

