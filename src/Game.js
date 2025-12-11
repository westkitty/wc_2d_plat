/**
 * Game.js — Main game loop, state management, camera, and rendering
 * Entry point for the WestCat Goes East game.
 */

import { Keys, KeysJustPressed, updateInputState } from './Input.js';
import { Player, PHYSICS } from './Player.js';
import { Level, LevelMeta } from './Level.js';
import { Snail, Frog, Seagull, Rabbit, Raccoon, Squirrel, GreatHornedSentinel } from './Enemies.js';
import { Coin, EastCat, MooseBear } from './Entities.js';
import { playVictory, playDeath, playStomp, playPhoneUse } from './Audio.js';
import { Assets, loadAssets, drawPlayerSprite } from './Assets.js';

// ========================
// GAME CONFIGURATION
// ========================
// SNES-style virtual resolution (scaled 3× via CSS to 960×540 display)
const GAME = {
    width: 320,       // Virtual width (SNES-like)
    height: 180,      // Virtual height (SNES-like)
    TILE_SIZE: 16,    // Standard SNES tile size
    // Game state
    state: 'title', // 'title', 'playing', 'paused', 'victory', 'gameover', 'levelComplete'
    currentLevel: 1,
    maxLevels: 4,
    // Dexter tracking
    dextersFound: [false, false, false],
    bonusUnlocked: false,
    // Options (accessibility)
    options: {
        reducedMotion: false,
        brightenDarkness: false,
        assistMode: false,
    },
    // Weather
    rainParticles: [],
    // Timing
    time: 0,
};

// ========================
// CANVAS SETUP
// ========================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
// SNES-style pixel-perfect rendering - disable all smoothing
ctx.imageSmoothingEnabled = false;

// ========================
// CAMERA
// ========================
const Camera = {
    x: 0,
    y: 0,

    follow(player, levelWidth) {
        // Horizontal follow
        const targetX = player.centerX - GAME.width / 2;
        this.x += (targetX - this.x) * 0.1;
        this.x = Math.max(0, Math.min(this.x, levelWidth - GAME.width));

        // Vertical follow - keep player roughly centered vertically
        // Account for the fact that world coords are in 540 space scaled to 180
        const targetY = player.centerY - GAME.height / 2;
        this.y += (targetY - this.y) * 0.1;
        // Clamp to reasonable world bounds (allow some buffer for ground at y~460)
        this.y = Math.max(0, Math.min(this.y, 600 - GAME.height));
    },

    reset() {
        this.x = 0;
        this.y = 0;
    }
};

// ========================
// GAME OBJECTS
// ========================
let player = null;
let level = null;

function initGame() {
    player = new Player(80, 400);
    level = new Level();
    // TEST: Start at Level 4 (Boss)
    level.load(4);
    GAME.currentLevel = 4;

    const spawn = level.getSpawnPoint();
    player.respawn(spawn.x, spawn.y);

    Camera.reset();
    GAME.state = 'title';

    // Expose for debugging/testing
    window.WestCatDebug = {
        GAME,
        player,
        level,
        loadLevel: (n) => {
            loadLevel(n);
            GAME.state = 'playing'; // Force playing state
        },
        forceBonus: () => {
            GAME.dextersFound = [true, true, true];
            GAME.bonusUnlocked = true;
        }
    };
}

// ========================
// LEVEL MANAGEMENT
// ========================
function loadLevel(num) {
    GAME.currentLevel = num;
    level.load(num);

    // Store level meta for hazard checks
    level.meta = LevelMeta[num];

    // Spawn boss and East Cat for Level 4
    if (num === 4 && level.meta.isBossArena) {
        GAME.boss = new GreatHornedSentinel(480, 80); // Center arena, high up
        level.enemies.push(GAME.boss);

        // East Cat waits at the far end of the arena
        GAME.eastCat = new EastCat(860, 406); // Right side, on ground
    } else {
        GAME.boss = null;
        GAME.eastCat = null;
    }

    // Spawn Moose Bears for Level 5 bonus (dancing mission!)
    if (num === 5 && level.meta.isBonus) {
        GAME.mooseBears = [
            new MooseBear(600, 380),
            new MooseBear(1400, 380),
            new MooseBear(2200, 380),
            new MooseBear(3000, 380),
        ];
    } else {
        GAME.mooseBears = null;
    }

    const spawn = level.getSpawnPoint();
    player.respawn(spawn.x, spawn.y);

    Camera.reset();
    GAME.state = 'playing';
}

