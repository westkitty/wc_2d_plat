/**
 * Enemies.js — Enemy AI classes
 * All enemy types with their unique behaviors per master prompt.
 */

import { playHurt } from './Audio.js';

// ========================
// BASE ENEMY CLASS
// ========================
export class Enemy {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.vx = 0;
        this.vy = 0;
        this.dead = false;
        this.facing = -1; // Default facing left
    }

    get rect() {
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    update(dt, level, player) { }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        ctx.fillStyle = this.dead ? '#666' : '#b00';
        ctx.fillRect(sx, this.y, this.w, this.h);
    }

    aabb(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }
}

// ========================
// SNAIL — Slow patrol, leaves slippery trail
// ========================
export class Snail extends Enemy {
    constructor(x, y) {
        super(x, y, 44, 30);
        this.speed = 60;
        this.trail = []; // Slippery trail segments
        this.trailTimer = 0;
    }

    update(dt, level, player) {
        if (this.dead) return;

        // Move in facing direction
        this.vx = this.facing * this.speed;
        this.x += this.vx * dt;

        // Leave slippery trail every 0.5 seconds
        this.trailTimer += dt;
        if (this.trailTimer >= 0.5) {
            this.trail.push({
                x: this.x + this.w / 2 - 10,
                y: this.y + this.h - 5,
                w: 20,
                h: 5,
                lifetime: 5.0 // Trail lasts 5 seconds
            });
            this.trailTimer = 0;
        }

        // Update trail lifetimes
        this.trail = this.trail.filter(t => {
            t.lifetime -= dt;
            return t.lifetime > 0;
        });

        // Turn at platform edges or walls
        this.handleTurnAround(level);
    }

    handleTurnAround(level) {
        // Check for wall collision
        for (const p of level.platforms) {
            if (this.aabb(this.rect, p)) {
                if (this.facing > 0) this.x = p.x - this.w;
                else this.x = p.x + p.w;
                this.facing *= -1;
                return;
            }
        }

        // Check for edge - don't walk off platforms
        const footX = this.facing > 0 ? this.x + this.w + 2 : this.x - 2;
        const footY = this.y + this.h + 2;
        let onGround = false;
        for (const p of level.platforms) {
            if (footX >= p.x && footX <= p.x + p.w && footY >= p.y && footY <= p.y + p.h) {
                onGround = true;
                break;
            }
        }
        if (!onGround) this.facing *= -1;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        // Draw trail
        ctx.fillStyle = 'rgba(150, 200, 100, 0.4)';
        for (const t of this.trail) {
            ctx.fillRect(t.x - cameraX, t.y, t.w, t.h);
        }

        const sx = this.x - cameraX;

        // Shell
        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, this.y + this.h / 2, this.h / 2, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.fillStyle = '#DEB887';
        ctx.fillRect(sx, this.y + this.h - 10, this.w, 10);

        // Eye stalks
        ctx.fillStyle = '#DEB887';
        const eyeX = this.facing > 0 ? sx + this.w - 5 : sx + 5;
        ctx.fillRect(eyeX - 2, this.y + 5, 4, 12);
        ctx.fillStyle = '#000';
        ctx.fillRect(eyeX - 1, this.y + 4, 3, 3);
    }

    /**
     * Check if a point is on snail trail
     */
    isOnTrail(x, y, w, h) {
        for (const t of this.trail) {
            if (x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y) {
                return true;
            }
        }
        return false;
    }
}

// ========================
// BAT — Flying sine wave pattern
// ========================
export class Bat extends Enemy {
    constructor(x, y) {
        super(x, y, 40, 24);
        this.baseY = y;
        this.t = Math.random() * Math.PI * 2; // Random phase
        this.speed = 100 + Math.random() * 40;
        this.amplitude = 25 + Math.random() * 15;
    }

    update(dt, level, player) {
        if (this.dead) return;

        this.t += dt * 2.5;
        this.x -= this.speed * dt;
        this.y = this.baseY + Math.sin(this.t) * this.amplitude;

        // Wrap around
        if (this.x < -100) {
            this.x = level.width + 50;
        }
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Body
        ctx.fillStyle = '#4B0082';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2, this.w / 4, this.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings (flapping)
        const wingOffset = Math.sin(this.t * 8) * 6;
        ctx.fillStyle = '#2F1B41';

        // Left wing
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2 - 5, sy + this.h / 2);
        ctx.lineTo(sx - 5, sy + wingOffset);
        ctx.lineTo(sx + 8, sy + this.h / 2 + 5);
        ctx.fill();

