// Main Game Controller
const Game = {
    canvas: null,
    ctx: null,
    width: 900,
    height: 650,
    
    player: null,
    map: null,
    enemies: [],
    bullets: [],
    
    cameraY: 0,
    kills: 0,
    currentFloor: 1,
    
    state: 'start', // 'start', 'playing', 'gameover'
    lastTime: 0,
    spawnTimer: 0,
    
    init() {
        this.canvas = document.getElementById('gameCanvas');
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx = this.canvas.getContext('2d');
        
        Input.init(this.canvas);
        UI.init();
        
        // Click handler for canvas buttons
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            if (this.state === 'start' && this.startBtnRect) {
                if (x > this.startBtnRect.x && x < this.startBtnRect.x + this.startBtnRect.w &&
                    y > this.startBtnRect.y && y < this.startBtnRect.y + this.startBtnRect.h) {
                    this.startGame();
                }
            } else if (this.state === 'gameover' && this.restartBtnRect) {
                if (x > this.restartBtnRect.x && x < this.restartBtnRect.x + this.restartBtnRect.w &&
                    y > this.restartBtnRect.y && y < this.restartBtnRect.y + this.restartBtnRect.h) {
                    this.startGame();
                }
            }
        });
        
        // Prevent right-click context menu
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Initial render
        this.renderStartScreen();
    },
    
    renderStartScreen() {
        const ctx = this.ctx;
        const cx = this.width / 2;
        const cy = this.height / 2;
        
        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, this.width, this.height);
        
        ctx.font = '200 32px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('HIGH RISE', cx, cy - 50);
        
        ctx.font = '400 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#444';
        ctx.fillText('ZOMBIE SHOOTER', cx, cy - 30);
        
        ctx.font = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#333';
        const controls = ['WASD / Arrow Keys - Move & Jump', 'Mouse - Aim & Shoot', 'R - Reload'];
        controls.forEach((text, i) => {
            ctx.fillText(text, cx, cy + 20 + i * 16);
        });
        
        // Button - centered
        const btnW = 120;
        const btnH = 28;
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - btnW/2, cy + 70, btnW, btnH);
        ctx.font = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#080808';
        ctx.fillText('START GAME', cx, cy + 89);
        
        // Update click handler for new button position
        this.startBtnRect = { x: cx - btnW/2, y: cy + 70, w: btnW, h: btnH };
        
        ctx.textAlign = 'left';
    },
    
    startGame() {
        // Reset game state
        this.map = new GameMap(this.width, this.height);
        this.map.generate(10);
        
        this.player = new Player(this.width / 2 - 16, -30);
        this.enemies = [];
        this.bullets = [];
        this.cameraY = 0;
        this.kills = 0;
        this.currentFloor = 1;
        this.spawnTimer = 0;
        
        // Spawn initial zombies
        this.spawnZombie(1);
        this.spawnZombie(1);
        
        this.state = 'playing';
        this.lastTime = performance.now();
        
        // Start game loop
        requestAnimationFrame((t) => this.gameLoop(t));
    },
    
    gameLoop(timestamp) {
        if (this.state !== 'playing') return;
        
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        this.update(timestamp);
        this.render(timestamp);
        
        requestAnimationFrame((t) => this.gameLoop(t));
    },
    
    update(timestamp) {
        // Update player
        this.player.update(this.map.platforms, timestamp);
        
        // Camera follow player
        const targetCameraY = this.player.y - this.height / 2;
        this.cameraY += (targetCameraY - this.cameraY) * 0.1;
        
        // Clamp camera
        if (this.cameraY > 0) this.cameraY = 0;
        if (this.cameraY < -this.map.totalHeight + this.height) {
            this.cameraY = -this.map.totalHeight + this.height;
        }
        
        // Update current floor
        this.currentFloor = Math.max(1, Math.floor(-this.player.y / 200) + 1);
        
        // Shooting
        if (Input.isMouseDown()) {
            const bullet = this.player.shoot(timestamp, this.cameraY);
            if (bullet) {
                this.bullets.push(bullet);
            }
        }
        
        // Auto-reload when empty
        if (this.player.weapon.currentAmmo === 0 && !this.player.weapon.isReloading) {
            this.player.weapon.reload(timestamp);
        }
        
        // Update bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].update();
            
            if (!this.bullets[i].active) {
                this.bullets.splice(i, 1);
                continue;
            }
            
            // Check collision with enemies
            for (const enemy of this.enemies) {
                if (this.bullets[i] && this.bullets[i].checkCollision(enemy)) {
                    if (enemy.takeDamage(this.bullets[i].damage)) {
                        this.kills++;
                        // Spawn new zombie on same floor
                        this.spawnZombie(this.currentFloor);
                    }
                    this.bullets[i].active = false;
                    break;
                }
            }
        }
        
        // Update enemies
        for (const enemy of this.enemies) {
            enemy.update(this.player, this.map.platforms, timestamp);
        }
        
        // Remove dead enemies
        this.enemies = this.enemies.filter(e => e.active);
        
        // Spawn zombies periodically
        this.spawnTimer++;
        if (this.spawnTimer > 300) { // Every 5 seconds
            this.spawnTimer = 0;
            this.spawnZombie(this.currentFloor);
            
            // Also spawn on nearby floors
            if (Math.random() > 0.5 && this.currentFloor > 1) {
                this.spawnZombie(this.currentFloor - 1);
            }
        }
        
        // Check player death
        if (this.player.health <= 0) {
            this.state = 'gameover';
            this.renderGameOverScreen();
        }
    },
    
    render(timestamp) {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // Draw map
        this.map.draw(this.ctx, this.cameraY);
        
        // Draw bullets
        for (const bullet of this.bullets) {
            bullet.draw(this.ctx, this.cameraY);
        }
        
        // Draw enemies
        for (const enemy of this.enemies) {
            enemy.draw(this.ctx, this.cameraY);
        }
        
        // Draw player
        this.player.draw(this.ctx, this.cameraY);
        
        // Draw crosshair
        this.drawCrosshair();
        
        // Draw UI
        this.drawUI(timestamp);
    },
    
    drawUI(timestamp) {
        const ctx = this.ctx;
        const weapon = this.player.weapon;
        
        ctx.font = '11px "JetBrains Mono", "Fira Code", monospace';
        
        // Weapon name (top left)
        ctx.fillStyle = '#555';
        ctx.fillText('GLOCK 17', 24, 36);
        
        // Ammo display
        const ammo = weapon.getAmmoText();
        ctx.font = '32px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = ammo.current === 0 ? '#ff3366' : '#fff';
        ctx.fillText(ammo.current, 24, 68);
        
        ctx.font = '20px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#333';
        ctx.fillText('/', 50, 52);
        
        ctx.font = '18px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#444';
        ctx.fillText(ammo.reserve, 58, 50);
        
        // Reload bar
        if (weapon.isReloading) {
            const progress = weapon.getReloadProgress(timestamp);
            ctx.fillStyle = '#222';
            ctx.fillRect(24, 76, 80, 2);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(24, 76, 80 * progress, 2);
        }
        
        // Score info (top right)
        ctx.font = '11px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#555';
        ctx.textAlign = 'right';
        ctx.fillText('KILLS', 876, 36);
        ctx.fillText('FLOOR', 876, 56);
        
        ctx.fillStyle = '#fff';
        ctx.fillText(this.kills, 876, 48);
        ctx.fillText(this.currentFloor, 876, 68);
        
        ctx.textAlign = 'left';
    },
    
    renderGameOverScreen() {
        const ctx = this.ctx;
        const cx = this.width / 2;
        const cy = this.height / 2;
        
        // Darken background
        ctx.fillStyle = 'rgba(8, 8, 8, 0.85)';
        ctx.fillRect(0, 0, this.width, this.height);
        
        ctx.textAlign = 'center';
        
        ctx.font = '200 36px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#ff3366';
        ctx.fillText('GAME OVER', cx, cy - 30);
        
        ctx.font = '400 13px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#555';
        ctx.fillText(`You reached Floor ${this.currentFloor}`, cx, cy + 15);
        ctx.fillText(`Kills: ${this.kills}`, cx, cy + 40);
        
        // Button - centered
        const btnW = 100;
        const btnH = 28;
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - btnW/2, cy + 70, btnW, btnH);
        ctx.font = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#080808';
        ctx.fillText('RESTART', cx, cy + 89);
        
        // Update click handler for new button position
        this.restartBtnRect = { x: cx - btnW/2, y: cy + 70, w: btnW, h: btnH };
        
        ctx.textAlign = 'left';
    },
    
    drawCrosshair() {
        const mousePos = Input.getMousePos();
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        this.ctx.lineWidth = 1;
        
        // Crosshair
        this.ctx.beginPath();
        this.ctx.moveTo(mousePos.x - 10, mousePos.y);
        this.ctx.lineTo(mousePos.x - 4, mousePos.y);
        this.ctx.moveTo(mousePos.x + 4, mousePos.y);
        this.ctx.lineTo(mousePos.x + 10, mousePos.y);
        this.ctx.moveTo(mousePos.x, mousePos.y - 10);
        this.ctx.lineTo(mousePos.x, mousePos.y - 4);
        this.ctx.moveTo(mousePos.x, mousePos.y + 4);
        this.ctx.lineTo(mousePos.x, mousePos.y + 10);
        this.ctx.stroke();
        
        // Center dot
        this.ctx.fillStyle = '#00ffaa';
        this.ctx.beginPath();
        this.ctx.arc(mousePos.x, mousePos.y, 2, 0, Math.PI * 2);
        this.ctx.fill();
    },
    
    spawnZombie(floor) {
        const spawn = this.map.getSpawnPoint(floor);
        if (spawn) {
            const health = 40 + floor * 10; // Zombies get stronger on higher floors
            const zombie = new Zombie(spawn.x, spawn.y, health);
            this.enemies.push(zombie);
        }
    }
};

// Initialize game when page loads
window.addEventListener('load', () => {
    Game.init();
});