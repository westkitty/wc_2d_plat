/**
 * Entities.js — Non-enemy entities (Checkpoints, Powerups, Collectibles, etc.)
 * Per master prompt: Checkpoint, HiddenDexter, Powerup, Coin, Spike, InteractionZone
 */

import { playCheckpoint, playDexterSnort, playCoin, playPowerup } from './Audio.js';

// ========================
// BASE ENTITY CLASS
// ========================
export class Entity {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.active = true;
    }

    get rect() {
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    aabb(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    update(dt) { }
    draw(ctx, cameraX, cameraY = 0) { }
}

// ========================
// CHECKPOINT
// ========================
export class Checkpoint extends Entity {
    constructor(x, y) {
        super(x, y, 32, 48);
        this.activated = false;
    }

    activate() {
        if (!this.activated) {
            this.activated = true;
            playCheckpoint();
        }
    }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        const sy = this.y;

        // Pole
        ctx.fillStyle = this.activated ? '#2ecc71' : '#7f8c8d';
        ctx.fillRect(sx + 14, sy, 4, this.h);

        // Flag
        ctx.fillStyle = this.activated ? '#27ae60' : '#95a5a6';
        ctx.beginPath();
        ctx.moveTo(sx + 18, sy + 6);
        ctx.lineTo(sx + 38, sy + 18);
        ctx.lineTo(sx + 18, sy + 30);
        ctx.closePath();
        ctx.fill();

        // Checkmark when activated
        if (this.activated) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx + 22, sy + 16);
            ctx.lineTo(sx + 26, sy + 22);
            ctx.lineTo(sx + 34, sy + 12);
            ctx.stroke();
        }
    }
}

// ========================
// HIDDEN DEXTER (Secret collectible)
// ========================
export class HiddenDexter extends Entity {
    constructor(x, y) {
        super(x, y, 28, 28);
        this.collected = false;
        this.bobTimer = 0;
        this.glowTimer = 0;
    }

    update(dt) {
        this.bobTimer += dt * 2;
        this.glowTimer += dt * 4;
    }

    collect() {
        if (!this.collected) {
            this.collected = true;
            playDexterSnort();
            return true;
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.collected) return;

        const sx = this.x - cameraX;
        const sy = this.y + Math.sin(this.bobTimer) * 3;

        // Subtle glow (indicates it's special)
        const glowAlpha = 0.3 + Math.sin(this.glowTimer) * 0.15;
        ctx.fillStyle = `rgba(255, 200, 100, ${glowAlpha})`;
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + this.h / 2, this.w, 0, Math.PI * 2);
        ctx.fill();

        // Dog icon (placeholder for Dexter)
        ctx.fillStyle = '#8B4513'; // Brown
        // Body
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2 + 2, 10, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 6, 8, 0, Math.PI * 2);
        ctx.fill();
        // Ears
        ctx.fillRect(sx + 4, sy - 2, 5, 8);
        ctx.fillRect(sx + this.w - 9, sy - 2, 5, 8);
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 10, sy + 4, 3, 3);
        ctx.fillRect(sx + 15, sy + 4, 3, 3);
        // Nose
        ctx.fillRect(sx + 12, sy + 8, 4, 3);
        // Tail
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.moveTo(sx + this.w - 4, sy + this.h / 2);
        ctx.quadraticCurveTo(sx + this.w + 8, sy + this.h / 2 - 10, sx + this.w + 5, sy + this.h / 2 - 18);
        ctx.lineTo(sx + this.w + 2, sy + this.h / 2 - 16);
        ctx.quadraticCurveTo(sx + this.w + 4, sy + this.h / 2 - 8, sx + this.w - 4, sy + this.h / 2 + 3);
        ctx.fill();
    }
}

// ========================
// POWERUP
// Types per spec:
// - 'coffee' (Double-Double): Speed boost + increased fall speed
// - 'salmon' (Salmon Food): Water safety net
// - 'syrup' (Maple Syrup): Wall-stick buff
// - 'speed', 'invincible', 'doubleJump' (legacy)
// ========================
export class Powerup extends Entity {
    constructor(x, y, type) {
        super(x, y, 28, 28);
        this.type = type;
        this.collected = false;
        this.bobTimer = Math.random() * Math.PI * 2;
    }

    update(dt) {
        this.bobTimer += dt * 3;
    }

    collect() {
        if (!this.collected) {
            this.collected = true;
            playPowerup();
            return this.type;
        }
        return null;
    }