function nextLevel() {
    if (GAME.currentLevel < GAME.maxLevels) {
        loadLevel(GAME.currentLevel + 1);
    } else {
        // Check for bonus unlock
        if (GAME.dextersFound.every(d => d)) {
            GAME.bonusUnlocked = true;
        }
        GAME.state = 'victory';
        playVictory();
    }
}

function restartLevel() {
    loadLevel(GAME.currentLevel);
}

// ========================
// COLLISION HANDLING
// ========================
function handleCollisions() {
    const playerRect = player.rect;

    // Coins
    for (const coin of level.coins) {
        if (!coin.collected && player.aabb(playerRect, coin)) {
            coin.collected = true;
            player.coins++;
        }
    }

    // Spikes
    for (const spike of level.spikes) {
        if (player.aabb(playerRect, spike)) {
            player.hurt(1);
        }
    }

    // Checkpoints
    for (const cp of level.checkpoints) {
        if (!cp.activated && player.aabb(playerRect, cp.rect)) {
            cp.activate();
            level.currentCheckpoint = cp;
        }
    }

    // Powerups
    for (const pw of level.powerups) {
        if (!pw.collected && player.aabb(playerRect, pw.rect)) {
            const type = pw.collect();
            if (type) applyPowerup(type);
        }
    }

    // Hidden Dexters
    for (let i = 0; i < level.hiddenDexters.length; i++) {
        const dexter = level.hiddenDexters[i];
        if (!dexter.collected && player.aabb(playerRect, dexter.rect)) {
            if (dexter.collect()) {
                GAME.dextersFound[GAME.currentLevel - 1] = true;
            }
        }
    }

    // Interaction zones (phone required)
    if (Keys.phone && player.grounded) {
        for (const zone of level.interactionZones) {
            if (!zone.triggered && player.aabb(playerRect, zone.rect)) {
                const result = zone.trigger();
                if (result) {
                    handleInteractionResult(result);
                }
            }
        }
    }

    // Enemies
    for (const enemy of level.enemies) {
        if (enemy.dead) continue;

        // Player vs enemy collision
        if (player.aabb(playerRect, enemy.rect)) {
            // Check if stomping (player falling onto enemy)
            if (player.vy > 100 && playerRect.y + playerRect.h - enemy.y < 20) {
                enemy.dead = true;
                player.vy = -PHYSICS.jumpSpeed * 0.7; // Bounce
                playStomp();
            } else {
                // Player takes damage
                player.hurt(1);
            }
        }

        // Special enemy attacks
        if (enemy instanceof Frog && enemy.checkTongueHit(playerRect)) {
            player.stun(0.8);
        }

        if (enemy instanceof Seagull && enemy.checkProjectileHit(playerRect)) {
            player.hurt(1);
        }

        if (enemy instanceof Rabbit && enemy.checkHeadLanding(playerRect)) {
            player.stun(0.6);
        }

        // Snail trail slipperiness
        if (enemy instanceof Snail && enemy.isOnTrail(player.x, player.y, player.w, player.h)) {
            // Reduce friction when on snail trail
            player.vx *= 1.02; // Slight acceleration on slippery surface
        }

        // Raccoon apple projectile check
        if (enemy instanceof Raccoon && enemy.checkProjectileHit(playerRect)) {
            player.hurt(1);
        }
    }

    // Water hazard check (Level 2: Cowichan River)
    if (level.waterZone && level.meta && level.meta.hasWater) {
        const wz = level.waterZone;
        if (player.x + player.w > wz.x && player.x < wz.x + wz.w &&
            player.y + player.h > wz.y) {
            // Player is in water!
            if (player.salmonRescue()) {
                // Salmon saved the player - show rescue animation would go here
            } else {
                // No salmon - restart from checkpoint
                if (level.currentCheckpoint) {
                    const spawn = level.getSpawnPoint();
                    player.respawn(spawn.x, spawn.y);
                } else {
                    player.die();
                }
            }
        }
    }

    // Boss fight handling (Level 4)
    if (GAME.boss && !GAME.boss.dead) {
        // Stomp boss head to damage
        if (player.vy > 0 && GAME.boss.checkStomp(playerRect, player.vy)) {
            player.vy = -PHYSICS.jumpSpeed * 0.8; // Bounce off
            playStomp();
        }

        // Feather projectiles hurt player
        if (GAME.boss.checkFeatherHit(playerRect)) {
            player.hurt(1);
        }

        // Touching boss body hurts player (except when stomping)
        if (player.aabb(playerRect, GAME.boss.rect) && player.vy <= 0) {
            player.hurt(1);
        }
    }

    // East Cat fist bump finale (after boss defeated)
    if (GAME.eastCat && GAME.boss && GAME.boss.dead) {
        // Update East Cat animation
        GAME.eastCat.update(1 / 60);

        // Check if player reaches East Cat
        if (!GAME.eastCat.victoryTriggered &&
            player.aabb(playerRect, GAME.eastCat.rect)) {
            GAME.eastCat.triggerFistBump();
            player.victory(); // WestCat does victory pose
        }

        // After fist bump animation completes, go to victory screen
        if (GAME.eastCat.fistBumpActive && GAME.eastCat.fistBumpTimer > 2.0) {
            GAME.state = 'victory';
            playVictory();
        }
    }

    // Fall death (world coords: ground is at y~460, so 700 is well below)
    if (player.y > 700) {
        if (level.currentCheckpoint) {
            const spawn = level.getSpawnPoint();
            player.respawn(spawn.x, spawn.y);
        } else {
            player.die();
        }
    }

    // Level complete check (don't trigger on boss arena - boss defeat handles it)
    if (GAME.currentLevel !== 4 && player.x + player.w > level.width - 64) {
        player.victory();
        GAME.state = 'levelComplete';
        playVictory();
    }
}

