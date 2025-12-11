/**
 * Level.js — Level layout definitions and entity placement
 * Defines all 4 main levels + bonus level per spec:
 * L1: Downtown Duncan, L2: Cowichan River Crossing, L3: Forest Edge/Cedar Climb
 * L4: Boss Arena (Great Horned Sentinel), L5: Bonus Paradise
 */

import { Snail, Bat, Frog, Seagull, Rabbit, Raccoon, Squirrel } from './Enemies.js';
import { Checkpoint, HiddenDexter, Powerup, Coin, Spike, InteractionZone } from './Entities.js';

// ========================
// LEVEL METADATA (per spec)
// ========================
export const LevelMeta = {
    1: {
        name: 'Downtown Duncan',
        description: 'Sidewalks, wires, raccoons throw apples',
        weather: 'none',
        weatherTriggerX: 2400,
        baseLightLevel: 1.0,
    },
    2: {
        name: 'Cowichan River Crossing',
        description: 'Floating logs, canoes, seagulls in W-pattern',
        weather: 'none',
        baseLightLevel: 0.9,
        hasWater: true, // Water hazard
    },
    3: {
        name: 'Forest Edge / Cedar Climb',
        description: 'Giant cedars, vertical climb, squirrels',
        weather: 'none',
        baseLightLevel: 0.6,
    },
    4: {
        name: 'Boss Arena',
        description: 'The Great Horned Sentinel',
        weather: 'none',
        baseLightLevel: 0.5,
        isBossArena: true,
    },
    5: {
        name: 'Bonus Paradise',
        description: 'Moose Bear Dancing Mission - unlocked by 3 Dexters',
        weather: 'none',
        baseLightLevel: 1.0,
        isBonus: true,
    }
};

// ========================
// LEVEL CLASS
// ========================
export class Level {
    constructor() {
        this.platforms = [];
        this.enemies = [];
        this.coins = [];
        this.spikes = [];
        this.checkpoints = [];
        this.powerups = [];
        this.hiddenDexters = [];
        this.interactionZones = [];
        this.waterZone = null; // Only set on levels with water

        this.spawn = { x: 80, y: 400 };
        this.width = 3600;
        this.currentCheckpoint = null;

        this.meta = null;
        this.weatherState = 'none';
        this.lightLevel = 1.0;
    }

    /**
     * Clear all entities
     */
    clear() {
        this.platforms = [];
        this.enemies = [];
        this.coins = [];
        this.spikes = [];
        this.checkpoints = [];
        this.powerups = [];
        this.hiddenDexters = [];
        this.interactionZones = [];
        this.waterZone = null; // Reset water zone
        this.currentCheckpoint = null;
    }

    /**
     * Load a level by number
     * @param {number} levelNum - Level number (1-5)
     */
    load(levelNum) {
        this.clear();
        this.meta = LevelMeta[levelNum] || LevelMeta[1];
        this.weatherState = this.meta.weather;
        this.lightLevel = this.meta.baseLightLevel;

        switch (levelNum) {
            case 1: this.buildLevel1(); break;
            case 2: this.buildLevel2(); break;
            case 3: this.buildLevel3(); break;
            case 4: this.buildLevel4(); break;
            case 5: this.buildLevel5(); break;
            default: this.buildLevel1();
        }
    }