    draw(ctx, cameraX) {
        if (this.collected) return;

        const sx = this.x - cameraX;
        const sy = this.y + Math.sin(this.bobTimer) * 4;

        // Type-specific colors
        const colors = {
            coffee: '#8B4513',     // Brown (Double-Double coffee)
            salmon: '#FA8072',     // Salmon color
            syrup: '#D2691E',      // Chocolate/syrup brown
            speed: '#f39c12',      // Legacy
            invincible: '#9b59b6',
            doubleJump: '#3498db',
            magnet: '#e74c3c'
        };

        ctx.fillStyle = colors[this.type] || '#888';
        ctx.fillRect(sx, sy, this.w, this.h);

        // Border
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, this.w, this.h);

        // Draw type-specific icons
        ctx.fillStyle = '#fff';

        switch (this.type) {
            case 'coffee':
                // Coffee cup icon
                ctx.fillStyle = '#fff';
                ctx.fillRect(sx + 8, sy + 6, 12, 16);
                ctx.fillStyle = '#654321';
                ctx.fillRect(sx + 10, sy + 8, 8, 10);
                // Handle
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sx + 22, sy + 12, 4, -Math.PI / 2, Math.PI / 2);
                ctx.stroke();
                // Steam
                ctx.strokeStyle = '#fff';
                ctx.beginPath();
                ctx.moveTo(sx + 12, sy + 4);
                ctx.quadraticCurveTo(sx + 14, sy + 2, sx + 12, sy);
                ctx.moveTo(sx + 16, sy + 4);
                ctx.quadraticCurveTo(sx + 18, sy + 2, sx + 16, sy);
                ctx.stroke();
                break;

            case 'salmon':
                // Fish icon
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.ellipse(sx + this.w / 2, sy + this.h / 2, 10, 6, 0, 0, Math.PI * 2);
                ctx.fill();
                // Tail
                ctx.beginPath();
                ctx.moveTo(sx + 6, sy + 14);
                ctx.lineTo(sx + 2, sy + 8);
                ctx.lineTo(sx + 2, sy + 20);
                ctx.closePath();
                ctx.fill();
                // Eye
                ctx.fillStyle = '#FA8072';
                ctx.beginPath();
                ctx.arc(sx + 20, sy + 12, 2, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'syrup':
                // Maple leaf icon
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 16px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🍁', sx + this.w / 2, sy + this.h / 2);
                break;

            default:
                // Legacy icons
                const icons = {
                    speed: '⚡',
                    invincible: '★',
                    doubleJump: '↑↑',
                    magnet: '◎'
                };
                ctx.font = 'bold 16px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(icons[this.type] || '?', sx + this.w / 2, sy + this.h / 2);
        }
    }
}

// ========================
// COIN
// ========================
export class Coin extends Entity {
    constructor(x, y) {
        super(x, y, 24, 24);
        this.collected = false;
        this.spinTimer = Math.random() * Math.PI * 2;
    }

    update(dt) {
        this.spinTimer += dt * 5;
    }