function applyPowerup(type) {
    // Use player's applyPowerup method for new powerups
    player.applyPowerup(type);

    // Legacy handling for migration
    switch (type) {
        case 'magnet':
            // Attract nearby coins
            for (const coin of level.coins) {
                if (!coin.collected) {
                    const dx = player.centerX - (coin.x + coin.w / 2);
                    const dy = player.centerY - (coin.y + coin.h / 2);
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 200) {
                        coin.x += dx * 0.1;
                        coin.y += dy * 0.1;
                    }
                }
            }
            break;
    }
}

function handleInteractionResult(result) {
    switch (result.action) {
        case 'open_gate':
            // Gate already opens via zone.gateOpen flag
            playPhoneUse();
            break;
        case 'spawn_item':
            // Spawn coins
            for (let i = 0; i < 5; i++) {
                level.coins.push({
                    x: player.x + i * 30,
                    y: player.y - 50 - i * 10,
                    w: 24, h: 24,
                    collected: false
                });
            }
            break;
        case 'enable_flashlight':
            player.flashlightOn = true;
            break;
    }
}

// ========================
// WEATHER SYSTEM
// ========================
function updateWeather(dt) {
    level.updateWeather(player.x);

    if (level.weatherState === 'rain') {
        // Spawn rain particles
        if (!GAME.options.reducedMotion) {
            for (let i = 0; i < 3; i++) {
                GAME.rainParticles.push({
                    x: Camera.x + Math.random() * GAME.width,
                    y: -10,
                    speed: 400 + Math.random() * 200,
                    life: 2
                });
            }
        }

        // Update rain
        GAME.rainParticles = GAME.rainParticles.filter(p => {
            p.y += p.speed * dt;
            p.life -= dt;
            return p.life > 0 && p.y < GAME.height;
        });
    } else {
        GAME.rainParticles = [];
    }
}

