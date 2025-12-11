/**
 * Player.js — Player physics, state machine, and abilities
 * Implements the WestCat character with all movement states and cellphone mechanic.
 */

import { Keys, KeysJustPressed } from './Input.js';
import { playJump, playHurt, playPhoneUse, playStun } from './Audio.js';

// ========================
// PHYSICS CONSTANTS
// ========================
export const PHYSICS = {
    gravity: 1600,
    friction: 0.85,
    maxSpeedX: 360,
    accelX: 1200,
    jumpSpeed: 640,
    doubleJumpSpeed: 520,
    wallSlideSpeed: 100,
    coyoteTime: 0.1,       // Jump grace period after leaving ground
    coyoteTimeAssist: 0.15, // Assist mode gets more
};

// ========================
// PLAYER STATES
// ========================
export const PlayerState = {
    IDLE: 'idle',
    RUN: 'run',
    JUMP: 'jump',
    DOUBLE_JUMP: 'double_jump',
    FALL: 'fall',
    WALL_SLIDE: 'wall_slide',
    WALL_CLIMB: 'wall_climb',
    DUCK: 'duck',
    SKID: 'skid',
    HURT: 'hurt',
    STUNNED: 'stunned',
    DEAD: 'dead',
    CELLPHONE_USE: 'cellphone_use',
    VICTORY: 'victory',
};

// ========================
// PLAYER CLASS
// ========================
export class Player {
    constructor(x, y) {
        // Position & dimensions
        this.x = x;
        this.y = y;
        this.w = 48;
        this.h = 54;

        // Velocity
        this.vx = 0;
        this.vy = 0;

        // State
        this.state = PlayerState.IDLE;
        this.facing = 1; // 1 = right, -1 = left
        this.grounded = false;
        this.dead = false;

        // Jump mechanics
        this.coyoteTimer = 0;
        this.jumpCharges = 1; // Available double jumps
        this.jumpHeld = false;

        // Wall mechanics
        this.wallSlideDir = 0; // -1 left wall, 1 right wall, 0 none
        this.canWallJump = false;

        // Health & coins (Sonic-style rings)
        this.health = 5;
        this.maxHealth = 5;
        this.coins = 0;

        // Stun/hurt
        this.stunTimer = 0;
        this.hurtTimer = 0;
        this.invincibleTimer = 0;

        // Cellphone
        this.phoneTimer = 0;
        this.flashlightOn = false;

        // Special state timers
        this.victoryTimer = 0;

        // ========================
        // POWERUP STATE (per spec)
        // ========================
        // Coffee (Double-Double): speed boost + increased fall speed
        this.coffeeTimer = 0;
        this.hasCoffee = false;

        // Salmon Food: passive water safety net
        this.hasSalmon = false;

        // Maple Syrup: wall-stick buff
        this.syrupTimer = 0;
        this.hasSyrup = false;

        // Track last safe platform for salmon rescue
        this.lastSafePlatform = { x: x, y: y };

        // Previous position (for collision)
        this.prevX = x;
        this.prevY = y;
    }

    get rect() {
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    get centerX() { return this.x + this.w / 2; }
    get centerY() { return this.y + this.h / 2; }

    /**
     * Process input and determine movement intent
     */
    getInputMove() {
        let move = 0;
        if (Keys.left) move -= 1;
        if (Keys.right) move += 1;
        return move;
    }

    /**
     * Main update loop
     * @param {number} dt - Delta time in seconds
     * @param {Object} level - Level data with platforms array
     * @param {Object} options - Game options (assistMode, etc.)
     */
    update(dt, level, options = {}) {
        // Store previous position
        this.prevX = this.x;
        this.prevY = this.y;

        // Update timers
        this.updateTimers(dt);

        // Skip physics if dead or in victory
        if (this.state === PlayerState.DEAD) return;
        if (this.state === PlayerState.VICTORY) {
            this.victoryTimer -= dt;
            return;
        }

        // Handle stun state
        if (this.state === PlayerState.STUNNED) {
            this.stunTimer -= dt;
            if (this.stunTimer <= 0) {
                this.state = PlayerState.IDLE;
            }
            // Apply gravity but no control
            this.vy += PHYSICS.gravity * dt;
            this.applyVelocity(dt);
            this.handleCollisions(level);
            return;
        }

        // Handle hurt state
        if (this.state === PlayerState.HURT) {
            this.hurtTimer -= dt;
            if (this.hurtTimer <= 0) {
                this.state = PlayerState.IDLE;
            }
            // Apply physics but limited control
            this.vy += PHYSICS.gravity * dt;
            this.vx *= 0.95;
            this.applyVelocity(dt);
            this.handleCollisions(level);
            return;
        }

        // Handle cellphone use
        if (this.state === PlayerState.CELLPHONE_USE) {
            this.phoneTimer -= dt;
            if (this.phoneTimer <= 0) {
                this.state = PlayerState.IDLE;
            }
            return;
        }

        // Normal movement & physics
        const move = this.getInputMove();

        // Horizontal movement (coffee boost: 1.5x speed)
        const speedMultiplier = this.hasCoffee ? 1.5 : 1.0;
        this.vx += move * PHYSICS.accelX * dt * speedMultiplier;
        const maxSpeed = PHYSICS.maxSpeedX * speedMultiplier;
        this.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.vx));

