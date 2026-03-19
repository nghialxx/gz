// Player class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width  = 32;
        this.height = 32;
        this.vx = 0;
        this.vy = 0;
        this.speed     = 5;
        this.jumpForce = 14;
        this.gravity   = 0.6;

        this.onGround = false;
        this.onLadder = false;
        this.currentLadder = null;

        this.health    = 100;
        this.maxHealth = 100;
        this.weapon    = new Weapon(Weapons.GLOCK);
        this.facingRight = true;
        this.invincible  = false;
        this.invincibleTime = 0;

        // --- Shoot mode (K) ---
        this.shootMode  = false;
        this.shootAngle = 0; // radians

        // --- Grenade mode (G) ---
        this.grenadeMode  = false;
        this.grenadeAngle = -Math.PI / 4; // 45° up-right

        // --- Punch (J) ---
        this.punchActive   = false;
        this.punchTimer    = 0;
        this.punchCooldown = 0;
        this.PUNCH_DURATION  = 14; // frames the hitbox is live
        this.PUNCH_COOLDOWN  = 38;
        this.PUNCH_RANGE     = 52;
        this.PUNCH_DAMAGE    = 30;

        // Signals read by main.js each frame
        this.pendingShot    = null;  // { angle } when shoot fires
        this.pendingGrenade = null;  // { angle } when grenade throws
        this.pendingPunch   = false; // true for one frame on J press
    }

    update(platforms, ladders, timestamp) {
        // ── Reset one-frame signals ──────────────────────────────────────
        this.pendingShot    = null;
        this.pendingGrenade = null;
        this.pendingPunch   = false;

        // ── Punch timer ──────────────────────────────────────────────────
        if (this.punchActive) {
            if (--this.punchTimer <= 0) this.punchActive = false;
        }
        if (this.punchCooldown > 0) this.punchCooldown--;

        // ── Aim-mode (Shoot / Grenade) ───────────────────────────────────
        if (this.shootMode || this.grenadeMode) {
            const rotSpeed = 0.045;

            if (this.shootMode) {
                if (Input.isKeyDown('KeyW')) this.shootAngle -= rotSpeed;
                if (Input.isKeyDown('KeyS')) this.shootAngle += rotSpeed;
                // Clamp: allow full left-right hemisphere, restrict below ground
                this.shootAngle = Math.max(-Math.PI, Math.min(Math.PI, this.shootAngle));

                if (Input.isKeyJustPressed('KeyK')) {
                    this.pendingShot = { angle: this.shootAngle };
                    this.shootMode = false;
                }
                if (Input.isKeyJustPressed('Escape')) this.shootMode = false;

            } else {
                if (Input.isKeyDown('KeyW')) this.grenadeAngle -= rotSpeed;
                if (Input.isKeyDown('KeyS')) this.grenadeAngle += rotSpeed;
                // Grenades must go upward (can't throw into floor)
                this.grenadeAngle = Math.max(-Math.PI + 0.1, Math.min(-0.05, this.grenadeAngle));

                if (Input.isKeyJustPressed('KeyG')) {
                    this.pendingGrenade = { angle: this.grenadeAngle };
                    this.grenadeMode = false;
                }
                if (Input.isKeyJustPressed('Escape')) this.grenadeMode = false;
            }

            // Still fall while aiming (can't hover indefinitely)
            if (!this.onLadder) {
                this.vy += this.gravity;
                if (this.vy > 18) this.vy = 18;
            }
            this.y += this.vy;
            this.onGround = false;
            for (const p of platforms) {
                if (this.collidesWith(p)) {
                    if (this.vy > 0) { this.y = p.y - this.height; this.vy = 0; this.onGround = true; }
                    else if (this.vy < 0) { this.y = p.y + p.height; this.vy = 0; }
                }
            }

            this.weapon.update(timestamp);
            if (this.invincible && timestamp - this.invincibleTime > 1000) this.invincible = false;
            return; // movement locked during aim
        }

        // ── Ladder logic ─────────────────────────────────────────────────
        const ladder = this._getLadder(ladders);

        if (this.onLadder) {
            if (!ladder) {
                // Stepped off the side
                this.onLadder = false;
                this.currentLadder = null;
            } else {
                this.vy = 0;
                this.vx = 0;
                if (Input.isKeyDown('KeyW')) this.vy = -4;
                if (Input.isKeyDown('KeyS')) this.vy = 4;

                this.y += this.vy;

                // Snap X to ladder centre
                this.x = this.currentLadder.x + this.currentLadder.width / 2 - this.width / 2;

                // Reached the top — step off onto upper floor
                if (this.y < this.currentLadder.y) {
                    this.y = this.currentLadder.y;
                    this.onLadder = false;
                    this.currentLadder = null;
                }
                // Reached the bottom — let gravity take over
                if (this.y + this.height > this.currentLadder.y + this.currentLadder.height) {
                    this.onLadder = false;
                    this.currentLadder = null;
                }

                // Jump off ladder
                if (Input.isKeyJustPressed('Space')) {
                    this.vy = -this.jumpForce;
                    this.onLadder = false;
                    this.currentLadder = null;
                }

                // Enter shoot mode from ladder
                if (Input.isKeyJustPressed('KeyK')) {
                    this.shootMode = true;
                    this.shootAngle = this.facingRight ? 0 : Math.PI;
                }
                if (Input.isKeyJustPressed('KeyG')) {
                    this.grenadeMode = true;
                    this.grenadeAngle = this.facingRight ? -Math.PI / 4 : -Math.PI * 3 / 4;
                }
                if (Input.isKeyJustPressed('KeyJ') && this.punchCooldown <= 0) {
                    this.punchActive = true;
                    this.punchTimer  = this.PUNCH_DURATION;
                    this.punchCooldown = this.PUNCH_COOLDOWN;
                    this.pendingPunch = true;
                }

                this.weapon.update(timestamp);
                if (this.invincible && timestamp - this.invincibleTime > 1000) this.invincible = false;
                return;
            }
        }

        // Grab ladder: player centre X within ladder, pressing W
        if (!this.onLadder && ladder && Input.isKeyDown('KeyW')) {
            this.onLadder = true;
            this.currentLadder = ladder;
            this.vy = -4;
            this.y += this.vy;
            this.x = ladder.x + ladder.width / 2 - this.width / 2;

            this.weapon.update(timestamp);
            if (this.invincible && timestamp - this.invincibleTime > 1000) this.invincible = false;
            return;
        }

        // ── Normal movement ──────────────────────────────────────────────
        this.vx = 0;
        if (Input.isKeyDown('KeyA')) { this.vx = -this.speed; this.facingRight = false; }
        if (Input.isKeyDown('KeyD')) { this.vx = this.speed;  this.facingRight = true;  }

        // Gravity & jump
        this.vy += this.gravity;
        if (this.vy > 18) this.vy = 18;
        if (Input.isKeyJustPressed('Space') && this.onGround) {
            this.vy = -this.jumpForce;
            this.onGround = false;
        }

        // Horizontal move + collide
        this.x += this.vx;
        for (const p of platforms) {
            if (this.collidesWith(p)) {
                if (this.vx > 0) this.x = p.x - this.width;
                else if (this.vx < 0) this.x = p.x + p.width;
                this.vx = 0;
            }
        }

        // Vertical move + collide
        this.y += this.vy;
        this.onGround = false;
        for (const p of platforms) {
            if (this.collidesWith(p)) {
                if (this.vy > 0) { this.y = p.y - this.height; this.vy = 0; this.onGround = true; }
                else if (this.vy < 0) { this.y = p.y + p.height; this.vy = 0; }
            }
        }

        // ── Combat actions ───────────────────────────────────────────────
        // J — Punch
        if (Input.isKeyJustPressed('KeyJ') && this.punchCooldown <= 0) {
            this.punchActive = true;
            this.punchTimer  = this.PUNCH_DURATION;
            this.punchCooldown = this.PUNCH_COOLDOWN;
            this.pendingPunch = true;
        }

        // K — Enter shoot mode
        if (Input.isKeyJustPressed('KeyK') && !this.grenadeMode) {
            this.shootMode  = true;
            this.shootAngle = this.facingRight ? 0 : Math.PI;
        }

        // G — Enter grenade throw mode
        if (Input.isKeyJustPressed('KeyG') && !this.shootMode) {
            this.grenadeMode  = true;
            this.grenadeAngle = this.facingRight ? -Math.PI / 4 : -Math.PI * 3 / 4;
        }

        // R — Reload
        if (Input.isKeyDown('KeyR')) this.weapon.reload(timestamp);

        this.weapon.update(timestamp);
        if (this.invincible && timestamp - this.invincibleTime > 1000) this.invincible = false;
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    _getLadder(ladders) {
        const cx = this.x + this.width / 2;
        for (const l of ladders) {
            if (cx > l.x && cx < l.x + l.width &&
                this.y + this.height > l.y &&
                this.y < l.y + l.height) {
                return l;
            }
        }
        return null;
    }

    collidesWith(rect) {
        return this.x < rect.x + rect.width  &&
               this.x + this.width  > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }

    takeDamage(amount, timestamp) {
        if (this.invincible) return false;
        this.health -= amount;
        this.invincible = true;
        this.invincibleTime = timestamp;
        if (this.health <= 0) { this.health = 0; return true; }
        return false;
    }

    // Returns world-space hitbox for the current punch, or null
    getPunchHitbox() {
        if (!this.punchActive) return null;
        const r = this.PUNCH_RANGE;
        return this.facingRight
            ? { x: this.x + this.width, y: this.y + 4, width: r, height: this.height - 8 }
            : { x: this.x - r,          y: this.y + 4, width: r, height: this.height - 8 };
    }

    // ── Draw ──────────────────────────────────────────────────────────────
    draw(ctx, cameraY) {
        const sy = this.y - cameraY;

        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) ctx.globalAlpha = 0.45;

        // Body
        ctx.fillStyle = this.shootMode ? '#44aaff' : this.grenadeMode ? '#ffaa44' : '#3399ff';
        ctx.shadowColor = '#0066cc';
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x, sy, this.width, this.height);
        ctx.shadowBlur = 0;

        // Arm
        ctx.fillStyle = '#2266aa';
        const armX = this.facingRight ? this.x + this.width - 8 : this.x - 4;
        ctx.fillRect(armX, sy + this.height / 2 - 4, 12, 8);

        // Eyes
        ctx.fillStyle = '#fff';
        const eyeX = this.facingRight ? this.x + 18 : this.x + 6;
        ctx.fillRect(eyeX, sy + 8, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(eyeX + 2, sy + 10, 2, 3);

        // Ladder grip visual
        if (this.onLadder) {
            ctx.fillStyle = '#9a7040';
            ctx.fillRect(this.x + 3,  sy + 5,  9, 4);
            ctx.fillRect(this.x + 20, sy + 18, 9, 4);
        }

        // Punch flash
        if (this.punchActive) {
            ctx.fillStyle = 'rgba(255, 210, 50, 0.55)';
            const ph = this.getPunchHitbox();
            if (ph) ctx.fillRect(ph.x, ph.y - cameraY, ph.width, ph.height);
        }

        ctx.globalAlpha = 1;

        // ── Aim arrow ────────────────────────────────────────────────────
        if (this.shootMode) {
            this._drawAimArrow(ctx, cameraY, this.shootAngle, '#00ffaa', 'SHOOT');
        }
        if (this.grenadeMode) {
            this._drawAimArrow(ctx, cameraY, this.grenadeAngle, '#ffaa00', 'GRENADE');
            this._drawGrenadeArc(ctx, cameraY, this.grenadeAngle);
        }

        // Health bar
        const hbW = 40;
        const hp  = this.health / this.maxHealth;
        const hbX = this.x + this.width / 2 - hbW / 2;
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(hbX, sy - 12, hbW, 6);
        ctx.fillStyle = hp > 0.5 ? '#00ff88' : hp > 0.25 ? '#ffaa00' : '#ff3366';
        ctx.fillRect(hbX, sy - 12, hbW * hp, 6);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.strokeRect(hbX, sy - 12, hbW, 6);
    }

    _drawAimArrow(ctx, cameraY, angle, color, label) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 - cameraY;
        const len = 64;
        const ex  = cx + Math.cos(angle) * len;
        const ey  = cy + Math.sin(angle) * len;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle   = color;
        ctx.lineWidth   = 3;
        ctx.shadowColor = color;
        ctx.shadowBlur  = 10;

        // Shaft
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Arrowhead
        ctx.translate(ex, ey);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-13, -6);
        ctx.lineTo(-13,  6);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
        ctx.shadowBlur = 0;

        // Mode label near arrow tip
        ctx.font = 'bold 10px Courier New';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, ex, ey - 12);
        ctx.textAlign = 'left';
    }

    _drawGrenadeArc(ctx, cameraY, angle) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const spd = 13;
        let vx = Math.cos(angle) * spd;
        let vy = Math.sin(angle) * spd;
        let px = cx, py = cy;

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 170, 0, 0.38)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(px, py - cameraY);
        for (let t = 0; t < 70; t++) {
            px += vx; py += vy; vy += 0.5;
            ctx.lineTo(px, py - cameraY);
            if (py > this.y + 500) break;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }
}