function drawWeather() {
    if (level.weatherState === 'rain') {
        ctx.strokeStyle = 'rgba(150, 180, 220, 0.6)';
        ctx.lineWidth = 1;
        for (const p of GAME.rainParticles) {
            ctx.beginPath();
            ctx.moveTo(p.x - Camera.x, p.y);
            ctx.lineTo(p.x - Camera.x - 2, p.y + 15);
            ctx.stroke();
        }
    }
}

// ========================
// LIGHTING SYSTEM
// ========================
function drawLighting() {
    let lightLevel = level.lightLevel;

    // Boss arena Phase 2: darken arena
    if (GAME.boss && GAME.boss.phase === 2) {
        lightLevel *= GAME.boss.arenaLight;
    }

    // Brighten if accessibility option is on
    if (GAME.options.brightenDarkness) {
        lightLevel = Math.max(lightLevel, 0.5);
    }

    // Apply darkness overlay
    if (lightLevel < 1.0) {
        const darkness = 1.0 - lightLevel;
        ctx.fillStyle = `rgba(0, 0, 30, ${darkness * 0.7})`;
        ctx.fillRect(0, 0, GAME.width, GAME.height);

        // Cut out light around player if they have flashlight
        if (player.flashlightOn) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';
            const gradient = ctx.createRadialGradient(
                player.centerX - Camera.x, player.centerY,
                10,
                player.centerX - Camera.x, player.centerY,
                150
            );
            gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, GAME.width, GAME.height);
            ctx.restore();
        }

        // Moonlight spotlights in boss arena Phase 2
        if (GAME.boss && GAME.boss.phase === 2) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';

            // Three moonlight beams
            const beamPositions = [
                GAME.width * 0.2,
                GAME.width * 0.5,
                GAME.width * 0.8
            ];

            for (const bx of beamPositions) {
                const gradient = ctx.createRadialGradient(bx, 50, 10, bx, 50, 60);
                gradient.addColorStop(0, 'rgba(200, 220, 255, 0.4)');
                gradient.addColorStop(1, 'rgba(200, 220, 255, 0)');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.moveTo(bx - 30, 0);
                ctx.lineTo(bx + 30, 0);
                ctx.lineTo(bx + 60, GAME.height);
                ctx.lineTo(bx - 60, GAME.height);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}

// ========================
// DRAWING
// ========================
/**
 * SNES-style background - flat colors, no gradients, pixel-aligned blocks
 */
function drawBackground() {
    const lightLevel = level.lightLevel;

    // Sky - solid flat color (SNES-style, no gradients)
    const skyColor = lightLevel > 0.7 ? '#5090c0' : lightLevel > 0.4 ? '#304060' : '#101828';
    ctx.fillStyle = skyColor;
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    // Far mountains - simple triangular shapes with flat fill
    const mountainColor = lightLevel > 0.5 ? '#406040' : '#203020';
    ctx.fillStyle = mountainColor;
    for (let i = 0; i < 8; i++) {
        const px = Math.floor((i * 60 - (Camera.x * 0.1) % 60));
        const h = 30 + (i % 3) * 10;
        // Simple triangle - no curves
        ctx.beginPath();
        ctx.moveTo(px, GAME.height);
        ctx.lineTo(px + 30, GAME.height - h);
        ctx.lineTo(px + 60, GAME.height);
        ctx.closePath();
        ctx.fill();
    }

    // Mid hills - blocky rectangles for parallax depth
    const hillColor = lightLevel > 0.5 ? '#308030' : '#104010';
    ctx.fillStyle = hillColor;
    for (let i = 0; i < 10; i++) {
        const px = Math.floor((i * 50 - (Camera.x * 0.2) % 50));
        const h = 20 + (i % 4) * 5;
        // Blocky hill shape
        ctx.fillRect(px, GAME.height - h, 50, h);
    }

    // Near bushes - small rectangles
    const bushColor = lightLevel > 0.5 ? '#206820' : '#082808';
    ctx.fillStyle = bushColor;
    for (let i = 0; i < 15; i++) {
        const px = Math.floor((i * 30 - (Camera.x * 0.35) % 30));
        const h = 12 + (i % 3) * 4;
        ctx.fillRect(px, GAME.height - h, 30, h);
    }

    // Clouds - simple rectangular blocks (SNES-style)
    if (lightLevel > 0.3) {
        ctx.fillStyle = lightLevel > 0.5 ? '#e0e8f0' : '#606878';
        for (let i = 0; i < 4; i++) {
            const cx = Math.floor((i * 100 - (Camera.x * 0.05) % 100));
            const cy = 15 + (i % 2) * 8;
            // Blocky cloud shape using rectangles
            ctx.fillRect(cx, cy, 20, 8);
            ctx.fillRect(cx + 6, cy - 4, 10, 4);
            ctx.fillRect(cx + 16, cy, 12, 6);
        }
    }
}