    collect() {
        if (!this.collected) {
            this.collected = true;
            playCoin();
            return true;
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.collected) return;

        const sx = this.x - cameraX;
        const sy = this.y;

        // Spinning effect (width oscillates)
        const spinWidth = Math.abs(Math.cos(this.spinTimer)) * (this.w / 2);

        // Outer coin
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + this.h / 2, spinWidth, this.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Inner detail (only visible when not edge-on)
        if (spinWidth > 4) {
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.ellipse(sx + this.w / 2, sy + this.h / 2, spinWidth * 0.6, this.h / 3, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ========================
// SPIKE
// ========================
export class Spike extends Entity {
    constructor(x, y) {
        super(x, y, 24, 20);
    }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        const sy = this.y;

        ctx.fillStyle = '#555';
        ctx.beginPath();
        ctx.moveTo(sx, sy + this.h);
        ctx.lineTo(sx + this.w / 2, sy);
        ctx.lineTo(sx + this.w, sy + this.h);
        ctx.closePath();
        ctx.fill();

        // Highlight
        ctx.fillStyle = '#777';
        ctx.beginPath();
        ctx.moveTo(sx + 2, sy + this.h);
        ctx.lineTo(sx + this.w / 2, sy + 4);
        ctx.lineTo(sx + this.w / 2, sy + this.h);
        ctx.closePath();
        ctx.fill();
    }
}

// ========================
// INTERACTION ZONE (Phone-triggered)
// ========================
export class InteractionZone extends Entity {
    constructor(x, y, w, h, type) {
        super(x, y, w, h);
        this.type = type; // 'phone_gate', 'flyer_event', 'flashlight_unlock', etc.
        this.triggered = false;
        this.gateOpen = false;
    }

    /**
     * Trigger the interaction (called when player uses phone here)
     */
    trigger() {
        if (this.triggered) return null;

        this.triggered = true;

        switch (this.type) {
            case 'phone_gate':
                this.gateOpen = true;
                return { action: 'open_gate' };
            case 'flyer_event':
                return { action: 'spawn_item', item: 'coin_burst' };
            case 'flashlight_unlock':
                return { action: 'enable_flashlight' };
            default:
                return { action: 'generic' };
        }
    }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        const sy = this.y;

        if (this.type === 'phone_gate' && !this.gateOpen) {
            // Draw as a gate
            ctx.fillStyle = '#654321';
            ctx.fillRect(sx, sy, this.w, this.h);

            // Bars
            ctx.fillStyle = '#444';
            for (let i = 0; i < 4; i++) {
                ctx.fillRect(sx + 8 + i * 14, sy, 6, this.h);
            }

            // Phone icon hint
            ctx.fillStyle = '#4af';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('📱', sx + this.w / 2, sy + this.h / 2);
        } else if (!this.triggered) {
            // Generic interaction zone indicator
            ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(sx, sy, this.w, this.h);
            ctx.setLineDash([]);
        }
    }
}

// ========================
// EAST CAT — Finale NPC
// The destination of WestCat's journey
// ========================
export class EastCat extends Entity {
    constructor(x, y) {
        super(x, y, 48, 54);
        this.fistBumpActive = false;
        this.fistBumpTimer = 0;
        this.victoryTriggered = false;
        this.animTimer = 0;
    }

    update(dt) {
        this.animTimer += dt;

        if (this.fistBumpActive) {
            this.fistBumpTimer += dt;
        }
    }

    // Called when WestCat reaches East Cat
    triggerFistBump() {
        if (this.victoryTriggered) return false;
        this.fistBumpActive = true;
        this.victoryTriggered = true;
        return true;
    }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        const sy = this.y;

        // Idle bob
        const bob = Math.sin(this.animTimer * 3) * 2;

        // Draw East Cat (orange tabby, facing left to meet West Cat)

        // Body
        ctx.fillStyle = '#ff8c00';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2, sy + 32 + bob, 18, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 10 + bob, 14, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.beginPath();
        ctx.moveTo(sx + 10, sy + 5 + bob);
        ctx.lineTo(sx + 14, sy - 8 + bob);
        ctx.lineTo(sx + 22, sy + 4 + bob);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + this.w - 10, sy + 5 + bob);
        ctx.lineTo(sx + this.w - 14, sy - 8 + bob);
        ctx.lineTo(sx + this.w - 22, sy + 4 + bob);
        ctx.fill();

        // Inner ears
        ctx.fillStyle = '#ffb366';
        ctx.beginPath();
        ctx.moveTo(sx + 13, sy + 4 + bob);
        ctx.lineTo(sx + 15, sy - 3 + bob);
        ctx.lineTo(sx + 20, sy + 3 + bob);
        ctx.fill();

        // Eyes (looking left toward WestCat)
        ctx.fillStyle = '#2ecc71';
        ctx.beginPath();
        ctx.arc(sx + 16, sy + 9 + bob, 4, 0, Math.PI * 2);
        ctx.arc(sx + 32, sy + 9 + bob, 4, 0, Math.PI * 2);
        ctx.fill();

        // Pupils
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(sx + 14, sy + 9 + bob, 2, 0, Math.PI * 2);
        ctx.arc(sx + 30, sy + 9 + bob, 2, 0, Math.PI * 2);
        ctx.fill();

        // Nose
        ctx.fillStyle = '#ff69b4';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2, sy + 15 + bob, 2, 0, Math.PI * 2);
        ctx.fill();

        // Stripes (tabby pattern)
        ctx.strokeStyle = '#cc6600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + this.w / 2 - 3, sy + 2 + bob);
        ctx.lineTo(sx + this.w / 2, sy - 2 + bob);
        ctx.lineTo(sx + this.w / 2 + 3, sy + 2 + bob);
        ctx.stroke();

