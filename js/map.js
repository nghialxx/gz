// Map generator for high-rise building with random interesting layouts
class GameMap {
    constructor(canvasWidth, canvasHeight) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.platforms = [];
        this.ladders = [];
        this.spawnPoints = [];
        this.totalHeight = 0;
        this.floorYs = []; // Y position of each floor's platform (world coords)
    }

    generate(numFloors = 12) {
        this.platforms = [];
        this.ladders = [];
        this.spawnPoints = [];
        this.floorYs = [0];

        const W = this.canvasWidth;
        let currentY = 0;

        // Ground floor
        this.platforms.push({ x: 0, y: 0, width: W, height: 40, type: 'ground' });

        // Generate floors
        for (let floor = 1; floor <= numFloors; floor++) {
            const floorHeight = 170 + Math.floor(Math.random() * 70); // 170–240px
            const baseY = currentY - floorHeight;
            currentY = baseY;
            this.floorYs.push(baseY);

            const layoutType = Math.floor(Math.random() * 6);
            const floorPlatforms = this.generateFloorLayout(layoutType, baseY, W);
            for (const p of floorPlatforms) this.platforms.push(p);

            // Spawn points near this floor
            this.spawnPoints.push({ x: 60,      y: baseY - 40, floor });
            this.spawnPoints.push({ x: W - 90,  y: baseY - 40, floor });
        }

        // Ladders connecting adjacent floors
        this.generateLadders(numFloors);

        // Outer walls (left and right)
        for (let floor = 0; floor < numFloors; floor++) {
            const topY   = this.floorYs[floor + 1];
            const bottomY = this.floorYs[floor];
            const h = bottomY - topY;
            this.platforms.push({ x: 0,      y: topY, width: 15, height: h, type: 'wall' });
            this.platforms.push({ x: W - 15, y: topY, width: 15, height: h, type: 'wall' });
        }

        this.totalHeight = Math.abs(this.floorYs[numFloors]) + 300;
    }

    generateFloorLayout(type, baseY, W) {
        const platforms = [];
        const margin = 20;

        switch (type) {
            case 0: // Classic split: left + right
                platforms.push({ x: margin,        y: baseY, width: W / 2 - 50, height: 20, type: 'platform' });
                platforms.push({ x: W / 2 + 30,   y: baseY, width: W / 2 - 50, height: 20, type: 'platform' });
                break;

            case 1: // Triple platforms at same height
                {
                    const sw = Math.floor((W - 80) / 3);
                    platforms.push({ x: margin,          y: baseY,      width: sw - 8,  height: 20, type: 'platform' });
                    platforms.push({ x: margin + sw,     y: baseY - 35, width: sw - 8,  height: 20, type: 'platform' });
                    platforms.push({ x: margin + sw * 2, y: baseY,      width: sw - 8,  height: 20, type: 'platform' });
                }
                break;

            case 2: // Staircase ascending left → right
                {
                    const sw = Math.floor((W - 80) / 4);
                    for (let s = 0; s < 4; s++) {
                        platforms.push({
                            x: margin + s * (sw + 6),
                            y: baseY - s * 22,
                            width: sw,
                            height: 20,
                            type: 'platform'
                        });
                    }
                }
                break;

            case 3: // Wide centre platform + optional small side perches
                platforms.push({ x: W / 2 - 150, y: baseY, width: 300, height: 20, type: 'platform' });
                if (Math.random() > 0.4)
                    platforms.push({ x: margin, y: baseY - 45, width: 90, height: 20, type: 'platform' });
                if (Math.random() > 0.4)
                    platforms.push({ x: W - margin - 90, y: baseY - 45, width: 90, height: 20, type: 'platform' });
                break;

            case 4: // Zigzag (three platforms at alternating heights)
                platforms.push({ x: margin,           y: baseY,      width: W / 3 - 20, height: 20, type: 'platform' });
                platforms.push({ x: W / 3 + 10,      y: baseY - 55, width: W / 3 - 20, height: 20, type: 'platform' });
                platforms.push({ x: W * 2 / 3 + 10,  y: baseY,      width: W / 3 - 30, height: 20, type: 'platform' });
                break;

            case 5: // Scattered — four small platforms at random heights
                {
                    const cols = [0, 1, 2, 3];
                    const sw = Math.floor((W - 80) / 4);
                    for (const c of cols) {
                        const offY = Math.floor(Math.random() * 50);
                        platforms.push({
                            x: margin + c * (sw + 5),
                            y: baseY - offY,
                            width: sw - 10,
                            height: 20,
                            type: 'platform'
                        });
                    }
                }
                break;
        }

        return platforms;
    }

    generateLadders(numFloors) {
        const W = this.canvasWidth;

        for (let floor = 0; floor < numFloors; floor++) {
            const topY    = this.floorYs[floor + 1];
            const bottomY = this.floorYs[floor];
            const h = bottomY - topY;

            // Place 1–2 ladders per floor gap
            const count = 1 + (Math.random() > 0.5 ? 1 : 0);
            const placed = [];

            for (let n = 0; n < count; n++) {
                let ladderX, attempts = 0, ok = false;
                while (attempts < 30 && !ok) {
                    ladderX = 25 + Math.floor(Math.random() * (W - 65));
                    ok = ladderX > 20 && ladderX < W - 35;
                    // Keep ladders at least 120px apart
                    if (ok && placed.some(px => Math.abs(px - ladderX) < 120)) ok = false;
                    attempts++;
                }
                if (ok) {
                    placed.push(ladderX);
                    this.ladders.push({ x: ladderX, y: topY, width: 22, height: h, type: 'ladder' });
                }
            }
        }
    }

    // Return the floor index the player is currently on (0 = ground)
    getFloorAt(y) {
        for (let i = 1; i < this.floorYs.length; i++) {
            if (y >= this.floorYs[i]) return i - 1;
        }
        return this.floorYs.length - 1;
    }

    draw(ctx, cameraY) {
        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, this.canvasHeight);
        gradient.addColorStop(0, '#08080f');
        gradient.addColorStop(0.5, '#0b0b16');
        gradient.addColorStop(1, '#0e0e1c');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        // Subtle grid
        ctx.strokeStyle = 'rgba(28, 28, 48, 0.6)';
        ctx.lineWidth = 1;
        const gridSize = 50;
        const offsetY = cameraY % gridSize;
        for (let y = -offsetY; y < this.canvasHeight; y += gridSize) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.canvasWidth, y); ctx.stroke();
        }
        for (let x = 0; x < this.canvasWidth; x += gridSize) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.canvasHeight); ctx.stroke();
        }

        // Background window lights for atmosphere
        this.drawWindowLights(ctx, cameraY);

        // Ladders (draw before platforms so platforms render on top)
        for (const ladder of this.ladders) {
            const sy = ladder.y - cameraY;
            if (sy > this.canvasHeight + 100 || sy + ladder.height < -100) continue;

            // Side rails
            ctx.fillStyle = '#6b4420';
            ctx.fillRect(ladder.x,                        sy, 4, ladder.height);
            ctx.fillRect(ladder.x + ladder.width - 4,    sy, 4, ladder.height);
            // Rungs
            ctx.fillStyle = '#9a6830';
            const rungSpacing = 22;
            for (let r = 0; r < ladder.height; r += rungSpacing) {
                ctx.fillRect(ladder.x, sy + r, ladder.width, 3);
            }
        }

        // Platforms
        for (const platform of this.platforms) {
            const sy = platform.y - cameraY;
            if (sy > this.canvasHeight + 50 || sy < -platform.height - 50) continue;

            if (platform.type === 'ground') {
                ctx.fillStyle = '#182818';
                ctx.fillRect(platform.x, sy, platform.width, platform.height);
                ctx.fillStyle = '#28482a';
                ctx.fillRect(platform.x, sy, platform.width, 5);
            } else if (platform.type === 'platform') {
                ctx.fillStyle = '#262636';
                ctx.fillRect(platform.x, sy, platform.width, platform.height);
                ctx.fillStyle = '#46466a';
                ctx.fillRect(platform.x, sy, platform.width, 4);
                ctx.fillStyle = '#36364a';
                ctx.fillRect(platform.x, sy + platform.height - 3, platform.width, 3);
                // Support beams
                ctx.fillStyle = '#181828';
                if (platform.width > 40) {
                    ctx.fillRect(platform.x + 8,               sy + platform.height, 7, 22);
                    ctx.fillRect(platform.x + platform.width - 15, sy + platform.height, 7, 22);
                }
            } else if (platform.type === 'wall') {
                ctx.fillStyle = '#111119';
                ctx.fillRect(platform.x, sy, platform.width, platform.height);
                // Subtle rivets on walls
                ctx.fillStyle = '#1e1e2a';
                for (let ry = sy + 20; ry < sy + platform.height; ry += 40) {
                    ctx.fillRect(platform.x + 4, ry, 4, 4);
                }
            }
        }

        // Floor labels
        ctx.font = 'bold 22px Courier New';
        ctx.fillStyle = 'rgba(90, 90, 130, 0.28)';
        ctx.textAlign = 'left';
        for (let floor = 0; floor < this.floorYs.length; floor++) {
            const y = this.floorYs[floor] - cameraY;
            if (y > -30 && y < this.canvasHeight + 30) {
                ctx.fillText(`F${floor}`, 24, y - 8);
            }
        }
    }

    drawWindowLights(ctx, cameraY) {
        // Deterministic "windows" in background based on floor positions
        const W = this.canvasWidth;
        for (let floor = 0; floor < this.floorYs.length; floor++) {
            const baseY = this.floorYs[floor] - cameraY - 80;
            if (baseY > this.canvasHeight + 50 || baseY < -120) continue;

            // Use floor index as seed for pseudo-random window placement
            const seed = floor * 7 + 3;
            for (let w = 0; w < 5; w++) {
                const wx = 30 + ((seed * (w + 1) * 137) % (W - 80));
                const wy = baseY + ((seed * w * 53) % 60);
                const lit = ((seed + w) % 3) !== 0;
                if (lit) {
                    ctx.fillStyle = 'rgba(255, 230, 150, 0.04)';
                    ctx.fillRect(wx, wy, 18, 12);
                }
            }
        }
    }

    getSpawnPoint(floor) {
        const points = this.spawnPoints.filter(sp => sp.floor === floor);
        if (points.length === 0) return null;
        return points[Math.floor(Math.random() * points.length)];
    }

    getLadderAt(x, y, w, h) {
        for (const ladder of this.ladders) {
            if (x < ladder.x + ladder.width &&
                x + w > ladder.x &&
                y < ladder.y + ladder.height &&
                y + h > ladder.y) {
                return ladder;
            }
        }
        return null;
    }
}
