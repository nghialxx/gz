// Enemy (Zombie) class
class Zombie {
    constructor(x, y, health = 50) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.vx = 0;
        this.vy = 0;
        this.speed = 1.5 + Math.random() * 0.5;
        this.health = health;
        this.maxHealth = health;
        this.damage = 10;
        this.gravity = 0.6;
        this.onGround = false;
        this.active = true;
        this.attackCooldown = 0;
        this.jumpCooldown = 0;
    }
    
    update(player, platforms, timestamp) {
        if (!this.active) return;
        
        // Move towards player
        const dx = player.x - this.x;
        
        if (Math.abs(dx) > 5) {
            this.vx = dx > 0 ? this.speed : -this.speed;
        } else {
            this.vx = 0;
        }
        
        // Jump if player is above and on ground
        if (player.y < this.y - 50 && this.onGround && this.jumpCooldown <= 0) {
            this.vy = -12;
            this.onGround = false;
            this.jumpCooldown = 60;
        }
        
        // Apply gravity
        this.vy += this.gravity;
        if (this.vy > 15) this.vy = 15;
        
        // Move horizontally
        this.x += this.vx;
        
        // Check horizontal collisions
        for (const platform of platforms) {
            if (this.collidesWith(platform)) {
                if (this.vx > 0) {
                    this.x = platform.x - this.width;
                } else if (this.vx < 0) {
                    this.x = platform.x + platform.width;
                }
                
                // Try to jump over obstacles
                if (this.onGround && this.jumpCooldown <= 0) {
                    this.vy = -10;
                    this.onGround = false;
                    this.jumpCooldown = 30;
                }
            }
        }
        
        // Move vertically
        this.y += this.vy;
        this.onGround = false;
        
        // Check vertical collisions
        for (const platform of platforms) {
            if (this.collidesWith(platform)) {
                if (this.vy > 0) {
                    this.y = platform.y - this.height;
                    this.vy = 0;
                    this.onGround = true;
                } else if (this.vy < 0) {
                    this.y = platform.y + platform.height;
                    this.vy = 0;
                }
            }
        }
        
        // Update cooldowns
        if (this.jumpCooldown > 0) this.jumpCooldown--;
        if (this.attackCooldown > 0) this.attackCooldown--;
        
        // Check collision with player for damage
        if (this.collidesWith(player) && this.attackCooldown <= 0) {
            player.takeDamage(this.damage, timestamp);
            this.attackCooldown = 60;
        }
    }
    
    collidesWith(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }
    
    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.active = false;
            return true;
        }
        return false;
    }
    
    draw(ctx, cameraY) {
        if (!this.active) return;
        
        const screenY = this.y - cameraY;
        
        // Draw body
        ctx.fillStyle = '#cc3333';
        ctx.shadowColor = '#990000';
        ctx.shadowBlur = 8;
        ctx.fillRect(this.x, screenY, this.width, this.height);
        ctx.shadowBlur = 0;
        
        // Draw angry eyes
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(this.x + 4, screenY + 6, 8, 6);
        ctx.fillRect(this.x + 18, screenY + 6, 8, 6);
        
        // Draw mouth
        ctx.fillStyle = '#660000';
        ctx.fillRect(this.x + 6, screenY + 20, 18, 4);
        
        // Draw health bar
        const healthBarWidth = 30;
        const healthPercent = this.health / this.maxHealth;
        
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(this.x, screenY - 8, healthBarWidth, 4);
        
        ctx.fillStyle = '#ff3366';
        ctx.fillRect(this.x, screenY - 8, healthBarWidth * healthPercent, 4);
    }
}