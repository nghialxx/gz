// Player class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.vx = 0;
        this.vy = 0;
        this.speed = 5;
        this.jumpForce = 14;
        this.gravity = 0.6;
        this.onGround = false;
        this.health = 100;
        this.maxHealth = 100;
        this.weapon = new Weapon(Weapons.GLOCK);
        this.facingRight = true;
        this.invincible = false;
        this.invincibleTime = 0;
    }
    
    update(platforms, timestamp) {
        // Horizontal movement
        this.vx = 0;
        if (Input.isKeyDown('KeyA') || Input.isKeyDown('ArrowLeft')) {
            this.vx = -this.speed;
            this.facingRight = false;
        }
        if (Input.isKeyDown('KeyD') || Input.isKeyDown('ArrowRight')) {
            this.vx = this.speed;
            this.facingRight = true;
        }
        
        // Jump
        if ((Input.isKeyDown('KeyW') || Input.isKeyDown('ArrowUp') || Input.isKeyDown('Space')) && this.onGround) {
            this.vy = -this.jumpForce;
            this.onGround = false;
        }
        
        // Apply gravity
        this.vy += this.gravity;
        if (this.vy > 18) this.vy = 18; // Terminal velocity
        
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
                this.vx = 0;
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
        
        // Reload
        if (Input.isKeyDown('KeyR')) {
            this.weapon.reload(timestamp);
        }
        
        // Update weapon
        this.weapon.update(timestamp);
        
        // Update invincibility
        if (this.invincible && timestamp - this.invincibleTime > 1000) {
            this.invincible = false;
        }
    }
    
    collidesWith(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }
    
    shoot(timestamp, cameraY) {
        const mousePos = Input.getMousePos();
        const playerCenterX = this.x + this.width / 2;
        const playerCenterY = this.y + this.height / 2 - cameraY;
        
        const angle = Math.atan2(mousePos.y - playerCenterY, mousePos.x - playerCenterX);
        
        if (this.weapon.shoot(timestamp)) {
            return new Bullet(
                playerCenterX,
                playerCenterY + cameraY,
                angle,
                this.weapon.damage,
                this.weapon.bulletSpeed
            );
        }
        return null;
    }
    
    takeDamage(amount, timestamp) {
        if (this.invincible) return;
        
        this.health -= amount;
        this.invincible = true;
        this.invincibleTime = timestamp;
        
        if (this.health <= 0) {
            this.health = 0;
            return true; // Player died
        }
        return false;
    }
    
    draw(ctx, cameraY) {
        const screenY = this.y - cameraY;
        
        // Flash when invincible
        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // Draw body
        ctx.fillStyle = '#3399ff';
        ctx.shadowColor = '#0066cc';
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x, screenY, this.width, this.height);
        ctx.shadowBlur = 0;
        
        // Draw face direction indicator (gun arm)
        ctx.fillStyle = '#2266aa';
        const armX = this.facingRight ? this.x + this.width - 8 : this.x - 4;
        ctx.fillRect(armX, screenY + this.height / 2 - 4, 12, 8);
        
        // Draw eyes
        ctx.fillStyle = '#fff';
        const eyeX = this.facingRight ? this.x + 18 : this.x + 6;
        ctx.fillRect(eyeX, screenY + 8, 6, 6);
        
        ctx.fillStyle = '#000';
        const pupilX = this.facingRight ? eyeX + 2 : eyeX + 2;
        ctx.fillRect(pupilX, screenY + 10, 2, 3);
        
        ctx.globalAlpha = 1;
        
        // Draw health bar
        const healthBarWidth = 40;
        const healthPercent = this.health / this.maxHealth;
        
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(this.x + this.width / 2 - healthBarWidth / 2, screenY - 12, healthBarWidth, 6);
        
        ctx.fillStyle = healthPercent > 0.5 ? '#00ff88' : healthPercent > 0.25 ? '#ffaa00' : '#ff3366';
        ctx.fillRect(this.x + this.width / 2 - healthBarWidth / 2, screenY - 12, healthBarWidth * healthPercent, 6);
        
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x + this.width / 2 - healthBarWidth / 2, screenY - 12, healthBarWidth, 6);
    }
}