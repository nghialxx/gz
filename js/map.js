// Map generator for high-rise building
class GameMap {
    constructor(canvasWidth, canvasHeight) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.platforms = [];
        this.spawnPoints = [];
        this.totalHeight = 0;
    }
    
    generate(numFloors = 10) {
        this.platforms = [];
        this.spawnPoints = [];
        
        const floorHeight = 200;
        const platformWidth = this.canvasWidth - 100;
        
        // Ground floor
        this.platforms.push({
            x: 0,
            y: 0,
            width: this.canvasWidth,
            height: 40,
            type: 'ground'
        });
        
        // Generate floors
        for (let floor = 1; floor <= numFloors; floor++) {
            const baseY = -floor * floorHeight;
            
            // Left platform
            this.platforms.push({
                x: 20,
                y: baseY,
                width: platformWidth / 2 - 30,
                height: 20,
                type: 'platform'
            });
            
            // Right platform
            this.platforms.push({
                x: this.canvasWidth / 2 + 30,
                y: baseY,
                width: platformWidth / 2 - 50,
                height: 20,
                type: 'platform'
            });
            
            // Middle platform (alternating)
            if (floor % 2 === 0) {
                this.platforms.push({
                    x: this.canvasWidth / 2 - 60,
                    y: baseY - 80,
                    width: 120,
                    height: 20,
                    type: 'platform'
                });
            }
            
            // Add spawn points for zombies
            this.spawnPoints.push({
                x: 50,
                y: baseY - 40,
                floor: floor
            });
            this.spawnPoints.push({
                x: this.canvasWidth - 80,
                y: baseY - 40,
                floor: floor
            });
        }
        
        // Add walls on sides
        for (let floor = 0; floor <= numFloors; floor++) {
            const baseY = -floor * floorHeight;
            
            // Left wall segments
            this.platforms.push({
                x: 0,
                y: baseY - floorHeight + 40,
                width: 15,
                height: floorHeight - 40,
                type: 'wall'
            });
            
            // Right wall segments
            this.platforms.push({
                x: this.canvasWidth - 15,
                y: baseY - floorHeight + 40,
                width: 15,
                height: floorHeight - 40,
                type: 'wall'
            });
        }
        
        this.totalHeight = numFloors * floorHeight;
    }
    
    draw(ctx, cameraY) {
        // Draw background gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, this.canvasHeight);
        gradient.addColorStop(0, '#0a0a14');
        gradient.addColorStop(0.5, '#0d0d1a');
        gradient.addColorStop(1, '#101020');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // Draw grid lines for atmosphere
        ctx.strokeStyle = 'rgba(30, 30, 50, 0.5)';
        ctx.lineWidth = 1;
        
        const gridSize = 50;
        const offsetY = cameraY % gridSize;
        
        for (let y = -offsetY; y < this.canvasHeight; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvasWidth, y);
            ctx.stroke();
        }
        
        for (let x = 0; x < this.canvasWidth; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvasHeight);
            ctx.stroke();
        }
        
        // Draw platforms
        for (const platform of this.platforms) {
            const screenY = platform.y - cameraY;
            
            // Skip if off screen
            if (screenY > this.canvasHeight + 50 || screenY < -platform.height - 50) continue;
            
            if (platform.type === 'ground') {
                // Ground
                ctx.fillStyle = '#1a2a1a';
                ctx.fillRect(platform.x, screenY, platform.width, platform.height);
                ctx.fillStyle = '#2a4a2a';
                ctx.fillRect(platform.x, screenY, platform.width, 5);
            } else if (platform.type === 'platform') {
                // Platform
                ctx.fillStyle = '#2a2a3a';
                ctx.fillRect(platform.x, screenY, platform.width, platform.height);
                
                // Platform top highlight
                ctx.fillStyle = '#4a4a6a';
                ctx.fillRect(platform.x, screenY, platform.width, 4);
                
                // Platform edge details
                ctx.fillStyle = '#3a3a4a';
                ctx.fillRect(platform.x, screenY + platform.height - 3, platform.width, 3);
                
                // Support beams
                ctx.fillStyle = '#1a1a2a';
                ctx.fillRect(platform.x + 10, screenY + platform.height, 8, 30);
                ctx.fillRect(platform.x + platform.width - 18, screenY + platform.height, 8, 30);
            } else if (platform.type === 'wall') {
                // Walls
                ctx.fillStyle = '#15151f';
                ctx.fillRect(platform.x, screenY, platform.width, platform.height);
            }
        }
        
        // Draw floor numbers
        ctx.font = 'bold 24px Courier New';
        ctx.fillStyle = 'rgba(100, 100, 140, 0.3)';
        ctx.textAlign = 'left';
        
        for (let floor = 0; floor <= 10; floor++) {
            const y = -floor * 200 - cameraY;
            if (y > -30 && y < this.canvasHeight + 30) {
                ctx.fillText(`F${floor}`, 25, y - 10);
            }
        }
    }
    
    getSpawnPoint(floor) {
        const points = this.spawnPoints.filter(sp => sp.floor === floor);
        if (points.length === 0) return null;
        return points[Math.floor(Math.random() * points.length)];
    }
}