        // Tail (curled happily)
        ctx.strokeStyle = '#ff8c00';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx + 35, sy + 45 + bob);
        ctx.quadraticCurveTo(sx + 55, sy + 40 + bob, sx + 50, sy + 25 + bob);
        ctx.stroke();

        // FIST BUMP ANIMATION
        if (this.fistBumpActive) {
            const bumpProgress = Math.min(this.fistBumpTimer / 0.5, 1.0);
            const punchExtend = bumpProgress * 20;

            // East Cat's paw extending
            ctx.fillStyle = '#ff8c00';
            ctx.beginPath();
            ctx.ellipse(sx - punchExtend, sy + 25 + bob, 8, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Paw pad
            ctx.fillStyle = '#ffb366';
            ctx.beginPath();
            ctx.arc(sx - punchExtend, sy + 25 + bob, 3, 0, Math.PI * 2);
            ctx.fill();

            // Impact sparkles
            if (bumpProgress >= 0.8) {
                ctx.fillStyle = '#fff';
                const sparkleCount = 6;
                for (let i = 0; i < sparkleCount; i++) {
                    const angle = (i / sparkleCount) * Math.PI * 2 + this.fistBumpTimer * 3;
                    const dist = 15 + Math.sin(this.fistBumpTimer * 10 + i) * 5;
                    const sparkX = sx - punchExtend + Math.cos(angle) * dist;
                    const sparkY = sy + 25 + bob + Math.sin(angle) * dist;
                    ctx.beginPath();
                    ctx.arc(sparkX, sparkY, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else {
            // Normal paws
            ctx.fillStyle = '#ff8c00';
            ctx.beginPath();
            ctx.ellipse(sx + 12, sy + 48 + bob, 6, 4, 0, 0, Math.PI * 2);
            ctx.ellipse(sx + 36, sy + 48 + bob, 6, 4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ========================
// MOOSE BEAR — Dancing NPC for Bonus Level
// Per spec: Moose Bear Dancing Mission
// ========================
export class MooseBear extends Entity {
    constructor(x, y) {
        super(x, y, 64, 80);
        this.animTimer = 0;
        this.dancePhase = 0;
    }

    update(dt) {
        this.animTimer += dt;
        this.dancePhase = (this.dancePhase + dt * 2) % (Math.PI * 2);
    }

    draw(ctx, cameraX) {
        const sx = this.x - cameraX;
        const sy = this.y;

        // Dance animation offsets
        const bounce = Math.abs(Math.sin(this.dancePhase * 2)) * 8;
        const sway = Math.sin(this.dancePhase) * 10;
        const armSwing = Math.sin(this.dancePhase * 2) * 20;

        // Body (bear-brown)
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2 + sway, sy + 50 - bounce, 25, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs (dancing!)
        const leftLegX = sx + 20 + sway;
        const rightLegX = sx + 44 + sway;
        const leftLegY = sy + 70 - bounce + Math.sin(this.dancePhase * 2) * 5;
        const rightLegY = sy + 70 - bounce - Math.sin(this.dancePhase * 2) * 5;

        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.ellipse(leftLegX, leftLegY, 8, 12, 0.2, 0, Math.PI * 2);
        ctx.ellipse(rightLegX, rightLegY, 8, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Arms (waving!)
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        // Left arm
        ctx.beginPath();
        ctx.moveTo(sx + 10 + sway, sy + 45 - bounce);
        ctx.lineTo(sx - 10 + sway + armSwing, sy + 30 - bounce);
        ctx.stroke();
        // Right arm
        ctx.beginPath();
        ctx.moveTo(sx + 54 + sway, sy + 45 - bounce);
        ctx.lineTo(sx + 74 + sway - armSwing, sy + 30 - bounce);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.arc(sx + this.w / 2 + sway, sy + 20 - bounce, 18, 0, Math.PI * 2);
        ctx.fill();

        // Moose antlers!
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 4;
        // Left antler
        ctx.beginPath();
        ctx.moveTo(sx + 18 + sway, sy + 10 - bounce);
        ctx.lineTo(sx + 5 + sway, sy - 15 - bounce);
        ctx.lineTo(sx - 5 + sway, sy - 10 - bounce);
        ctx.moveTo(sx + 5 + sway, sy - 15 - bounce);
        ctx.lineTo(sx + 15 + sway, sy - 20 - bounce);
        ctx.stroke();
        // Right antler
        ctx.beginPath();
        ctx.moveTo(sx + 46 + sway, sy + 10 - bounce);
        ctx.lineTo(sx + 59 + sway, sy - 15 - bounce);
        ctx.lineTo(sx + 69 + sway, sy - 10 - bounce);
        ctx.moveTo(sx + 59 + sway, sy - 15 - bounce);
        ctx.lineTo(sx + 49 + sway, sy - 20 - bounce);
        ctx.stroke();

        // Ears
        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.arc(sx + 16 + sway, sy + 8 - bounce, 6, 0, Math.PI * 2);
        ctx.arc(sx + 48 + sway, sy + 8 - bounce, 6, 0, Math.PI * 2);
        ctx.fill();

        // Face
        ctx.fillStyle = '#a67c52';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2 + sway, sy + 28 - bounce, 10, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (happy dancing eyes!)
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(sx + 26 + sway, sy + 18 - bounce, 3, 0, Math.PI * 2);
        ctx.arc(sx + 38 + sway, sy + 18 - bounce, 3, 0, Math.PI * 2);
        ctx.fill();

        // Smile
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx + this.w / 2 + sway, sy + 25 - bounce, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();

        // Nose
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(sx + this.w / 2 + sway, sy + 28 - bounce, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}
