// Main Game Controller
const Game = {
    canvas: null,
    ctx: null,
    width:  900,
    height: 650,

    player:   null,
    map:      null,
    enemies:  [],
    bullets:  [],
    grenades: [],

    cameraY: 0,
    kills: 0,
    currentFloor: 0,

    state: 'start', // 'start' | 'playing' | 'gameover'
    lastTime:   0,
    spawnTimer: 0,

    init() {
        this.canvas = document.getElementById('gameCanvas');
        this.canvas.width  = this.width;
        this.canvas.height = this.height;
        this.ctx = this.canvas.getContext('2d');

        Input.init(this.canvas);
        UI.init();

        // UI button click handler
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            if (this.state === 'start' && this.startBtnRect) {
                const b = this.startBtnRect;
                if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) this.startGame();
            } else if (this.state === 'gameover' && this.restartBtnRect) {
                const b = this.restartBtnRect;
                if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) this.startGame();
            }
        });

        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        this.renderStartScreen();
    },

    renderStartScreen() {
        const ctx = this.ctx;
        const cx  = this.width  / 2;
        const cy  = this.height / 2;

        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.textAlign = 'center';
        ctx.font = '200 32px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#fff';
        ctx.fillText('HIGH RISE', cx, cy - 60);

        ctx.font = '400 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#444';
        ctx.fillText('ZOMBIE SHOOTER', cx, cy - 40);

        ctx.font = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#555';
        ctx.fillText('── CONTROLS ──', cx, cy - 14);

        ctx.fillStyle = '#333';
        const controls = [
            'A / D     — Move left / right',
            'W         — Climb ladder',
            'SPACE     — Jump',
            'J         — Punch (melee)',
            'K         — Aim & shoot  (W/S to adjust, K to fire)',
            'G         — Aim & throw grenade  (W/S to adjust, G to throw)',
            'R         — Reload',
        ];
        controls.forEach((line, i) => ctx.fillText(line, cx, cy + 8 + i * 15));

        const btnW = 120, btnH = 28;
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - btnW / 2, cy + 130, btnW, btnH);
        ctx.font = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#080808';
        ctx.fillText('START GAME', cx, cy + 149);

        this.startBtnRect = { x: cx - btnW / 2, y: cy + 130, w: btnW, h: btnH };
        ctx.textAlign = 'left';
    },

    startGame() {
        this.map = new GameMap(this.width, this.height);
        this.map.generate(12);

        this.player   = new Player(this.width / 2 - 16, -30);
        this.enemies  = [];
        this.bullets  = [];
        this.grenades = [];
        this.cameraY  = 0;
        this.kills    = 0;
        this.currentFloor = 0;
        this.spawnTimer   = 0;

        this.spawnZombie(1);
        this.spawnZombie(1);

        this.state    = 'playing';
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.gameLoop(t));
    },

    gameLoop(timestamp) {
        if (this.state !== 'playing') return;
        this.lastTime = timestamp;
        this.update(timestamp);
        this.render(timestamp);
        Input.clearJustPressed();
        requestAnimationFrame((t) => this.gameLoop(t));
    },

    update(timestamp) {
        // ── Player update ──────────────────────────────────────────────────
        this.player.update(this.map.platforms, this.map.ladders, timestamp);

        // ── Handle pending player actions ──────────────────────────────────
        // Shoot
        if (this.player.pendingShot) {
            const { angle } = this.player.pendingShot;
            const cx = this.player.x + this.player.width  / 2;
            const cy = this.player.y + this.player.height / 2;
            if (this.player.weapon.shoot(timestamp)) {
                this.bullets.push(new Bullet(cx, cy, angle, this.player.weapon.damage, this.player.weapon.bulletSpeed));
            }
        }

        // Grenade throw
        if (this.player.pendingGrenade) {
            const { angle } = this.player.pendingGrenade;
            const cx = this.player.x + this.player.width  / 2;
            const cy = this.player.y + this.player.height / 2;
            this.grenades.push(new Grenade(cx, cy, angle));
        }

        // Punch
        if (this.player.pendingPunch) {
            const ph = this.player.getPunchHitbox();
            if (ph) {
                for (const enemy of this.enemies) {
                    if (ph.x < enemy.x + enemy.width  &&
                        ph.x + ph.width  > enemy.x    &&
                        ph.y < enemy.y + enemy.height  &&
                        ph.y + ph.height > enemy.y) {
                        if (enemy.takeDamage(this.player.PUNCH_DAMAGE)) {
                            this.kills++;
                            this.spawnZombie(this.currentFloor);
                        }
                    }
                }
            }
        }

        // ── Camera ────────────────────────────────────────────────────────
        const targetCameraY = this.player.y - this.height / 2;
        this.cameraY += (targetCameraY - this.cameraY) * 0.1;
        if (this.cameraY > 0) this.cameraY = 0;
        const minCam = -this.map.totalHeight + this.height;
        if (this.cameraY < minCam) this.cameraY = minCam;

        // ── Current floor ──────────────────────────────────────────────────
        this.currentFloor = this.map.getFloorAt(this.player.y);

        // ── Auto-reload ────────────────────────────────────────────────────
        if (this.player.weapon.currentAmmo === 0 && !this.player.weapon.isReloading) {
            this.player.weapon.reload(timestamp);
        }

        // ── Bullets ───────────────────────────────────────────────────────
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].update();
            if (!this.bullets[i].active) { this.bullets.splice(i, 1); continue; }

            for (const enemy of this.enemies) {
                if (this.bullets[i] && this.bullets[i].checkCollision(enemy)) {
                    if (enemy.takeDamage(this.bullets[i].damage)) {
                        this.kills++;
                        this.spawnZombie(this.currentFloor);
                    }
                    this.bullets[i].active = false;
                    break;
                }
            }
        }

        // ── Grenades ──────────────────────────────────────────────────────
        for (let i = this.grenades.length - 1; i >= 0; i--) {
            const g = this.grenades[i];
            g.update(this.map.platforms);

            // Deal damage exactly once when explosion starts
            if (g.exploded && !g.damageDealt) {
                g.damageDealt = true;
                for (const enemy of this.enemies) {
                    if (g.checkExplosionCollision(enemy)) {
                        if (enemy.takeDamage(g.damage)) {
                            this.kills++;
                            this.spawnZombie(this.currentFloor);
                        }
                    }
                }
            }

            if (!g.active) this.grenades.splice(i, 1);
        }

        // ── Enemies ───────────────────────────────────────────────────────
        for (const enemy of this.enemies) {
            enemy.update(this.player, this.map.platforms, timestamp);
        }
        this.enemies = this.enemies.filter(e => e.active);

        // ── Spawn timer ───────────────────────────────────────────────────
        if (++this.spawnTimer > 300) {
            this.spawnTimer = 0;
            this.spawnZombie(this.currentFloor);
            if (Math.random() > 0.5 && this.currentFloor > 0) {
                this.spawnZombie(Math.max(0, this.currentFloor - 1));
            }
        }

        // ── Death check ───────────────────────────────────────────────────
        if (this.player.health <= 0) {
            this.state = 'gameover';
            this.renderGameOverScreen();
        }
    },

    render(timestamp) {
        this.ctx.clearRect(0, 0, this.width, this.height);

        this.map.draw(this.ctx, this.cameraY);

        for (const g of this.grenades) g.draw(this.ctx, this.cameraY);
        for (const b of this.bullets)  b.draw(this.ctx, this.cameraY);
        for (const e of this.enemies)  e.draw(this.ctx, this.cameraY);

        this.player.draw(this.ctx, this.cameraY);

        this.drawUI(timestamp);
    },

    drawUI(timestamp) {
        const ctx    = this.ctx;
        const weapon = this.player.weapon;
        const p      = this.player;

        // ── Mode banner ────────────────────────────────────────────────────
        if (p.shootMode || p.grenadeMode) {
            const label = p.shootMode ? '[ SHOOT MODE — W/S to aim, K to fire ]'
                                      : '[ GRENADE MODE — W/S to aim, G to throw ]';
            const color = p.shootMode ? '#00ffaa' : '#ffaa00';
            ctx.font      = 'bold 11px "JetBrains Mono", "Fira Code", monospace';
            ctx.fillStyle = color;
            ctx.textAlign = 'center';
            ctx.fillText(label, this.width / 2, this.height - 16);
            ctx.textAlign = 'left';
        }

        // ── Weapon / ammo (top-left) ───────────────────────────────────────
        ctx.font = '11px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#555';
        ctx.fillText('GLOCK 17', 24, 36);

        const ammo = weapon.getAmmoText();
        ctx.font      = '32px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = ammo.current === 0 ? '#ff3366' : '#fff';
        ctx.fillText(ammo.current, 24, 68);

        ctx.font      = '20px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#333';
        ctx.fillText('/', 50, 52);

        ctx.font      = '18px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#444';
        ctx.fillText(ammo.reserve, 58, 50);

        // Reload bar
        if (weapon.isReloading) {
            const prog = weapon.getReloadProgress(timestamp);
            ctx.fillStyle = '#222';
            ctx.fillRect(24, 76, 80, 2);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(24, 76, 80 * prog, 2);
        }

        // Punch cooldown indicator
        if (p.punchCooldown > 0) {
            const prog = 1 - p.punchCooldown / p.PUNCH_COOLDOWN;
            ctx.fillStyle = '#222';
            ctx.fillRect(24, 84, 50, 2);
            ctx.fillStyle = '#ff6644';
            ctx.fillRect(24, 84, 50 * prog, 2);
            ctx.font = '9px "JetBrains Mono", "Fira Code", monospace';
            ctx.fillStyle = '#555';
            ctx.fillText('PUNCH CD', 24, 96);
        }

        // ── Score (top-right) ──────────────────────────────────────────────
        ctx.font      = '11px "JetBrains Mono", "Fira Code", monospace';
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
        const cx  = this.width  / 2;
        const cy  = this.height / 2;

        ctx.fillStyle = 'rgba(8, 8, 8, 0.85)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.textAlign = 'center';

        ctx.font      = '200 36px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#ff3366';
        ctx.fillText('GAME OVER', cx, cy - 30);

        ctx.font      = '400 13px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#555';
        ctx.fillText(`You reached Floor ${this.currentFloor}`, cx, cy + 15);
        ctx.fillText(`Kills: ${this.kills}`, cx, cy + 40);

        const btnW = 100, btnH = 28;
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - btnW / 2, cy + 70, btnW, btnH);
        ctx.font      = '500 10px "JetBrains Mono", "Fira Code", monospace';
        ctx.fillStyle = '#080808';
        ctx.fillText('RESTART', cx, cy + 89);

        this.restartBtnRect = { x: cx - btnW / 2, y: cy + 70, w: btnW, h: btnH };
        ctx.textAlign = 'left';
    },

    spawnZombie(floor) {
        const spawn = this.map.getSpawnPoint(floor);
        if (spawn) {
            const health = 40 + floor * 10;
            this.enemies.push(new Zombie(spawn.x, spawn.y, health));
        }
    }
};

window.addEventListener('load', () => { Game.init(); });
