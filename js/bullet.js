// Bullet class
class Bullet {
    constructor(x, y, angle, damage = 25, speed = 15) {
        this.x = x;
        this.y = y;
        this.angle  = angle;
        this.speed  = speed;
        this.damage = damage;
        this.radius = 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life   = 110;
        this.active = true;
        this.trail  = [];
    }

    update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 5) this.trail.shift();

        this.x += this.vx;
        this.y += this.vy;
        if (--this.life <= 0) this.active = false;
    }

    draw(ctx, cameraY) {
        const sy = this.y - cameraY;

        // Trail
        ctx.strokeStyle = 'rgba(255, 220, 100, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < this.trail.length; i++) {
            const ty = this.trail[i].y - cameraY;
            if (i === 0) ctx.moveTo(this.trail[i].x, ty);
            else         ctx.lineTo(this.trail[i].x, ty);
        }
        ctx.stroke();

        // Bullet
        ctx.fillStyle   = '#ffdd44';
        ctx.shadowColor = '#ffaa00';
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.arc(this.x, sy, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    checkCollision(target) {
        const dx = this.x - target.x;
        const dy = this.y - target.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius + target.width / 2;
    }
}

// ── Grenade class ──────────────────────────────────────────────────────────
class Grenade {
    constructor(x, y, angle, speed = 13) {
        this.x  = x;
        this.y  = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.gravity = 0.48;
        this.radius  = 6;
        this.active  = true;
        this.exploded    = false;
        this.damageDealt = false;
        this.life = 200; // max frames before auto-explode

        this.damage          = 65;
        this.explosionRadius = 110;

        // Explosion visual
        this.showExplosion   = false;
        this.explosionTimer  = 0;
        this.EXPLOSION_FRAMES = 28;
        this.explosionX = 0;
        this.explosionY = 0;
    }

    update(platforms) {
        if (this.showExplosion) {
            if (--this.explosionTimer <= 0) {
                this.showExplosion = false;
                this.active = false;
            }
            return;
        }

        this.x  += this.vx;
        this.y  += this.vy;
        this.vy += this.gravity;
        this.life--;

        // Bounce or explode on platform contact
        let hit = false;
        for (const p of platforms) {
            if (this.x - this.radius < p.x + p.width  &&
                this.x + this.radius > p.x             &&
                this.y - this.radius < p.y + p.height  &&
                this.y + this.radius > p.y) {
                hit = true;
                break;
            }
        }

        if (hit || this.life <= 0) this._explode();
    }

    _explode() {
        this.exploded      = true;
        this.showExplosion = true;
        this.explosionTimer = this.EXPLOSION_FRAMES;
        this.explosionX = this.x;
        this.explosionY = this.y;
        this.vx = 0;
        this.vy = 0;
    }

    // Call once after explosion starts to check enemy overlap
    checkExplosionCollision(target) {
        if (!this.exploded) return false;
        const dx = this.explosionX - (target.x + target.width / 2);
        const dy = this.explosionY - (target.y + target.height / 2);
        return Math.sqrt(dx * dx + dy * dy) < this.explosionRadius;
    }

    draw(ctx, cameraY) {
        if (this.showExplosion) {
            const sx = this.explosionX;
            const sy = this.explosionY - cameraY;
            const progress = 1 - this.explosionTimer / this.EXPLOSION_FRAMES;
            const r = this.explosionRadius * progress;

            ctx.save();
            const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(r, 1));
            const a1 = Math.max(0, 0.9  - progress * 0.9);
            const a2 = Math.max(0, 0.55 - progress * 0.55);
            grad.addColorStop(0,   `rgba(255, 210, 60, ${a1})`);
            grad.addColorStop(0.4, `rgba(255, 110, 10, ${a2})`);
            grad.addColorStop(1,   'rgba(180, 40, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(r, 1), 0, Math.PI * 2);
            ctx.fill();

            // Shockwave ring
            ctx.strokeStyle = `rgba(255, 180, 50, ${Math.max(0, 0.6 - progress * 0.6)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (!this.active) return;

        const sy = this.y - cameraY;

        // Fuse warning flash
        if (this.life < 60 && Math.floor(this.life / 6) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 80, 0, 0.35)';
            ctx.beginPath();
            ctx.arc(this.x, sy, this.radius + 5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Body
        ctx.fillStyle   = '#4a8a28';
        ctx.shadowColor = '#2a5a10';
        ctx.shadowBlur  = 5;
        ctx.beginPath();
        ctx.arc(this.x, sy, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pin / lever detail
        ctx.fillStyle = '#c8c8c8';
        ctx.fillRect(this.x - 1, sy - this.radius - 4, 2, 4);
    }
}