        // Right wing
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2 + 5, sy + this.h / 2);
        ctx.lineTo(sx + this.w + 5, sy + wingOffset);
        ctx.lineTo(sx + this.w - 8, sy + this.h / 2 + 5);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#ff0';
        ctx.fillRect(sx + this.w / 2 - 6, sy + 4, 4, 4);
        ctx.fillRect(sx + this.w / 2 + 2, sy + 4, 4, 4);
    }
}

// ========================
// FROG — Jumps, has TONGUE ATTACK that stuns player
// ========================
export class Frog extends Enemy {
    constructor(x, y) {
        super(x, y, 36, 30);
        this.onGround = true;
        this.jumpCooldown = 0;
        this.tongueActive = false;
        this.tongueTimer = 0;
        this.tongueHitbox = null;
    }

    update(dt, level, player) {
        if (this.dead) return;

        this.jumpCooldown -= dt;

        // Tongue attack logic
        if (this.tongueActive) {
            this.tongueTimer -= dt;
            if (this.tongueTimer <= 0) {
                this.tongueActive = false;
                this.tongueHitbox = null;
            }
        }

        // Jump toward player when on ground
        if (this.onGround && this.jumpCooldown <= 0) {
            // Face player
            if (player && Math.abs(player.x - this.x) < 300) {
                this.facing = player.x > this.x ? 1 : -1;

                // Tongue attack if player is close
                if (Math.abs(player.x - this.x) < 100 && Math.random() < 0.3) {
                    this.activateTongue();
                }
            }

            this.vx = this.facing * 100;
            this.vy = -450;
            this.onGround = false;
            this.jumpCooldown = 1.5 + Math.random() * 0.5;
        }

        // Gravity
        this.vy += 1400 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Friction in air
        if (!this.onGround) {
            this.vx *= 0.99;
        }

        // Platform collision
        for (const p of level.platforms) {
            if (this.aabb(this.rect, p)) {
                if (this.vy > 0) {
                    this.y = p.y - this.h;
                    this.vy = 0;
                    this.vx = 0;
                    this.onGround = true;
                }
            }
        }
    }

    activateTongue() {
        this.tongueActive = true;
        this.tongueTimer = 0.3;
        // Tongue hitbox extends in front of frog
        const tongueLength = 60;
        this.tongueHitbox = {
            x: this.facing > 0 ? this.x + this.w : this.x - tongueLength,
            y: this.y + 10,
            w: tongueLength,
            h: 10
        };
    }