/**
 * SNES-style platform drawing - flat colors, pixel tiles, no gradients
 */
function drawPlatforms() {
    const T = GAME.TILE_SIZE; // 16px tiles

    for (const p of level.platforms) {
        const x = Math.floor(p.x - Camera.x);
        const y = Math.floor(p.y);
        const w = Math.floor(p.w);
        const h = Math.floor(p.h);

        if (p.type === 'ground') {
            // === GROUND TILES (SNES-style) ===
            // Grass top layer - 4px solid green strip
            ctx.fillStyle = '#38a830'; // SNES grass green
            ctx.fillRect(x, y, w, 4);

            // Dirt body - solid brown
            ctx.fillStyle = '#885818'; // SNES dirt brown
            ctx.fillRect(x, y + 4, w, h - 4);

            // Simple texture pattern using darker rectangles
            ctx.fillStyle = '#604010';
            const tileCount = Math.floor(w / T);
            for (let tx = 0; tx < tileCount; tx++) {
                // Dirt texture dots - simple 2x2 squares
                const dotX = x + tx * T + 6;
                const dotY = y + 8;
                ctx.fillRect(dotX, dotY, 2, 2);
                ctx.fillRect(dotX + 8, dotY + 6, 2, 2);
            }

            // Grass highlight line
            ctx.fillStyle = '#48c840';
            ctx.fillRect(x, y, w, 1);

        } else {
            // === FLOATING PLATFORMS (SNES-style) ===
            const isTree = p.type === 'tree_platform';

            // Main platform body - flat color
            ctx.fillStyle = isTree ? '#604020' : '#686058';
            ctx.fillRect(x, y, w, h);

            // Top highlight strip (1px)
            ctx.fillStyle = isTree ? '#806040' : '#888078';
            ctx.fillRect(x, y, w, 2);

            // Bottom dark edge (1px)
            ctx.fillStyle = isTree ? '#402810' : '#484038';
            ctx.fillRect(x, y + h - 2, w, 2);

            // Left/right edges for depth
            ctx.fillStyle = isTree ? '#503018' : '#585048';
            ctx.fillRect(x, y + 2, 2, h - 4);
            ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
        }
    }
}