    // ========================
    // LEVEL 1: DOWNTOWN DUNCAN
    // Per spec: Raccoons throw apples, overhead wires, coffee powerup
    // ========================
    buildLevel1() {
        this.width = 7200;
        const groundY = 460;
        const groundH = 80;

        // Ground segments with gaps
        const groundSegments = [
            { x: 0, w: 800 },
            { x: 880, w: 600 },
            { x: 1560, w: 700 },
            { x: 2340, w: 600 },
            { x: 3020, w: 800 },
            { x: 3900, w: 700 },
            { x: 4680, w: 600 },
            { x: 5360, w: 800 },
            { x: 6240, w: 960 },
        ];
        groundSegments.forEach(s => {
            this.platforms.push({ x: s.x, y: groundY, w: s.w, h: groundH, type: 'ground' });
        });

        // Overhead wire platforms (per spec - main navigation)
        const wirePlatforms = [
            { x: 400, y: 360, w: 200 },
            { x: 700, y: 280, w: 180 },
            { x: 1100, y: 320, w: 160 },
            { x: 1800, y: 340, w: 200 },
            { x: 2200, y: 260, w: 180 },
            { x: 2600, y: 300, w: 160 },
            { x: 3200, y: 280, w: 200 },
            { x: 3600, y: 340, w: 180 },
            { x: 4100, y: 300, w: 160 },
            { x: 4500, y: 260, w: 200 },
            { x: 5000, y: 320, w: 180 },
            { x: 5600, y: 280, w: 160 },
            { x: 6000, y: 340, w: 200 },
            { x: 6500, y: 300, w: 180 },
        ];
        wirePlatforms.forEach(p => {
            this.platforms.push({ x: p.x, y: p.y, w: p.w, h: 12, type: 'wire' });
        });

        // Coins along the path
        this.addCoinLine(200, 420, 8, 40);
        this.addCoinLine(700, 240, 6, 40);
        this.addCoinLine(1200, 400, 10, 40);
        this.addCoinLine(2200, 220, 8, 40);
        this.addCoinLine(3300, 400, 12, 40);
        this.addCoinLine(4500, 220, 8, 40);
        this.addCoinLine(5600, 240, 6, 40);
        this.addCoinLine(6600, 400, 10, 40);

        // Spikes in gaps
        [850, 1530, 2310, 2990, 3870, 4650, 5330, 6210].forEach(x => {
            this.spikes.push({ x, y: groundY - 20, w: 24, h: 20 });
        });

        // ENEMIES - RACCOONS per spec (throw half-eaten apples)
        this.enemies.push(new Raccoon(600, groundY - 36));
        this.enemies.push(new Raccoon(1400, groundY - 36));
        this.enemies.push(new Raccoon(2500, groundY - 36));
        this.enemies.push(new Raccoon(3400, groundY - 36));
        this.enemies.push(new Raccoon(4200, groundY - 36));
        this.enemies.push(new Raccoon(5100, groundY - 36));
        // A few seagulls overhead
        this.enemies.push(new Seagull(2800, 150));
        this.enemies.push(new Seagull(5400, 130));

        // Checkpoints
        this.checkpoints.push(new Checkpoint(1800, groundY - 48));
        this.checkpoints.push(new Checkpoint(4200, groundY - 48));

        // POWERUPS - "Double-Double" coffee per spec
        this.powerups.push(new Powerup(900, 320, 'coffee'));
        this.powerups.push(new Powerup(3000, 400, 'coffee'));
        this.powerups.push(new Powerup(5200, 260, 'coffee'));

        // Hidden Dexter - tucked behind end platform
        this.hiddenDexters.push(new HiddenDexter(6800, 380));

        // Phone interaction zone
        this.interactionZones.push(new InteractionZone(2000, groundY - 100, 60, 80, 'phone_gate'));

        this.spawn = { x: 80, y: groundY - 60 };
    }

    // ========================
    // LEVEL 2: COWICHAN RIVER CROSSING
    // Per spec: Floating logs/canoes, water hazard, Seagulls in W-pattern, Salmon Food powerup
    // ========================
    buildLevel2() {
        this.width = 4800; // Shorter, faster-paced level
        const groundY = 460;
        const waterY = 440; // Water level (dangerous!)

        // Starting ground (riverbank)
        this.platforms.push({ x: 0, y: groundY, w: 400, h: 80, type: 'ground' });

        // Ending ground (far riverbank)
        this.platforms.push({ x: 4400, y: groundY, w: 400, h: 80, type: 'ground' });

        // WATER ZONE - entire middle section
        // (Handled in Game.js via level.meta.hasWater)
        this.waterZone = { x: 400, y: waterY, w: 4000, h: 100 };

        // Floating logs and canoes (main platforms over water)
        const riverPlatforms = [
            // Logs (type: 'log') - natural wood floating
            { x: 480, y: 380, w: 120, h: 20, type: 'log' },
            { x: 680, y: 360, w: 100, h: 20, type: 'log' },
            { x: 880, y: 340, w: 140, h: 20, type: 'log' },
            { x: 1100, y: 370, w: 120, h: 20, type: 'log' },
            { x: 1320, y: 350, w: 100, h: 20, type: 'log' },

            // Canoes (type: 'canoe') - slightly wider, more stable-looking
            { x: 1520, y: 380, w: 160, h: 24, type: 'canoe' },
            { x: 1780, y: 340, w: 140, h: 24, type: 'canoe' },

            // More logs
            { x: 2020, y: 360, w: 120, h: 20, type: 'log' },
            { x: 2220, y: 380, w: 100, h: 20, type: 'log' },
            { x: 2400, y: 350, w: 140, h: 20, type: 'log' },
            { x: 2620, y: 370, w: 120, h: 20, type: 'log' },

            // Canoe rest stop
            { x: 2840, y: 360, w: 180, h: 24, type: 'canoe' },

            // Final stretch logs
            { x: 3100, y: 380, w: 100, h: 20, type: 'log' },
            { x: 3280, y: 350, w: 120, h: 20, type: 'log' },
            { x: 3480, y: 370, w: 140, h: 20, type: 'log' },
            { x: 3700, y: 360, w: 100, h: 20, type: 'log' },
            { x: 3880, y: 380, w: 120, h: 20, type: 'log' },
            { x: 4100, y: 350, w: 140, h: 20, type: 'log' },
            { x: 4280, y: 370, w: 100, h: 20, type: 'log' },
        ];
        riverPlatforms.forEach(p => {
            this.platforms.push(p);
        });

        // Coins on log paths (reward for risky navigation)
        this.addCoinLine(500, 340, 4, 50);
        this.addCoinLine(1100, 330, 5, 50);
        this.addCoinLine(1800, 300, 4, 50);
        this.addCoinLine(2420, 310, 6, 50);
        this.addCoinLine(3300, 310, 5, 50);
        this.addCoinLine(4100, 310, 4, 50);

        // ENEMIES - SEAGULLS flying in W-pattern over river
        // W-pattern seagulls are handled in Seagull.update() via sine wave flight
        this.enemies.push(new Seagull(800, 180));
        this.enemies.push(new Seagull(1400, 160));
        this.enemies.push(new Seagull(2000, 180));
        this.enemies.push(new Seagull(2600, 160));
        this.enemies.push(new Seagull(3200, 180));
        this.enemies.push(new Seagull(3800, 160));

        // Single checkpoint mid-river on large canoe
        this.checkpoints.push(new Checkpoint(2860, 360 - 48));

        // POWERUPS - "Salmon Food" per spec (water safety net)
        this.powerups.push(new Powerup(200, 420, 'salmon'));
        this.powerups.push(new Powerup(1550, 340, 'salmon'));
        this.powerups.push(new Powerup(2870, 320, 'salmon'));

        // Hidden Dexter - on a tricky log at the edge of screen
        this.hiddenDexters.push(new HiddenDexter(4100, 310));

        this.spawn = { x: 80, y: groundY - 60 };
    }