        // Friction when no input
        if (move === 0) {
            this.vx *= PHYSICS.friction;
            if (Math.abs(this.vx) < 10) this.vx = 0;
        }

        // Update facing
        if (move > 0) this.facing = 1;
        else if (move < 0) this.facing = -1;

        // Track last safe platform (for salmon rescue)
        if (this.grounded) {
            this.lastSafePlatform = { x: this.x, y: this.y };
        }

        // Coyote time (jump grace period)
        if (this.grounded) {
            this.coyoteTimer = options.assistMode ? PHYSICS.coyoteTimeAssist : PHYSICS.coyoteTime;
            this.jumpCharges = 1;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }

        // Jump input
        if (KeysJustPressed.up) {
            if (this.coyoteTimer > 0 || this.grounded) {
                // Ground jump
                this.vy = -PHYSICS.jumpSpeed;
                this.grounded = false;
                this.coyoteTimer = 0;
                this.state = PlayerState.JUMP;
                playJump();
            } else if (this.jumpCharges > 0 && !this.grounded) {
                // Double jump
                this.vy = -PHYSICS.doubleJumpSpeed;
                this.jumpCharges--;
                this.state = PlayerState.DOUBLE_JUMP;
                playJump();
            } else if (this.wallSlideDir !== 0) {
                // Wall jump
                this.vy = -PHYSICS.jumpSpeed * 0.9;
                this.vx = this.wallSlideDir * -PHYSICS.maxSpeedX * 0.8;
                this.wallSlideDir = 0;
                this.state = PlayerState.JUMP;
                playJump();
            }
        }

        // Cellphone use (only when grounded and not busy)
        if (KeysJustPressed.phone && this.grounded && this.state !== PlayerState.CELLPHONE_USE) {
            this.state = PlayerState.CELLPHONE_USE;
            this.phoneTimer = 0.5; // Duration of phone use animation
            this.vx = 0; // Stop moving
            playPhoneUse();
        }

        // Flashlight toggle (can be used anytime)
        // For now, phone input also toggles flashlight when already using phone
        // This can be refined based on game design needs

        // Duck
        if (Keys.down && this.grounded && move === 0) {
            this.state = PlayerState.DUCK;
        }

        // Apply gravity (coffee increases fall speed by 1.3x)
        const gravityMultiplier = this.hasCoffee ? 1.3 : 1.0;
        this.vy += PHYSICS.gravity * dt * gravityMultiplier;

        // Wall slide detection
        this.wallSlideDir = 0;
        if (!this.grounded && this.vy > 0) {
            // Check if sliding on wall (would be detected in collision)
            // For now, wall slide is handled via collision response
        }

        // Apply velocity
        this.applyVelocity(dt);

        // Handle collisions
        this.handleCollisions(level);