function drawEntities() {
    // Coins - SNES-style 8x8 square tiles
    for (const coin of level.coins) {
        if (!coin.collected) {
            const sx = Math.floor(coin.x - Camera.x);
            const sy = Math.floor(coin.y);
            // Simple square coin (8x8 or coin.w)
            ctx.fillStyle = '#f8d830'; // SNES gold
            ctx.fillRect(sx, sy, coin.w, coin.h);
            // Inner highlight
            ctx.fillStyle = '#fff890';
            ctx.fillRect(sx + 1, sy + 1, 2, 2);
            // Inner shadow
            ctx.fillStyle = '#c8a020';
            ctx.fillRect(sx + coin.w - 3, sy + coin.h - 3, 2, 2);
        }
    }

    // Spikes - simple triangle blocks
    ctx.fillStyle = '#484848';
    for (const spike of level.spikes) {
        const sx = Math.floor(spike.x - Camera.x);
        const sy = Math.floor(spike.y);
        // Triangle shape (SNES-style using path)
        ctx.beginPath();
        ctx.moveTo(sx, sy + spike.h);
        ctx.lineTo(sx + spike.w / 2, sy);
        ctx.lineTo(sx + spike.w, sy + spike.h);
        ctx.closePath();
        ctx.fill();
    }

    // Checkpoints
    for (const cp of level.checkpoints) {
        cp.draw(ctx, Camera.x);
    }

    // Powerups
    for (const pw of level.powerups) {
        pw.draw(ctx, Camera.x);
    }

    // Hidden Dexters
    for (const dexter of level.hiddenDexters) {
        dexter.draw(ctx, Camera.x);
    }

    // Interaction zones
    for (const zone of level.interactionZones) {
        zone.draw(ctx, Camera.x);
    }

    // Enemies
    for (const enemy of level.enemies) {
        if (!enemy.dead) {
            enemy.draw(ctx, Camera.x);
        }
    }

    // East Cat (finale NPC in boss arena)
    if (GAME.eastCat && GAME.currentLevel === 4) {
        GAME.eastCat.draw(ctx, Camera.x);
    }

    // Moose Bears (bonus level dancing)
    if (GAME.mooseBears && GAME.currentLevel === 5) {
        for (const bear of GAME.mooseBears) {
            bear.draw(ctx, Camera.x);
        }
    }
}

function drawGoalFlag() {
    const flagX = level.width - 80 - Camera.x;
    const flagY = 380;

    // Pole
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(flagX + 30, flagY, 8, 80);

    // Flag
    ctx.fillStyle = '#FF4500';
    ctx.beginPath();
    ctx.moveTo(flagX + 38, flagY);
    ctx.lineTo(flagX + 80, flagY + 20);
    ctx.lineTo(flagX + 38, flagY + 40);
    ctx.fill();

    // Star
    ctx.fillStyle = '#FFD700';
    ctx.font = '24px sans-serif';
    ctx.fillText('★', flagX + 45, flagY + 28);
}

function drawHUD() {
    // Health hearts
    for (let i = 0; i < player.maxHealth; i++) {
        ctx.fillStyle = i < player.health ? '#e74c3c' : '#444';
        ctx.beginPath();
        ctx.arc(25 + i * 35, 25, 12, 0, Math.PI * 2);
        ctx.fill();
    }

    // Coins
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('🪙 ' + player.coins, 25, 60);

    // Level name
    if (level.meta) {
        ctx.fillStyle = '#fff';
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(level.meta.name, GAME.width - 20, 25);
        ctx.textAlign = 'left';
    }

    // Dexter indicators
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = GAME.dextersFound[i] ? '#8B4513' : '#444';
        ctx.beginPath();
        ctx.arc(GAME.width - 80 + i * 25, 50, 8, 0, Math.PI * 2);
        ctx.fill();
    }

    // Active powerups
    let iconX = GAME.width - 50;
    if (player.speedBoost) {
        ctx.fillStyle = '#f39c12';
        ctx.fillRect(iconX, 70, 24, 24);
        ctx.fillStyle = '#fff';
        ctx.font = '14px sans-serif';
        ctx.fillText('⚡', iconX + 5, 88);
        iconX -= 30;
    }
    if (player.invincibleTimer > 0) {
        ctx.fillStyle = '#9b59b6';
        ctx.fillRect(iconX, 70, 24, 24);
        ctx.fillStyle = '#fff';
        ctx.fillText('★', iconX + 5, 88);
    }
}

