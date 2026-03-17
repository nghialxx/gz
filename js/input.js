// Input handling module
const Input = {
    keys: {},
    mouse: { x: 0, y: 0, down: false },
    
    init(canvas) {
        // Keyboard events
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Mouse events
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.down = true;
        });
        
        canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.down = false;
        });
        
        canvas.addEventListener('mouseleave', () => {
            this.mouse.down = false;
        });
    },
    
    isKeyDown(key) {
        return this.keys[key] || false;
    },
    
    isMouseDown() {
        return this.mouse.down;
    },
    
    getMousePos() {
        return { x: this.mouse.x, y: this.mouse.y };
    }
};