    // ========================
    // LEVEL 3: FOREST EDGE / CEDAR CLIMB
    // Per spec: Giant cedars, vertical climb, Squirrels + Bats, Maple Syrup powerup
    // ========================
    buildLevel3() {
        this.width = 5600;
        const groundY = 460;
        const groundH = 80;

        // Minimal ground - mostly vertical climbing
        const groundSegments = [
            { x: 0, w: 400 },
            { x: 2400, w: 300 },
            { x: 5200, w: 400 },
        ];
        groundSegments.forEach(s => {
            this.platforms.push({ x: s.x, y: groundY, w: s.w, h: groundH, type: 'ground' });
        });

        // GIANT CEDAR tree trunk sections (walls for climbing)
        // These are vertical wall platforms for wall-slide/climb
        this.platforms.push({ x: 450, y: 100, w: 40, h: 360, type: 'tree_trunk' });
        this.platforms.push({ x: 700, y: 60, w: 40, h: 400, type: 'tree_trunk' });
        this.platforms.push({ x: 2850, y: 80, w: 40, h: 380, type: 'tree_trunk' });
        this.platforms.push({ x: 3100, y: 40, w: 40, h: 420, type: 'tree_trunk' });

        // Cedar branch platforms (for resting)
        const cedarBranches = [
            // First tree
            { x: 490, y: 380, w: 100 }, { x: 490, y: 280, w: 100 }, { x: 490, y: 180, w: 100 },
            // Second tree  
            { x: 600, y: 340, w: 100 }, { x: 600, y: 240, w: 120 }, { x: 600, y: 140, w: 100 },
            // Bridge section
            { x: 800, y: 100 }, { x: 1000, y: 140 }, { x: 1200, y: 180 },
            { x: 1400, y: 220 }, { x: 1600, y: 180 }, { x: 1800, y: 140 },
            { x: 2000, y: 180 }, { x: 2200, y: 220 },
            // Third tree
            { x: 2890, y: 360, w: 100 }, { x: 2890, y: 260, w: 100 }, { x: 2890, y: 160, w: 100 },
            // Fourth tree
            { x: 3140, y: 320, w: 100 }, { x: 3140, y: 220, w: 120 }, { x: 3140, y: 120, w: 100 },
            { x: 3140, y: 60, w: 100 },
            // Final approach
            { x: 3400, y: 100 }, { x: 3700, y: 140 }, { x: 4000, y: 180 },
            { x: 4300, y: 220 }, { x: 4600, y: 260 }, { x: 4900, y: 320 },
        ];
        cedarBranches.forEach(p => {
            this.platforms.push({ x: p.x, y: p.y, w: p.w || 140, h: 24, type: 'tree_platform' });
        });

        // Coins on the climb
        for (let i = 0; i < 8; i++) {
            this.coins.push({ x: 520, y: 360 - i * 40, w: 24, h: 24, collected: false });
        }
        this.addCoinLine(1000, 100, 8, 50);
        this.addCoinLine(3500, 60, 10, 50);

        // ENEMIES - SQUIRRELS (vertical patrol on tree trunks) + BATS
        // Squirrels on tree trunks
        this.enemies.push(new Squirrel(460, 300, 150, 400));
        this.enemies.push(new Squirrel(460, 180, 100, 280));
        this.enemies.push(new Squirrel(710, 280, 100, 380));
        this.enemies.push(new Squirrel(710, 160, 60, 240));
        this.enemies.push(new Squirrel(2860, 240, 100, 380));
        this.enemies.push(new Squirrel(3110, 200, 60, 340));

        // Bats in aerial sections
        this.enemies.push(new Bat(1100, 100));
        this.enemies.push(new Bat(1500, 120));
        this.enemies.push(new Bat(2000, 100));
        this.enemies.push(new Bat(3600, 80));
        this.enemies.push(new Bat(4200, 140));

        // Checkpoints
        this.checkpoints.push(new Checkpoint(1200, 150));
        this.checkpoints.push(new Checkpoint(3140, 30));

        // POWERUPS - "Maple Syrup" per spec (wall-stick buff)
        this.powerups.push(new Powerup(500, 340, 'syrup'));
        this.powerups.push(new Powerup(2000, 140, 'syrup'));
        this.powerups.push(new Powerup(4500, 220, 'syrup'));

        // Hidden Dexter - high up on a secret branch
        this.hiddenDexters.push(new HiddenDexter(3140, 30));

        this.spawn = { x: 80, y: groundY - 60 };
    }