function drawTitleScreen() {
    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, GAME.height);
    grad.addColorStop(0, '#1a1a2e');
    grad.addColorStop(1, '#16213e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    // Title
    ctx.fillStyle = '#f5a623';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐱 West Cat Goes East 🌅', GAME.width / 2, 140);

    // Subtitle
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.fillText('A 16-bit Platformer Adventure', GAME.width / 2, 180);

    // Instructions
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#aaa';
    const instructions = [
        'Arrow Keys / WASD — Move & Jump',
        'C / P — Use Cellphone',
        '',
        'Collect coins, find hidden Dexters, reach the goal!'
    ];
    instructions.forEach((line, i) => {
        ctx.fillText(line, GAME.width / 2, 260 + i * 28);
    });

    // Start button
    ctx.fillStyle = '#27ae60';
    ctx.beginPath();
    ctx.roundRect(GAME.width / 2 - 120, GAME.height - 140, 240, 60, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press Enter to Start', GAME.width / 2, GAME.height - 102);

    // Bonus level indicator
    if (GAME.bonusUnlocked) {
        ctx.fillStyle = '#f39c12';
        ctx.font = '18px sans-serif';
        ctx.fillText('🎁 Bonus Level Unlocked! Press B to play', GAME.width / 2, GAME.height - 50);
    }

    ctx.textAlign = 'left';
}

function drawPauseScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', GAME.width / 2, GAME.height / 2 - 40);

    ctx.font = '20px sans-serif';
    ctx.fillText('Press Escape to Resume', GAME.width / 2, GAME.height / 2 + 10);

    // Options
    ctx.font = '16px sans-serif';
    ctx.fillStyle = GAME.options.reducedMotion ? '#2ecc71' : '#aaa';
    ctx.fillText('[R] Reduced Motion: ' + (GAME.options.reducedMotion ? 'ON' : 'OFF'), GAME.width / 2, GAME.height / 2 + 60);

    ctx.fillStyle = GAME.options.brightenDarkness ? '#2ecc71' : '#aaa';
    ctx.fillText('[B] Brighten Darkness: ' + (GAME.options.brightenDarkness ? 'ON' : 'OFF'), GAME.width / 2, GAME.height / 2 + 90);

    ctx.textAlign = 'left';
}

function drawVictoryScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    ctx.fillStyle = '#f5a623';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎉 VICTORY! 🎉', GAME.width / 2, GAME.height / 2 - 40);

    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    const dexterCount = GAME.dextersFound.filter(d => d).length;
    ctx.fillText(`Coins: ${player.coins}  |  Dexters: ${dexterCount}/3`, GAME.width / 2, GAME.height / 2 + 10);

    ctx.font = '18px sans-serif';
    ctx.fillText('Press Enter to Return to Title', GAME.width / 2, GAME.height / 2 + 60);

    if (GAME.bonusUnlocked) {
        ctx.fillStyle = '#f39c12';
        ctx.fillText('🐕 All Dexters Found! Bonus Level Unlocked!', GAME.width / 2, GAME.height / 2 + 100);
    }

    ctx.textAlign = 'left';
}

function drawLevelCompleteScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    ctx.fillStyle = '#2ecc71';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Level Complete!', GAME.width / 2, GAME.height / 2 - 30);

    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Press Enter for Next Level', GAME.width / 2, GAME.height / 2 + 20);

    ctx.textAlign = 'left';
}

function drawGameOverScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);

    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💫 West Cat Down 💫', GAME.width / 2, GAME.height / 2 - 30);

    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Press Enter to Retry', GAME.width / 2, GAME.height / 2 + 20);

    ctx.textAlign = 'left';
}