    /**
     * Check if tongue hits player
     */
    checkTongueHit(playerRect) {
        if (!this.tongueActive || !this.tongueHitbox) return false;
        return this.aabb(this.tongueHitbox, playerRect);
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Body
        ctx.fillStyle = '#228B22';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2 + 5, this.w / 2, this.h / 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + 10, 14, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (bulging)
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(sx + 10, sy + 4, 7, 0, Math.PI * 2);
        ctx.arc(sx + this.w - 10, sy + 4, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(sx + 10, sy + 5, 3, 0, Math.PI * 2);
        ctx.arc(sx + this.w - 10, sy + 5, 3, 0, Math.PI * 2);
        ctx.fill();

        // Draw tongue if active
        if (this.tongueActive && this.tongueHitbox) {
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(
                this.tongueHitbox.x - cameraX,
                this.tongueHitbox.y,
                this.tongueHitbox.w,
                this.tongueHitbox.h
            );
            // Tongue tip
            const tipX = this.facing > 0
                ? this.tongueHitbox.x + this.tongueHitbox.w - cameraX
                : this.tongueHitbox.x - cameraX;
            ctx.beginPath();
            ctx.arc(tipX, this.tongueHitbox.y + 5, 6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ========================
// SEAGULL — Flies in and drops projectiles
// ========================
export class Seagull extends Enemy {
    constructor(x, y) {
        super(x, y, 48, 28);
        this.baseY = y;
        this.t = Math.random() * Math.PI * 2;
        this.speed = 80;
        this.dropCooldown = 2.0;
        this.projectiles = [];
    }

    update(dt, level, player) {
        if (this.dead) return;

        this.t += dt * 1.5;
        this.x -= this.speed * dt;
        this.y = this.baseY + Math.sin(this.t) * 20;

        // Wrap around
        if (this.x < -100) {
            this.x = level.width + 50;
        }

        // Drop projectile when above player
        if (player) {
            this.dropCooldown -= dt;
            if (this.dropCooldown <= 0 && Math.abs(this.x - player.x) < 60) {
                this.dropProjectile();
                this.dropCooldown = 3.0 + Math.random() * 2.0;
            }
        }

        // Update projectiles
        this.projectiles = this.projectiles.filter(p => {
            p.vy += 600 * dt; // Gravity
            p.y += p.vy * dt;
            return p.y < 600; // Remove when off screen
        });
    }

    dropProjectile() {
        this.projectiles.push({
            x: this.x + this.w / 2 - 8,
            y: this.y + this.h,
            w: 16,
            h: 16,
            vy: 0
        });
    }

    /**
     * Check if any projectile hits player
     */
    checkProjectileHit(playerRect) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            if (this.aabb(this.projectiles[i], playerRect)) {
                this.projectiles.splice(i, 1); // Remove projectile
                return true;
            }
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Body
        ctx.fillStyle = '#f5f5f5';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2, this.w / 2 - 5, this.h / 2 - 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings
        const wingY = Math.sin(this.t * 6) * 8;
        ctx.fillStyle = '#ddd';
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2, sy + this.h / 2);
        ctx.lineTo(sx - 10, sy + wingY);
        ctx.lineTo(sx + 10, sy + this.h / 2 + 5);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2, sy + this.h / 2);
        ctx.lineTo(sx + this.w + 10, sy + wingY);
        ctx.lineTo(sx + this.w - 10, sy + this.h / 2 + 5);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#ff8c00';
        ctx.beginPath();
        ctx.moveTo(sx, sy + 10);
        ctx.lineTo(sx - 12, sy + 14);
        ctx.lineTo(sx, sy + 18);
        ctx.fill();

        // Eye
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(sx + 8, sy + 10, 3, 0, Math.PI * 2);
        ctx.fill();

        // Draw projectiles
        ctx.fillStyle = '#8B4513';
        for (const p of this.projectiles) {
            ctx.beginPath();
            ctx.ellipse(p.x - cameraX + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ========================
// RABBIT — Fast hopper, tries to land on player's head
// ========================
export class Rabbit extends Enemy {
    constructor(x, y) {
        super(x, y, 32, 36);
        this.onGround = true;
        this.hopCooldown = 0;
        this.targetX = x;
    }

    update(dt, level, player) {
        if (this.dead) return;

        this.hopCooldown -= dt;

        // Hop toward player
        if (this.onGround && this.hopCooldown <= 0 && player) {
            // Target slightly ahead of player
            this.targetX = player.x + player.vx * 0.3;
            this.facing = this.targetX > this.x ? 1 : -1;

            // Hop!
            const dist = Math.abs(this.targetX - this.x);
            this.vx = this.facing * Math.min(dist * 2, 250);
            this.vy = -500;
            this.onGround = false;
            this.hopCooldown = 0.8 + Math.random() * 0.4;
        }

        // Gravity
        this.vy += 1500 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Platform collision
        for (const p of level.platforms) {
            if (this.aabb(this.rect, p)) {
                if (this.vy > 0) {
                    this.y = p.y - this.h;
                    this.vy = 0;
                    this.vx *= 0.3;
                    this.onGround = true;
                }
            }
        }
    }

    /**
     * Check if rabbit lands on player's head
     */
    checkHeadLanding(playerRect) {
        if (this.vy <= 0) return false; // Only when falling

        // Check if rabbit's bottom overlaps player's top portion
        const rabbitBottom = this.y + this.h;
        const playerTop = playerRect.y;

        if (rabbitBottom >= playerTop && rabbitBottom <= playerTop + 15) {
            if (this.x < playerRect.x + playerRect.w && this.x + this.w > playerRect.x) {
                return true;
            }
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        ctx.save();
        if (this.facing === -1) {
            ctx.translate(sx + this.w, sy);
            ctx.scale(-1, 1);
            ctx.translate(-sx, -sy);
        }

        // Body
        ctx.fillStyle = '#D2B48C';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h - 12, this.w / 2 - 2, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 14, 12, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.fillRect(sx + 8, sy - 14, 6, 22);
        ctx.fillRect(sx + this.w - 14, sy - 14, 6, 22);

        // Inner ear
        ctx.fillStyle = '#ffb6c1';
        ctx.fillRect(sx + 9, sy - 10, 4, 14);
        ctx.fillRect(sx + this.w - 13, sy - 10, 4, 14);

        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 10, sy + 10, 4, 5);
        ctx.fillRect(sx + this.w - 14, sy + 10, 4, 5);

        // Tail
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(sx + this.w - 2, sy + this.h - 10, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// ========================
// RACCOON — Throws half-eaten apple projectiles
// Downtown Duncan enemy per spec
// ========================
export class Raccoon extends Enemy {
    constructor(x, y) {
        super(x, y, 40, 36);
        this.speed = 50;
        this.throwCooldown = 2.5;
        this.throwTimer = 0;
        this.isThrowing = false;
        this.throwWindup = 0;
        this.projectiles = []; // Half-eaten apples
    }

    update(dt, level, player) {
        if (this.dead) return;

        // Face player if nearby
        if (player && Math.abs(player.x - this.x) < 400) {
            this.facing = player.x > this.x ? 1 : -1;
        }

        // Patrol slowly
        if (!this.isThrowing) {
            this.vx = this.facing * this.speed;
            this.x += this.vx * dt;
        }

        // Throw logic
        this.throwTimer -= dt;
        if (this.throwTimer <= 0 && player && Math.abs(player.x - this.x) < 300) {
            this.isThrowing = true;
            this.throwWindup = 0.4; // Wind-up animation time
        }

        // Wind-up and throw
        if (this.isThrowing) {
            this.throwWindup -= dt;
            if (this.throwWindup <= 0) {
                this.throwApple(player);
                this.isThrowing = false;
                this.throwTimer = 2.0 + Math.random() * 1.5;
            }
        }

        // Update projectiles (arc trajectory)
        this.projectiles = this.projectiles.filter(p => {
            p.x += p.vx * dt;
            p.vy += 400 * dt; // Gravity for arc
            p.y += p.vy * dt;
            p.rotation += 5 * dt; // Spin
            return p.y < 600 && p.x > -50 && p.x < level.width + 50;
        });

        // Turn at platform edges
        this.handleTurnAround(level);
    }

    throwApple(player) {
        // Calculate arc to reach player
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const throwSpeed = 200;

        this.projectiles.push({
            x: this.x + (this.facing > 0 ? this.w : 0),
            y: this.y + 10,
            w: 16,
            h: 14,
            vx: this.facing * throwSpeed,
            vy: -150, // Launch upward for arc
            rotation: 0
        });
    }

    handleTurnAround(level) {
        // Edge detection
        const footX = this.facing > 0 ? this.x + this.w + 2 : this.x - 2;
        const footY = this.y + this.h + 2;
        let onGround = false;
        for (const p of level.platforms) {
            if (footX >= p.x && footX <= p.x + p.w && footY >= p.y && footY <= p.y + p.h) {
                onGround = true;
                break;
            }
        }
        if (!onGround) this.facing *= -1;
    }

    checkProjectileHit(playerRect) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            if (this.aabb(p, playerRect)) {
                this.projectiles.splice(i, 1);
                return true;
            }
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        ctx.save();
        if (this.facing === -1) {
            ctx.translate(sx + this.w, sy);
            ctx.scale(-1, 1);
            ctx.translate(-sx, -sy);
        }

        // Body (gray with dark bands)
        ctx.fillStyle = '#696969';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h - 10, this.w / 2 - 4, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#808080';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2 + 5, sy + 12, 14, 0, Math.PI * 2);
        ctx.fill();

        // Mask (dark around eyes)
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(sx + 8, sy + 6, this.w - 10, 10);

        // Eyes
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 12, sy + 8, 5, 5);
        ctx.fillRect(sx + this.w - 12, sy + 8, 5, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 14, sy + 9, 2, 3);
        ctx.fillRect(sx + this.w - 10, sy + 9, 2, 3);

        // Ears
        ctx.fillStyle = '#696969';
        ctx.beginPath();
        ctx.arc(sx + 6, sy + 2, 6, 0, Math.PI * 2);
        ctx.arc(sx + this.w - 2, sy + 2, 6, 0, Math.PI * 2);
        ctx.fill();

        // Tail (striped)
        ctx.fillStyle = '#696969';
        ctx.fillRect(sx - 6, sy + this.h - 20, 10, 18);
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(sx - 6, sy + this.h - 18, 10, 3);
        ctx.fillRect(sx - 6, sy + this.h - 12, 10, 3);
        ctx.fillRect(sx - 6, sy + this.h - 6, 10, 3);

        // Throwing wind-up indicator
        if (this.isThrowing && this.throwWindup > 0.2) {
            ctx.fillStyle = '#8B4513';
            ctx.beginPath();
            ctx.arc(sx + this.w + 8, sy + 5, 8, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();

        // Draw projectiles (half-eaten apples)
        for (const p of this.projectiles) {
            const px = p.x - cameraX;
            ctx.save();
            ctx.translate(px + p.w / 2, p.y + p.h / 2);
            ctx.rotate(p.rotation);

            // Apple body (red with bite taken out)
            ctx.fillStyle = '#dc3545';
            ctx.beginPath();
            ctx.arc(0, 0, p.w / 2, 0.3, Math.PI * 2);
            ctx.fill();

            // Bite mark (white/cream)
            ctx.fillStyle = '#fffacd';
            ctx.beginPath();
            ctx.arc(p.w / 3, 0, p.w / 3, 0, Math.PI * 2);
            ctx.fill();

            // Stem
            ctx.fillStyle = '#654321';
            ctx.fillRect(-2, -p.h / 2 - 4, 3, 6);

            ctx.restore();
        }
    }
}

// ========================
// SQUIRREL — Vertical patrol on tree trunks
// Forest/Cedar Climb enemy per spec
// ========================
export class Squirrel extends Enemy {
    constructor(x, y, patrolTop, patrolBottom) {
        super(x, y, 28, 24);
        this.patrolTop = patrolTop || y - 100;
        this.patrolBottom = patrolBottom || y + 100;
        this.speed = 80;
        this.direction = -1; // -1 = up, 1 = down
        this.baseX = x;
    }

    update(dt, level, player) {
        if (this.dead) return;

        // Vertical patrol
        this.y += this.direction * this.speed * dt;

        // Reverse at patrol bounds
        if (this.y <= this.patrolTop) {
            this.y = this.patrolTop;
            this.direction = 1;
        } else if (this.y >= this.patrolBottom) {
            this.y = this.patrolBottom;
            this.direction = -1;
        }

        // Stay on tree trunk (slight horizontal wobble)
        this.x = this.baseX + Math.sin(this.y * 0.05) * 3;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Body (orange-brown)
        ctx.fillStyle = '#cd853f';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2, this.w / 2 - 3, this.h / 2 - 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 5, 8, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.fillStyle = '#a0522d';
        ctx.beginPath();
        ctx.arc(sx + 6, sy, 4, 0, Math.PI * 2);
        ctx.arc(sx + this.w - 6, sy, 4, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 8, sy + 3, 3, 3);
        ctx.fillRect(sx + this.w - 11, sy + 3, 3, 3);

        // Fluffy tail (curves based on direction)
        ctx.fillStyle = '#cd853f';
        ctx.beginPath();
        const tailY = sy + (this.direction > 0 ? -10 : this.h + 5);
        ctx.ellipse(sx + this.w / 2, tailY, 8, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tail highlight
        ctx.fillStyle = '#daa520';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2 + 2, tailY - 2, 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ========================
// GREAT HORNED SENTINEL — Boss (Owl)
// Per spec: 2 phases, swoops, feather drops, darkening arena
// ========================
export class GreatHornedSentinel extends Enemy {
    constructor(x, y) {
        super(x, y, 80, 60);

        // Health
        this.maxHealth = 6;
        this.health = this.maxHealth;

        // Phase system
        this.phase = 1;
        this.phaseTransitionTimer = 0;

        // Movement
        this.baseX = x;
        this.baseY = y;
        this.swoopTarget = null;
        this.swooping = false;
        this.swoopSpeed = 300;
        this.returnSpeed = 150;

        // Attack timers
        this.attackCooldown = 2.5;
        this.featherDropTimer = 0;
        this.feathers = []; // Dropped feather projectiles

        // Phase 2 properties
        this.eyeGlow = 0;
        this.arenaLight = 1.0; // Darkens in phase 2

        // Animation
        this.wingFrame = 0;
        this.wingDir = 1;
    }

    update(dt, level, player) {
        if (this.dead) return;

        // Update wing animation
        this.wingFrame += dt * 8;

        // Check phase transition (at 50% health)
        if (this.phase === 1 && this.health <= this.maxHealth / 2) {
            this.phase = 2;
            this.phaseTransitionTimer = 2.0; // Brief pause during transition
            this.arenaLight = 0.3; // Darken arena
        }

        // Phase transition animation
        if (this.phaseTransitionTimer > 0) {
            this.phaseTransitionTimer -= dt;
            this.eyeGlow = Math.min(1.0, this.eyeGlow + dt * 2);
            return; // Pause during transition
        }

        // Attack pattern timings (faster in phase 2)
        const speedMult = this.phase === 2 ? 1.5 : 1.0;
        const cooldownMult = this.phase === 2 ? 0.6 : 1.0;

        // Attack cooldown
        this.attackCooldown -= dt;
        if (this.attackCooldown <= 0) {
            if (!this.swooping) {
                this.startSwoop(player);
            }
            this.attackCooldown = (2.0 + Math.random() * 1.5) * cooldownMult;
        }

        // Handle swooping
        if (this.swooping) {
            this.updateSwoop(dt, player, speedMult);
        } else {
            // Hover in place with slight bob
            this.y = this.baseY + Math.sin(this.wingFrame * 0.5) * 10;
        }

        // Update feather projectiles
        this.updateFeathers(dt);

        // Feather drop (Phase 2: more frequent)
        this.featherDropTimer -= dt;
        if (this.featherDropTimer <= 0 && this.swooping) {
            this.dropFeather();
            this.featherDropTimer = this.phase === 2 ? 0.3 : 0.5;
        }
    }

    startSwoop(player) {
        this.swooping = true;
        this.swoopTarget = { x: player.x, y: player.y + 20 };
    }

    updateSwoop(dt, player, speedMult) {
        if (!this.swoopTarget) return;

        const dx = this.swoopTarget.x - this.x;
        const dy = this.swoopTarget.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 30) {
            // Reached target, return to base
            this.swoopTarget = { x: this.baseX, y: this.baseY };

            // If already back at base, end swoop
            const baseDist = Math.sqrt(
                Math.pow(this.x - this.baseX, 2) +
                Math.pow(this.y - this.baseY, 2)
            );
            if (baseDist < 30) {
                this.swooping = false;
                this.swoopTarget = null;
            }
        } else {
            // Move towards target
            const speed = this.swooping && this.swoopTarget.y > this.baseY
                ? this.swoopSpeed * speedMult
                : this.returnSpeed * speedMult;
            this.x += (dx / dist) * speed * dt;
            this.y += (dy / dist) * speed * dt;
        }
    }

    dropFeather() {
        this.feathers.push({
            x: this.x + this.w / 2,
            y: this.y + this.h,
            vy: 80 + Math.random() * 40,
            vx: (Math.random() - 0.5) * 60,
            rot: Math.random() * Math.PI * 2
        });
    }

    updateFeathers(dt) {
        for (let i = this.feathers.length - 1; i >= 0; i--) {
            const f = this.feathers[i];
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.rot += dt * 3;

            // Remove if off screen
            if (f.y > 600) {
                this.feathers.splice(i, 1);
            }
        }
    }

    // Check if player stomps boss head
    checkStomp(playerRect, playerVy) {
        if (playerVy <= 0) return false;

        const headRect = {
            x: this.x + 20,
            y: this.y,
            w: 40,
            h: 25
        };

        if (this.aabb(playerRect, headRect)) {
            this.takeDamage();
            return true;
        }
        return false;
    }

    takeDamage() {
        this.health--;
        if (this.health <= 0) {
            this.dead = true;
        }
    }

    // Check feather hit
    checkFeatherHit(playerRect) {
        for (let i = this.feathers.length - 1; i >= 0; i--) {
            const f = this.feathers[i];
            const fRect = { x: f.x - 8, y: f.y - 4, w: 16, h: 8 };
            if (this.aabb(playerRect, fRect)) {
                this.feathers.splice(i, 1);
                return true;
            }
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.dead) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Draw feathers first (behind boss)
        for (const f of this.feathers) {
            ctx.save();
            ctx.translate(f.x - cameraX, f.y);
            ctx.rotate(f.rot);
            ctx.fillStyle = '#8b4513';
            ctx.beginPath();
            ctx.ellipse(0, 0, 4, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Wing animation
        const wingOffset = Math.sin(this.wingFrame) * 8;

        // Wings (behind body)
        ctx.fillStyle = '#5c4033';
        // Left wing
        ctx.beginPath();
        ctx.moveTo(sx + 10, sy + 30);
        ctx.quadraticCurveTo(sx - 30 - wingOffset, sy + 20, sx - 20, sy + 50);
        ctx.quadraticCurveTo(sx, sy + 40, sx + 20, sy + 30);
        ctx.fill();
        // Right wing
        ctx.beginPath();
        ctx.moveTo(sx + this.w - 10, sy + 30);
        ctx.quadraticCurveTo(sx + this.w + 30 + wingOffset, sy + 20, sx + this.w + 20, sy + 50);
        ctx.quadraticCurveTo(sx + this.w, sy + 40, sx + this.w - 20, sy + 30);
        ctx.fill();

        // Body
        ctx.fillStyle = '#8b7355';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + 35, 28, 25, 0, 0, Math.PI * 2);
        ctx.fill();

        // Chest pattern
        ctx.fillStyle = '#d2b48c';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + 40, 18, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#8b7355';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 15, 20, 0, Math.PI * 2);
        ctx.fill();

        // Ear tufts (horns)
        ctx.fillStyle = '#5c4033';
        ctx.beginPath();
        ctx.moveTo(sx + 20, sy + 5);
        ctx.lineTo(sx + 10, sy - 15);
        ctx.lineTo(sx + 30, sy + 10);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + this.w - 20, sy + 5);
        ctx.lineTo(sx + this.w - 10, sy - 15);
        ctx.lineTo(sx + this.w - 30, sy + 10);
        ctx.fill();

        // Face disk
        ctx.fillStyle = '#c4a882';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + 18, 16, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (glow in phase 2)
        if (this.phase === 2 || this.eyeGlow > 0) {
            const glow = this.phase === 2 ? 0.5 + Math.sin(this.wingFrame * 2) * 0.5 : this.eyeGlow;
            ctx.fillStyle = `rgba(255, ${100 + glow * 100}, 0, ${0.8 + glow * 0.2})`;
            ctx.shadowColor = '#ff6600';
            ctx.shadowBlur = 10 * glow;
        } else {
            ctx.fillStyle = '#ffa500';
            ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(sx + this.w / 2 - 8, sy + 15, 6, 0, Math.PI * 2);
        ctx.arc(sx + this.w / 2 + 8, sy + 15, 6, 0, Math.PI * 2);
        ctx.fill();

        // Pupils (track player)
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2 - 8, sy + 16, 3, 0, Math.PI * 2);
        ctx.arc(sx + this.w / 2 + 8, sy + 16, 3, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#2f1a0a';
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2, sy + 20);
        ctx.lineTo(sx + this.w / 2 - 5, sy + 30);
        ctx.lineTo(sx + this.w / 2 + 5, sy + 30);
        ctx.fill();

        // Health bar
        const healthPct = this.health / this.maxHealth;
        ctx.fillStyle = '#333';
        ctx.fillRect(sx + 10, sy - 20, 60, 8);
        ctx.fillStyle = this.phase === 2 ? '#e74c3c' : '#27ae60';
        ctx.fillRect(sx + 10, sy - 20, 60 * healthPct, 8);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(sx + 10, sy - 20, 60, 8);
    }
}