    // ========================
    // LEVEL 4: BOSS ARENA
    // ========================
    buildLevel4() {
        this.width = 960; // Single screen
        const groundY = 460;
        const groundH = 80;

        // Flat arena
        this.platforms.push({ x: 0, y: groundY, w: 960, h: groundH, type: 'ground' });

        // Some platforms for jumping
        this.platforms.push({ x: 200, y: 340, w: 160, h: 24, type: 'platform' });
        this.platforms.push({ x: 600, y: 340, w: 160, h: 24, type: 'platform' });
        this.platforms.push({ x: 400, y: 240, w: 160, h: 24, type: 'platform' });

        // No regular enemies - boss is placed by Game.js

        // Emergency coins around arena
        this.addCoinLine(100, 420, 4, 50);
        this.addCoinLine(700, 420, 4, 50);

        this.spawn = { x: 80, y: groundY - 60 };
    }

    // ========================
    // LEVEL 5: BONUS PARADISE
    // ========================
    buildLevel5() {
        this.width = 4000;
        const groundY = 460;
        const groundH = 80;

        // Continuous ground - no deadly gaps
        this.platforms.push({ x: 0, y: groundY, w: 4000, h: groundH, type: 'ground' });

        // Lots of fun platforms
        for (let i = 0; i < 20; i++) {
            this.platforms.push({
                x: 200 + i * 180,
                y: 300 + Math.sin(i * 0.5) * 80,
                w: 120,
                h: 24,
                type: 'platform'
            });
        }

        // TONS of coins
        for (let i = 0; i < 50; i++) {
            this.coins.push({
                x: 100 + i * 75,
                y: 260 + Math.sin(i * 0.3) * 60,
                w: 24, h: 24, collected: false
            });
        }
        this.addCoinLine(100, 420, 40, 60);

        // Powerups everywhere
        this.powerups.push(new Powerup(400, 260, 'speed'));
        this.powerups.push(new Powerup(1000, 300, 'invincible'));
        this.powerups.push(new Powerup(1600, 240, 'doubleJump'));
        this.powerups.push(new Powerup(2200, 280, 'magnet'));
        this.powerups.push(new Powerup(2800, 260, 'speed'));
        this.powerups.push(new Powerup(3400, 300, 'invincible'));

        // A few friendly enemies that are easy to stomp for fun
        this.enemies.push(new Snail(800, groundY - 30));
        this.enemies.push(new Snail(1600, groundY - 30));
        this.enemies.push(new Snail(2400, groundY - 30));
        this.enemies.push(new Snail(3200, groundY - 30));

        this.spawn = { x: 80, y: groundY - 60 };
    }

    // ========================
    // HELPER METHODS
    // ========================
    addCoinLine(startX, y, count, spacing) {
        for (let i = 0; i < count; i++) {
            this.coins.push({
                x: startX + i * spacing,
                y,
                w: 24,
                h: 24,
                collected: false
            });
        }
    }

    /**
     * Get the spawn point (last checkpoint or level spawn)
     */
    getSpawnPoint() {
        if (this.currentCheckpoint) {
            return { x: this.currentCheckpoint.x, y: this.currentCheckpoint.y - 60 };
        }
        return this.spawn;
    }

    /**
     * Update weather based on player position
     */
    updateWeather(playerX) {
        if (this.meta && this.meta.weatherTriggerX && playerX >= this.meta.weatherTriggerX) {
            this.weatherState = 'rain';
        }
    }
}