        // Determine visual state
        this.determineState(move);
    }

    updateTimers(dt) {
        if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
        if (this.hurtTimer > 0) this.hurtTimer -= dt;
        if (this.stunTimer > 0) this.stunTimer -= dt;
        if (this.phoneTimer > 0) this.phoneTimer -= dt;
        if (this.victoryTimer > 0) this.victoryTimer -= dt;

        // Powerup timers
        if (this.coffeeTimer > 0) {
            this.coffeeTimer -= dt;
            if (this.coffeeTimer <= 0) this.hasCoffee = false;
        }
        if (this.syrupTimer > 0) {
            this.syrupTimer -= dt;
            if (this.syrupTimer <= 0) this.hasSyrup = false;
        }
    }

    /**
     * Apply a collected powerup
     * @param {string} type - Powerup type ('coffee', 'salmon', 'syrup', 'speed', etc.)
     */
    applyPowerup(type) {
        switch (type) {
            case 'coffee':
                // Double-Double: Speed boost + increased fall speed
                this.hasCoffee = true;
                this.coffeeTimer = 8.0; // 8 seconds
                break;
            case 'salmon':
                // Salmon Food: Passive water safety (one-time use)
                this.hasSalmon = true;
                break;
            case 'syrup':
                // Maple Syrup: Wall-stick buff
                this.hasSyrup = true;
                this.syrupTimer = 10.0; // 10 seconds
                break;
            case 'speed':
                // Legacy speed boost (same as coffee)
                this.hasCoffee = true;
                this.coffeeTimer = 6.0;
                break;
            case 'invincible':
                this.invincibleTimer = 5.0;
                break;
            case 'doubleJump':
                this.jumpCharges = Math.min(this.jumpCharges + 1, 3);
                break;
            default:
                break;
        }
    }

    /**
     * Trigger salmon rescue (called by Game.js when falling in water with salmon)
     * Returns the player to last safe platform
     */
    salmonRescue() {
        if (!this.hasSalmon) return false;

        this.hasSalmon = false; // Consume the salmon
        this.x = this.lastSafePlatform.x;
        this.y = this.lastSafePlatform.y - this.h;
        this.vx = 0;
        this.vy = 0;
        this.grounded = true;
        return true;
    }

    applyVelocity(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }

    handleCollisions(level) {
        this.grounded = false;

        for (const p of level.platforms) {
            if (!this.aabb(this.rect, p)) continue;

            const fromLeft = this.prevX + this.w <= p.x;
            const fromRight = this.prevX >= p.x + p.w;
            const fromTop = this.prevY + this.h <= p.y;
            const fromBottom = this.prevY >= p.y + p.h;

            if (fromTop && this.vy >= 0) {
                // Landing on top
                this.y = p.y - this.h;
                this.vy = 0;
                this.grounded = true;
                this.jumpCharges = 1;
            } else if (fromBottom && this.vy <= 0) {
                // Hit ceiling
                this.y = p.y + p.h;
                this.vy = 0;
            } else if (fromLeft && this.vx > 0) {
                // Hit right side of platform (player moving right)
                this.x = p.x - this.w;
                this.vx = 0;
                // Wall slide check
                if (!this.grounded && Keys.right) {
                    this.wallSlideDir = 1;
                }
            } else if (fromRight && this.vx < 0) {
                // Hit left side of platform (player moving left)
                this.x = p.x + p.w;
                this.vx = 0;
                // Wall slide check
                if (!this.grounded && Keys.left) {
                    this.wallSlideDir = -1;
                }
            }
        }

        // Apply wall slide physics
        // Syrup powerup: stick to wall (no sliding down)
        if (this.wallSlideDir !== 0) {
            if (this.hasSyrup) {
                // Maple Syrup: stick to wall completely
                this.vy = 0;
                this.state = PlayerState.WALL_SLIDE;
            } else if (this.vy > PHYSICS.wallSlideSpeed) {
                // Normal wall slide
                this.vy = PHYSICS.wallSlideSpeed;
                this.state = PlayerState.WALL_SLIDE;
            }
        }

        // Boundaries
        if (this.x < 0) { this.x = 0; this.vx = 0; }
    }

    determineState(move) {
        // Don't override special states
        if (this.state === PlayerState.CELLPHONE_USE) return;
        if (this.state === PlayerState.STUNNED) return;
        if (this.state === PlayerState.HURT) return;
        if (this.state === PlayerState.DEAD) return;
        if (this.state === PlayerState.VICTORY) return;
        if (this.state === PlayerState.WALL_SLIDE) return;

        if (this.grounded) {
            if (Keys.down && move === 0) {
                this.state = PlayerState.DUCK;
            } else if (move !== 0 && Math.sign(move) !== Math.sign(this.vx) && Math.abs(this.vx) > 100) {
                // Skidding - changing direction while running
                this.state = PlayerState.SKID;
            } else if (Math.abs(this.vx) > 20) {
                this.state = PlayerState.RUN;
            } else {
                this.state = PlayerState.IDLE;
            }
        } else {
            if (this.vy < 0) {
                this.state = this.jumpCharges === 0 ? PlayerState.DOUBLE_JUMP : PlayerState.JUMP;
            } else {
                this.state = PlayerState.FALL;
            }
        }
    }

    /**
     * Called when player takes damage (Sonic-style ring mechanic)
     * @param {number} damage - Amount of damage
     */
    hurt(damage = 1) {
        if (this.invincibleTimer > 0) return;
        if (this.state === PlayerState.DEAD) return;

        if (this.coins > 0) {
            // Lose coins instead of health (Sonic rings behavior)
            // Could scatter coins visually in the future
            this.coins = Math.max(0, this.coins - damage * 10);
            this.state = PlayerState.HURT;
            this.hurtTimer = 0.3;
            this.invincibleTimer = 1.0;
            // Knockback
            this.vy = -300;
            this.vx = this.facing * -200;
            playHurt();
        } else {
            // No coins - take health damage
            this.health = Math.max(0, this.health - damage);
            if (this.health <= 0) {
                this.die();
            } else {
                this.state = PlayerState.HURT;
                this.hurtTimer = 0.5;
                this.invincibleTimer = 1.5;
                this.vy = -300;
                this.vx = this.facing * -200;
                playHurt();
            }
        }
    }

    /**
     * Stun the player (from frog tongue, rabbit, etc.)
     * @param {number} duration - Stun duration in seconds
     */
    stun(duration = 0.8) {
        if (this.invincibleTimer > 0) return;

        this.state = PlayerState.STUNNED;
        this.stunTimer = duration;
        this.vx *= 0.2; // Reduce momentum
        playStun();
    }

    die() {
        this.state = PlayerState.DEAD;
        this.dead = true;
        this.vy = -400;
    }

    /**
     * Trigger victory state
     */
    victory() {
        this.state = PlayerState.VICTORY;
        this.victoryTimer = 3.0;
        this.vx = 0;
    }

    /**
     * Respawn at given position
     */
    respawn(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.health = this.maxHealth;
        this.coins = 0;
        this.state = PlayerState.IDLE;
        this.dead = false;
        this.stunTimer = 0;
        this.hurtTimer = 0;
        this.invincibleTimer = 1.0; // Brief invincibility on respawn
    }

    aabb(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    /**
   * Draw the player (polished SNES-style procedural graphics)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cameraX
   */
    draw(ctx, cameraX = 0) {
        const sx = this.x - cameraX;
        const sy = this.y;
        const t = Date.now() / 1000;

        ctx.save();

        // Flicker when invincible
        if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 10) % 2) {
            ctx.globalAlpha = 0.5;
        }

        // Speed boost glow
        if (this.speedBoost) {
            ctx.shadowColor = '#f39c12';
            ctx.shadowBlur = 15;
        }

        // Flip if facing left
        if (this.facing === -1) {
            ctx.translate(sx + this.w, sy);
            ctx.scale(-1, 1);
            ctx.translate(-sx, -sy);
        }

        // Animation offsets based on state
        let bobY = 0;
        let legOffset = 0;
        let tailWag = 0;

        if (this.state === PlayerState.RUN) {
            bobY = Math.sin(t * 15) * 2;
            legOffset = Math.sin(t * 20) * 4;
            tailWag = Math.sin(t * 12) * 15;
        } else if (this.state === PlayerState.JUMP || this.state === PlayerState.DOUBLE_JUMP) {
            bobY = -3;
            tailWag = -20;
        } else if (this.state === PlayerState.FALL) {
            bobY = 2;
            tailWag = 25;
        } else if (this.state === PlayerState.DUCK) {
            bobY = 8;
        } else {
            // Idle breathing
            bobY = Math.sin(t * 3) * 1;
            tailWag = Math.sin(t * 2) * 8;
        }

        const drawY = sy + bobY;

        // === SHADOW ===
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h + 2, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // === TAIL (behind body) ===
        ctx.fillStyle = '#e8941f';
        ctx.strokeStyle = '#c77c10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const tailBaseX = sx + 5;
        const tailBaseY = drawY + 30;
        ctx.moveTo(tailBaseX, tailBaseY);
        ctx.bezierCurveTo(
            tailBaseX - 20, tailBaseY - 10 + tailWag * 0.3,
            tailBaseX - 25, tailBaseY - 30 + tailWag * 0.5,
            tailBaseX - 15 + tailWag * 0.2, tailBaseY - 40
        );
        ctx.lineTo(tailBaseX - 12 + tailWag * 0.2, tailBaseY - 38);
        ctx.bezierCurveTo(
            tailBaseX - 20, tailBaseY - 28 + tailWag * 0.4,
            tailBaseX - 15, tailBaseY - 12 + tailWag * 0.2,
            tailBaseX + 3, tailBaseY - 2
        );
        ctx.fill();
        ctx.stroke();

        // === BACK LEGS ===
        ctx.fillStyle = '#e8941f';
        ctx.strokeStyle = '#c77c10';
        // Back leg (behind)
        ctx.fillRect(sx + 8, drawY + 42 - legOffset, 10, 14);
        ctx.strokeRect(sx + 8, drawY + 42 - legOffset, 10, 14);
        // Paw
        ctx.fillStyle = '#f5a623';
        ctx.fillRect(sx + 6, drawY + 52 - legOffset, 14, 6);

        // === BODY ===
        // Main body shape
        ctx.fillStyle = '#f5a623';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, drawY + 32, 20, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body outline
        ctx.strokeStyle = '#c77c10';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Calico patches - orange/ginger
        ctx.fillStyle = '#e8941f';
        ctx.beginPath();
        ctx.ellipse(sx + 30, drawY + 28, 12, 10, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Calico patches - black/dark
        ctx.fillStyle = '#3d3d3d';
        ctx.beginPath();
        ctx.ellipse(sx + 18, drawY + 35, 8, 6, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // White chest/belly
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, drawY + 38, 10, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // === FRONT LEGS ===
        ctx.fillStyle = '#f5a623';
        ctx.strokeStyle = '#c77c10';
        // Front leg
        ctx.fillRect(sx + 28, drawY + 40 + legOffset, 10, 16);
        ctx.strokeRect(sx + 28, drawY + 40 + legOffset, 10, 16);
        // White paw
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 26, drawY + 52 + legOffset, 14, 6);
        ctx.strokeStyle = '#ddd';
        ctx.strokeRect(sx + 26, drawY + 52 + legOffset, 14, 6);

        // === HEAD ===
        // Head base
        ctx.fillStyle = '#f5a623';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, drawY + 14, 18, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c77c10';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Face markings - ginger patch
        ctx.fillStyle = '#e8941f';
        ctx.beginPath();
        ctx.ellipse(sx + 32, drawY + 10, 8, 10, 0.4, 0, Math.PI * 2);
        ctx.fill();

        // === EARS ===
        // Left ear
        ctx.fillStyle = '#f5a623';
        ctx.beginPath();
        ctx.moveTo(sx + 12, drawY + 8);
        ctx.lineTo(sx + 4, drawY - 10);
        ctx.lineTo(sx + 20, drawY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner ear
        ctx.fillStyle = '#ffb6c1';
        ctx.beginPath();
        ctx.moveTo(sx + 12, drawY + 4);
        ctx.lineTo(sx + 7, drawY - 5);
        ctx.lineTo(sx + 17, drawY + 1);
        ctx.closePath();
        ctx.fill();

        // Right ear
        ctx.fillStyle = '#f5a623';
        ctx.beginPath();
        ctx.moveTo(sx + 36, drawY + 8);
        ctx.lineTo(sx + 44, drawY - 10);
        ctx.lineTo(sx + 28, drawY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner ear
        ctx.fillStyle = '#ffb6c1';
        ctx.beginPath();
        ctx.moveTo(sx + 36, drawY + 4);
        ctx.lineTo(sx + 41, drawY - 5);
        ctx.lineTo(sx + 31, drawY + 1);
        ctx.closePath();
        ctx.fill();

        // === FACE ===
        // Eyes - white
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(sx + 18, drawY + 12, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + 32, drawY + 12, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pupils (blink occasionally)
        const blinkPhase = Math.sin(t * 0.5);
        const pupilHeight = blinkPhase > 0.95 ? 1 : 5;
        ctx.fillStyle = '#2d5a27'; // Green cat eyes
        ctx.beginPath();
        ctx.ellipse(sx + 19, drawY + 13, 3, pupilHeight, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + 33, drawY + 13, 3, pupilHeight, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye shine
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(sx + 17, drawY + 11, 2, 0, Math.PI * 2);
        ctx.arc(sx + 31, drawY + 11, 2, 0, Math.PI * 2);
        ctx.fill();

        // Nose
        ctx.fillStyle = '#ffb6c1';
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2, drawY + 20);
        ctx.lineTo(sx + this.w / 2 - 4, drawY + 16);
        ctx.lineTo(sx + this.w / 2 + 4, drawY + 16);
        ctx.closePath();
        ctx.fill();

        // Mouth
        ctx.strokeStyle = '#c77c10';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2, drawY + 20);
        ctx.lineTo(sx + this.w / 2, drawY + 23);
        ctx.moveTo(sx + this.w / 2 - 5, drawY + 24);
        ctx.quadraticCurveTo(sx + this.w / 2, drawY + 27, sx + this.w / 2 + 5, drawY + 24);
        ctx.stroke();

        // Whiskers
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 1;
        // Left whiskers
        ctx.beginPath();
        ctx.moveTo(sx + 12, drawY + 18);
        ctx.lineTo(sx - 2, drawY + 15);
        ctx.moveTo(sx + 12, drawY + 21);
        ctx.lineTo(sx - 4, drawY + 22);
        ctx.moveTo(sx + 12, drawY + 24);
        ctx.lineTo(sx - 2, drawY + 28);
        ctx.stroke();
        // Right whiskers
        ctx.beginPath();
        ctx.moveTo(sx + 36, drawY + 18);
        ctx.lineTo(sx + 50, drawY + 15);
        ctx.moveTo(sx + 36, drawY + 21);
        ctx.lineTo(sx + 52, drawY + 22);
        ctx.moveTo(sx + 36, drawY + 24);
        ctx.lineTo(sx + 50, drawY + 28);
        ctx.stroke();

        // === PHONE (when using) ===
        if (this.state === PlayerState.CELLPHONE_USE || this.flashlightOn) {
            // Arm holding phone
            ctx.fillStyle = '#f5a623';
            ctx.fillRect(sx + 38, drawY + 25, 8, 18);
            // Phone
            ctx.fillStyle = '#222';
            ctx.fillRect(sx + 42, drawY + 20, 14, 24);
            ctx.strokeStyle = '#444';
            ctx.strokeRect(sx + 42, drawY + 20, 14, 24);
            // Screen
            ctx.fillStyle = this.flashlightOn ? '#fff' : '#4af';
            ctx.fillRect(sx + 44, drawY + 23, 10, 16);
        }

        // === STUN STARS ===
        if (this.state === PlayerState.STUNNED) {
            ctx.font = '16px sans-serif';
            for (let i = 0; i < 3; i++) {
                const angle = (t * 3 + i * 2.1) % (Math.PI * 2);
                const starX = sx + this.w / 2 + Math.cos(angle) * 22;
                const starY = drawY - 5 + Math.sin(angle) * 8;
                ctx.fillStyle = i % 2 === 0 ? '#FFD700' : '#fff';
                ctx.fillText('✦', starX - 4, starY + 4);
            }
        }

        // === HURT FLASH ===
        if (this.state === PlayerState.HURT) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
            ctx.fillRect(sx, drawY, this.w, this.h);
        }

        ctx.restore();

        // Draw flashlight cone if on
        if (this.flashlightOn) {
            this.drawFlashlight(ctx, cameraX);
        }
    }

    /**
     * Draw flashlight cone
     */
    drawFlashlight(ctx, cameraX) {
        const sx = this.x - cameraX + this.w / 2;
        const sy = this.y + this.h / 2;

        const gradient = ctx.createRadialGradient(sx, sy, 10, sx + this.facing * 100, sy, 150);
        gradient.addColorStop(0, 'rgba(255, 255, 200, 0.4)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 150, 0.2)');
        gradient.addColorStop(1, 'rgba(255, 255, 100, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + this.facing * 200, sy - 80);
        ctx.lineTo(sx + this.facing * 200, sy + 80);
        ctx.closePath();
        ctx.fill();
    }
}
