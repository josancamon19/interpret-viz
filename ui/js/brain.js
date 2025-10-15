/**
 * Brain 3D visualization using Three.js
 */

class BrainVisualization {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.nodes = []; // Array of {layer, head, mesh, material}
        this.mlpNodes = []; // MLP nodes
        this.connections = []; // Lines between layers
        
        this.numLayers = 0;
        this.numHeads = 0;
        
        this.init();
    }
    
    init() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);
        this.scene.fog = new THREE.Fog(0x1a1a2e, 50, 150);
        
        // Camera
        const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        this.camera.position.set(0, 15, 50);
        this.camera.lookAt(0, 0, 0);
        
        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        
        // Orbit controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 20;
        this.controls.maxDistance = 100;
        
        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
        directionalLight.position.set(10, 20, 10);
        this.scene.add(directionalLight);
        
        const pointLight = new THREE.PointLight(0x667eea, 1, 100);
        pointLight.position.set(0, 10, 20);
        this.scene.add(pointLight);
        
        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
        
        // Start animation loop
        this.animate();
    }
    
    generateBrainMesh(numLayers, numHeads) {
        // Clear existing mesh
        this.clearMesh();
        
        this.numLayers = numLayers;
        this.numHeads = numHeads;
        
        // Layout parameters
        const layerSpacing = 6;
        const headSpacing = 2.5;
        const nodeRadius = 0.6;
        
        // Calculate dimensions
        const totalWidth = (numLayers - 1) * layerSpacing;
        const totalHeight = (numHeads - 1) * headSpacing;
        
        // Center the brain
        const startX = -totalWidth / 2;
        const startY = -totalHeight / 2;
        
        // Create nodes for each layer and head
        for (let layer = 0; layer < numLayers; layer++) {
            const x = startX + layer * layerSpacing;
            
            // Create attention head nodes
            for (let head = 0; head < numHeads; head++) {
                const y = startY + head * headSpacing;
                
                // Add some organic variation to positions
                const wobbleX = Math.sin(layer * 0.5 + head * 0.3) * 0.3;
                const wobbleY = Math.cos(layer * 0.3 + head * 0.5) * 0.3;
                const wobbleZ = Math.sin(layer * 0.4 + head * 0.4) * 0.5;
                
                const geometry = new THREE.SphereGeometry(nodeRadius, 16, 16);
                const material = new THREE.MeshPhongMaterial({
                    color: 0x3b82f6,
                    emissive: 0x3b82f6,
                    emissiveIntensity: 0.2,
                    shininess: 100,
                    transparent: true,
                    opacity: 0.8
                });
                
                const mesh = new THREE.Mesh(geometry, material);
                mesh.position.set(x + wobbleX, y + wobbleY, wobbleZ);
                
                this.scene.add(mesh);
                this.nodes.push({
                    layer: layer,
                    head: head,
                    mesh: mesh,
                    material: material,
                    baseColor: 0x3b82f6
                });
            }
            
            // Create MLP node (larger, positioned below heads)
            const mlpGeometry = new THREE.SphereGeometry(nodeRadius * 1.5, 20, 20);
            const mlpMaterial = new THREE.MeshPhongMaterial({
                color: 0x8b5cf6,
                emissive: 0x8b5cf6,
                emissiveIntensity: 0.2,
                shininess: 100,
                transparent: true,
                opacity: 0.8
            });
            
            const mlpMesh = new THREE.Mesh(mlpGeometry, mlpMaterial);
            mlpMesh.position.set(x, startY - headSpacing * 1.5, 0);
            
            this.scene.add(mlpMesh);
            this.mlpNodes.push({
                layer: layer,
                mesh: mlpMesh,
                material: mlpMaterial,
                baseColor: 0x8b5cf6
            });
        }
        
        // Create connections between layers
        this.createConnections();
        
        // Add layer labels
        this.addLayerLabels(numLayers, startX, layerSpacing, startY, headSpacing);
        
        console.log(`Generated brain mesh: ${numLayers} layers, ${numHeads} heads per layer`);
    }
    
    createConnections() {
        // Create faint lines connecting nodes between adjacent layers
        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0x667eea,
            transparent: true,
            opacity: 0.1
        });
        
        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            
            // Connect to next layer
            if (node.layer < this.numLayers - 1) {
                // Find some nodes in next layer to connect to
                const nextLayerNodes = this.nodes.filter(n => n.layer === node.layer + 1);
                
                // Connect to a few random nodes
                const connectCount = Math.min(3, nextLayerNodes.length);
                for (let j = 0; j < connectCount; j++) {
                    const targetNode = nextLayerNodes[Math.floor(Math.random() * nextLayerNodes.length)];
                    
                    const points = [
                        node.mesh.position,
                        targetNode.mesh.position
                    ];
                    
                    const geometry = new THREE.BufferGeometry().setFromPoints(points);
                    const line = new THREE.Line(geometry, lineMaterial);
                    this.scene.add(line);
                    this.connections.push(line);
                }
            }
        }
    }
    
    addLayerLabels(numLayers, startX, layerSpacing, startY, headSpacing) {
        // Add text sprites for layer numbers (simplified for V1)
        // In production, you'd use proper text rendering
        for (let layer = 0; layer < numLayers; layer++) {
            const x = startX + layer * layerSpacing;
            const y = startY - headSpacing * 2.5;
            
            // Create a simple marker geometry
            const markerGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
            const markerMaterial = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.3
            });
            const marker = new THREE.Mesh(markerGeometry, markerMaterial);
            marker.position.set(x, y, 0);
            this.scene.add(marker);
        }
    }
    
    updateActivations(layer, headActivations, mlpActivation) {
        // Update head nodes for this layer
        const layerNodes = this.nodes.filter(n => n.layer === layer);
        
        layerNodes.forEach((node, index) => {
            if (index < headActivations.length) {
                const activation = headActivations[index];
                const color = this.getActivationColor(activation);
                const intensity = activation * 2; // Boost for visibility
                
                node.material.color.setHex(color);
                node.material.emissive.setHex(color);
                node.material.emissiveIntensity = 0.2 + intensity * 0.8;
                
                // Animate scale slightly
                const scale = 1 + activation * 0.5;
                node.mesh.scale.set(scale, scale, scale);
            }
        });
        
        // Update MLP node
        if (layer < this.mlpNodes.length) {
            const mlpNode = this.mlpNodes[layer];
            const color = this.getActivationColor(mlpActivation);
            const intensity = mlpActivation * 2;
            
            mlpNode.material.color.setHex(color);
            mlpNode.material.emissive.setHex(color);
            mlpNode.material.emissiveIntensity = 0.2 + intensity * 0.8;
            
            const scale = 1 + mlpActivation * 0.5;
            mlpNode.mesh.scale.set(scale, scale, scale);
        }
    }
    
    resetActivations() {
        // Reset all nodes to base color
        this.nodes.forEach(node => {
            node.material.color.setHex(node.baseColor);
            node.material.emissive.setHex(node.baseColor);
            node.material.emissiveIntensity = 0.2;
            node.mesh.scale.set(1, 1, 1);
        });
        
        this.mlpNodes.forEach(node => {
            node.material.color.setHex(node.baseColor);
            node.material.emissive.setHex(node.baseColor);
            node.material.emissiveIntensity = 0.2;
            node.mesh.scale.set(1, 1, 1);
        });
    }
    
    getActivationColor(activation) {
        // Color scale: blue (low) -> purple -> pink -> orange -> yellow (high)
        if (activation < 0.25) {
            return this.lerpColor(0x3b82f6, 0x8b5cf6, activation * 4);
        } else if (activation < 0.5) {
            return this.lerpColor(0x8b5cf6, 0xec4899, (activation - 0.25) * 4);
        } else if (activation < 0.75) {
            return this.lerpColor(0xec4899, 0xf97316, (activation - 0.5) * 4);
        } else {
            return this.lerpColor(0xf97316, 0xfbbf24, (activation - 0.75) * 4);
        }
    }
    
    lerpColor(color1, color2, t) {
        // Linear interpolation between two colors
        const r1 = (color1 >> 16) & 0xff;
        const g1 = (color1 >> 8) & 0xff;
        const b1 = color1 & 0xff;
        
        const r2 = (color2 >> 16) & 0xff;
        const g2 = (color2 >> 8) & 0xff;
        const b2 = color2 & 0xff;
        
        const r = Math.round(r1 + (r2 - r1) * t);
        const g = Math.round(g1 + (g2 - g1) * t);
        const b = Math.round(b1 + (b2 - b1) * t);
        
        return (r << 16) | (g << 8) | b;
    }
    
    clearMesh() {
        // Remove all nodes and connections
        this.nodes.forEach(node => {
            this.scene.remove(node.mesh);
            node.geometry?.dispose();
            node.material?.dispose();
        });
        this.nodes = [];
        
        this.mlpNodes.forEach(node => {
            this.scene.remove(node.mesh);
            node.geometry?.dispose();
            node.material?.dispose();
        });
        this.mlpNodes = [];
        
        this.connections.forEach(line => {
            this.scene.remove(line);
            line.geometry?.dispose();
            line.material?.dispose();
        });
        this.connections = [];
    }
    
    onWindowResize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        
        // Subtle rotation animation for nodes
        const time = Date.now() * 0.0001;
        this.nodes.forEach((node, i) => {
            node.mesh.rotation.y = time + i * 0.01;
        });
    }
}

