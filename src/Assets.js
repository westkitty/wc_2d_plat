/**
 * Assets.js — Asset loading and management
 * Loads PNG spritesheets and provides access to game assets.
 */

// Asset registry
export const Assets = {
    loaded: false,
    images: {},
    // Sprite metadata (frame positions within spritesheets)
    sprites: {
        player: {
            idle: { x: 0, y: 0, w: 48, h: 54 },
            run1: { x: 48, y: 0, w: 48, h: 54 },
            run2: { x: 96, y: 0, w: 48, h: 54 },
            jump: { x: 144, y: 0, w: 48, h: 54 },
            fall: { x: 192, y: 0, w: 48, h: 54 },
            hurt: { x: 240, y: 0, w: 48, h: 54 },
        }
    }
};

// List of assets to load
const ASSET_LIST = [
    { key: 'player', src: 'assets/characters/westcat_spritesheet.png' },
    { key: 'forestTiles', src: 'assets/environment/forest_tileset.png' },
    { key: 'urbanTiles', src: 'assets/environment/urban_tileset.png' },
];

/**
 * Load all game assets
 * @returns {Promise} Resolves when all assets are loaded
 */
export function loadAssets() {
    return new Promise((resolve, reject) => {
        let loadedCount = 0;
        const totalAssets = ASSET_LIST.length;

        if (totalAssets === 0) {
            Assets.loaded = true;
            resolve();
            return;
        }

        ASSET_LIST.forEach(asset => {
            const img = new Image();
            img.onload = () => {
                Assets.images[asset.key] = img;
                loadedCount++;
                console.log(`Loaded: ${asset.key} (${loadedCount}/${totalAssets})`);

                if (loadedCount === totalAssets) {
                    Assets.loaded = true;
                    console.log('All assets loaded!');
                    resolve();
                }
            };
            img.onerror = () => {
                console.warn(`Failed to load: ${asset.src} - using procedural fallback`);
                loadedCount++;
                if (loadedCount === totalAssets) {
                    Assets.loaded = true;
                    resolve();
                }
            };
            img.src = asset.src;
        });
    });
}

/**
 * Draw a sprite frame from a spritesheet
 * @param {CanvasRenderingContext2D} ctx 
 * @param {string} imageKey - Key in Assets.images
 * @param {number} sx - Source X on spritesheet
 * @param {number} sy - Source Y on spritesheet
 * @param {number} sw - Source width
 * @param {number} sh - Source height
 * @param {number} dx - Destination X on canvas
 * @param {number} dy - Destination Y on canvas
 * @param {number} dw - Destination width (optional, defaults to sw)
 * @param {number} dh - Destination height (optional, defaults to sh)
 * @param {boolean} flip - Flip horizontally
 */
export function drawSprite(ctx, imageKey, sx, sy, sw, sh, dx, dy, dw = sw, dh = sh, flip = false) {
    const img = Assets.images[imageKey];
    if (!img) return false;

    ctx.save();

    if (flip) {
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        dx = 0;
        dy = 0;
    }

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
    return true;
}

/**
 * Draw the player using loaded sprites (with procedural fallback)
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} player - Player object with state, x, y, w, h, facing
 * @param {number} cameraX - Camera X offset
 */
export function drawPlayerSprite(ctx, player, cameraX) {
    const img = Assets.images.player;

    if (!img) {
        // Fallback to procedural - return false to indicate
        return false;
    }

    const sx = player.x - cameraX;
    const sy = player.y;
    const flip = player.facing === -1;

    // Determine sprite frame based on state
    let frame = Assets.sprites.player.idle;
    const t = Date.now();

    switch (player.state) {
        case 'run':
            // Alternate between run frames
            frame = (Math.floor(t / 100) % 2 === 0)
                ? Assets.sprites.player.run1
                : Assets.sprites.player.run2;
            break;
        case 'jump':
        case 'double_jump':
            frame = Assets.sprites.player.jump;
            break;
        case 'fall':
            frame = Assets.sprites.player.fall;
            break;
        case 'hurt':
        case 'stunned':
            frame = Assets.sprites.player.hurt;
            break;
        default:
            frame = Assets.sprites.player.idle;
    }

    // Draw with optional flicker for invincibility
    ctx.save();
    if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 10) % 2) {
        ctx.globalAlpha = 0.5;
    }

    drawSprite(ctx, 'player', frame.x, frame.y, frame.w, frame.h, sx, sy, player.w, player.h, flip);

    ctx.restore();
    return true;
}

/**
 * Draw a tile from the forest tileset
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} tileIndex - Index of tile in tileset (0-based, left-to-right)
 * @param {number} dx - Destination X
 * @param {number} dy - Destination Y
 * @param {number} size - Tile size (default 64)
 */
export function drawForestTile(ctx, tileIndex, dx, dy, size = 64) {
    const img = Assets.images.forestTiles;
    if (!img) return false;

    // Assume 4 tiles per row in the tileset
    const tilesPerRow = 4;
    const sx = (tileIndex % tilesPerRow) * size;
    const sy = Math.floor(tileIndex / tilesPerRow) * size;

    ctx.drawImage(img, sx, sy, size, size, dx, dy, size, size);
    return true;
}

/**
 * Draw a tile from the urban tileset
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} tileIndex - Index of tile in tileset
 * @param {number} dx - Destination X
 * @param {number} dy - Destination Y
 * @param {number} size - Tile size (default 64)
 */
export function drawUrbanTile(ctx, tileIndex, dx, dy, size = 64) {
    const img = Assets.images.urbanTiles;
    if (!img) return false;

    const tilesPerRow = 4;
    const sx = (tileIndex % tilesPerRow) * size;
    const sy = Math.floor(tileIndex / tilesPerRow) * size;

    ctx.drawImage(img, sx, sy, size, size, dx, dy, size, size);
    return true;
}
