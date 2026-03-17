// Bullet class
class Bullet {
    constructor(x, y, angle, damage = 25, speed = 15) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = speed;
        this.damage = damage;
        this.radius = 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 100; // Max travel distance in frames
        this.active = true;
        this.trail = [];
    }
    
    update() {
        // Store trail positions
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 5) this.trail.shift();
        
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }
    
    draw(ctx, cameraY) {
        const screenY = this.y - cameraY;
        
        // Draw trail
        ctx.strokeStyle = 'rgba(255, 220, 100, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < this.trail.length; i++) {
            const ty = this.trail[i].y - cameraY;
            if (i === 0) ctx.moveTo(this.trail[i].x, ty);
            else ctx.lineTo(this.trail[i].x, ty);
        }
        ctx.stroke();
        
        // Draw bullet
        ctx.fillStyle = '#ffdd44';
        ctx.shadowColor = '#ffaa00';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, screenY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
    
    checkCollision(target) {
        const dx = this.x - target.x;
        const dy = this.y - target.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < this.radius + target.width / 2;
    }
}