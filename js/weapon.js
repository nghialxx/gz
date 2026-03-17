// Weapon class
class Weapon {
    constructor(config) {
        this.name = config.name || 'UNKNOWN';
        this.damage = config.damage || 25;
        this.fireRate = config.fireRate || 150; // ms between shots
        this.reloadTime = config.reloadTime || 1500; // ms
        this.magSize = config.magSize || 15;
        this.reserveAmmo = config.reserveAmmo || Infinity;
        this.bulletSpeed = config.bulletSpeed || 15;
        this.currentAmmo = this.magSize;
        this.lastFired = 0;
        this.isReloading = false;
        this.reloadStart = 0;
        this.canShoot = true;
    }
    
    shoot(timestamp) {
        if (this.isReloading) return null;
        if (this.currentAmmo <= 0) return null;
        if (timestamp - this.lastFired < this.fireRate) return null;
        
        this.lastFired = timestamp;
        this.currentAmmo--;
        
        return true; // Signal that shot was fired
    }
    
    reload(timestamp) {
        if (this.isReloading) return;
        if (this.currentAmmo === this.magSize) return;
        if (this.reserveAmmo <= 0) return;
        
        this.isReloading = true;
        this.reloadStart = timestamp;
    }
    
    update(timestamp) {
        if (this.isReloading) {
            if (timestamp - this.reloadStart >= this.reloadTime) {
                const ammoNeeded = this.magSize - this.currentAmmo;
                const ammoToLoad = Math.min(ammoNeeded, this.reserveAmmo === Infinity ? ammoNeeded : this.reserveAmmo);
                
                this.currentAmmo += ammoToLoad;
                if (this.reserveAmmo !== Infinity) {
                    this.reserveAmmo -= ammoToLoad;
                }
                this.isReloading = false;
            }
        }
    }
    
    getReloadProgress(timestamp) {
        if (!this.isReloading) return 0;
        const progress = (timestamp - this.reloadStart) / this.reloadTime;
        return Math.min(progress, 1);
    }
    
    getAmmoText() {
        return {
            current: this.currentAmmo,
            reserve: this.reserveAmmo === Infinity ? '∞' : this.reserveAmmo
        };
    }
}

// Weapon definitions
const Weapons = {
    GLOCK: {
        name: 'GLOCK 17',
        damage: 25,
        fireRate: 150,
        reloadTime: 1500,
        magSize: 15,
        reserveAmmo: Infinity,
        bulletSpeed: 18
    }
};