// Input handling module
const Input = {
    keys: {},
    keysJustPressed: {},
    mouse: { x: 0, y: 0, down: false },

    init(canvas) {
        window.addEventListener('keydown', (e) => {
            if (!this.keys[e.code]) {
                this.keysJustPressed[e.code] = true;
            }
            this.keys[e.code] = true;
            // Prevent page scrolling for game keys
            if (['Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD',
                 'KeyJ', 'KeyK', 'KeyG', 'KeyR'].includes(e.code)) {
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Mouse (kept for UI button clicks only)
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

    // Call once per frame AFTER all isKeyJustPressed checks
    clearJustPressed() {
        this.keysJustPressed = {};
    },

    isKeyDown(key) {
        return this.keys[key] || false;
    },

    // True only during the first frame a key is held
    isKeyJustPressed(key) {
        return this.keysJustPressed[key] || false;
    },

    isMouseDown() {
        return this.mouse.down;
    },

    getMousePos() {
        return { x: this.mouse.x, y: this.mouse.y };
    }
};