// ========================
// GAME LOOP
// ========================
let lastTime = 0;

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    GAME.time += dt;

    // Update input state
    updateInputState();

    // Handle global input
    handleGlobalInput();

    // Clear
    ctx.clearRect(0, 0, GAME.width, GAME.height);

    switch (GAME.state) {
        case 'title':
            drawTitleScreen();
            break;

        case 'playing':
            // Update
            player.update(dt, level, GAME.options);
            for (const enemy of level.enemies) {
                enemy.update(dt, level, player);
            }
            for (const pw of level.powerups) pw.update(dt);
            for (const dexter of level.hiddenDexters) dexter.update(dt);

            // Update Moose Bears (bonus level)
            if (GAME.mooseBears) {
                for (const bear of GAME.mooseBears) bear.update(dt);
            }

            updateWeather(dt);
            handleCollisions();
            Camera.follow(player, level.width);

            // Check for death
            if (player.dead) {
                GAME.state = 'gameover';
                playDeath();
            }

            // Draw with camera offset for vertical scrolling
            ctx.save();
            ctx.translate(0, -Camera.y);

            drawBackground();
            drawPlatforms();
            drawEntities();
            drawGoalFlag();
            if (!drawPlayerSprite(ctx, player, Camera.x)) player.draw(ctx, Camera.x);
            drawWeather();

            ctx.restore();

            // Draw lighting and HUD in screen space (not offset)
            drawLighting();
            drawHUD();
            break;

        case 'paused':
            // Draw frozen game state with camera offset
            ctx.save();
            ctx.translate(0, -Camera.y);
            drawBackground();
            drawPlatforms();
            drawEntities();
            drawGoalFlag();
            if (!drawPlayerSprite(ctx, player, Camera.x)) player.draw(ctx, Camera.x);
            ctx.restore();
            drawHUD();
            drawPauseScreen();
            break;

        case 'levelComplete':
            ctx.save();
            ctx.translate(0, -Camera.y);
            drawBackground();
            drawPlatforms();
            drawEntities();
            drawGoalFlag();
            if (!drawPlayerSprite(ctx, player, Camera.x)) player.draw(ctx, Camera.x);
            ctx.restore();
            drawHUD();
            drawLevelCompleteScreen();
            break;

        case 'victory':
            drawBackground();
            drawVictoryScreen();
            break;

        case 'gameover':
            ctx.save();
            ctx.translate(0, -Camera.y);
            drawBackground();
            drawPlatforms();
            drawEntities();
            if (!drawPlayerSprite(ctx, player, Camera.x)) player.draw(ctx, Camera.x);
            ctx.restore();
            drawHUD();
            drawGameOverScreen();
            break;
    }

    requestAnimationFrame(gameLoop);
}

function handleGlobalInput() {
    // Title screen
    if (GAME.state === 'title') {
        if (KeysJustPressed.up || Keys.phone) {
            loadLevel(1);
        }
        // Bonus level
        if (GAME.bonusUnlocked && Keys.phone) {
            loadLevel(5);
        }
    }

    // Pause toggle
    if (KeysJustPressed.pause) {
        if (GAME.state === 'playing') {
            GAME.state = 'paused';
        } else if (GAME.state === 'paused') {
            GAME.state = 'playing';
        }
    }

    // Pause menu options
    if (GAME.state === 'paused') {
        if (Keys.left || Keys.right) {
            // Could navigate options here
        }
    }

    // Level complete / victory / gameover
    if (GAME.state === 'levelComplete' && KeysJustPressed.up) {
        nextLevel();
    }
    if (GAME.state === 'victory' && KeysJustPressed.up) {
        GAME.state = 'title';
        initGame();
    }
    if (GAME.state === 'gameover' && KeysJustPressed.up) {
        restartLevel();
    }
}

// Handle Enter key for menus
window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (GAME.state === 'title') {
            loadLevel(1);
        } else if (GAME.state === 'levelComplete') {
            nextLevel();
        } else if (GAME.state === 'victory') {
            GAME.state = 'title';
            initGame();
        } else if (GAME.state === 'gameover') {
            restartLevel();
        }
    }
    // Pause screen options
    if (GAME.state === 'paused') {
        if (e.key.toLowerCase() === 'r') {
            GAME.options.reducedMotion = !GAME.options.reducedMotion;
        }
        if (e.key.toLowerCase() === 'b') {
            GAME.options.brightenDarkness = !GAME.options.brightenDarkness;
        }
    }
    // Bonus level from title
    if (GAME.state === 'title' && e.key.toLowerCase() === 'b' && GAME.bonusUnlocked) {
        loadLevel(5);
    }
});

// ========================
// INITIALIZATION
// ========================
// Load assets first, then start game
loadAssets().then(() => {
    initGame();
    requestAnimationFrame(gameLoop);
    console.log('West Cat Goes East — Game loaded with assets!');
}).catch(err => {
    console.warn('Asset loading had issues, starting with procedural fallback:', err);
    initGame();
    requestAnimationFrame(gameLoop);
});
