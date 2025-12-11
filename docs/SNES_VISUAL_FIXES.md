# SNES Visual Correction — Implementation Plan

**Date:** December 10, 2025  
**Project:** WestCat Goes East  
**Goal:** Transform current "smooth vector mobile game" look into authentic SNES-style pixel platformer

---

## SECTION 1: DIAGNOSED ISSUES

### 1.1 Resolution / Scaling Mismatch ❌
**File:** `index.html` line 13
```html
<canvas id="gameCanvas" width="960" height="540">
```
**Problem:** Canvas uses native 960×540. SNES games use ~256×224 base resolution. We need:
- Virtual resolution: **320×180** (16:9 ratio)
- CSS display: 960×540 (3× integer scale)
- All world coordinates in 320×180 space

### 1.2 Missing Smoothing Disable ❌
**File:** `src/Game.js` line 43
```javascript
const ctx = canvas.getContext('2d');
// MISSING: ctx.imageSmoothingEnabled = false;
```
**Problem:** Sprite/tile drawing will be blurry without this.

### 1.3 Vector Shapes & Gradients ❌
**File:** `src/Game.js` lines 366-431
```javascript
// drawBackground() uses:
// - createLinearGradient for sky
// - ctx.arc for clouds
// - quadraticCurveTo for hills
// ALL NOT SNES-LIKE!
```

**File:** `src/Game.js` lines 433-520
```javascript
// drawPlatforms() uses:
// - createLinearGradient for dirt
// - createLinearGradient for grass
// - ctx.roundRect for platforms
// ALL NOT SNES-LIKE!
```

### 1.4 Tiles/Sprites Not Used ❌
**Assets exist but unused:**
- `assets/characters/westcat_spritesheet.png` — partially used
- `assets/environment/forest_tileset.png` — NOT used for platforms
- `assets/environment/urban_tileset.png` — NOT used for platforms

**Drawing still uses:**
- Procedural `fillRect` with gradients
- `ctx.arc` for coins
- `ctx.ellipse` for enemies

### 1.5 No Fixed Tile Grid ❌
**File:** `src/Level.js`
- Platforms use arbitrary pixel dimensions (700px, 160px, etc.)
- No consistent `TILE_SIZE` constant
- SNES platformers use 16×16 or 32×32 grid

### 1.6 HUD Not Pixel Art ❌
**File:** `src/Game.js` (HUD section)
- Hearts drawn as smooth circles
- Coins as smooth shapes
- Default font, not pixel/bitmap font

---

## SECTION 2: IMPLEMENTATION PLAN

### Step 1: Virtual Resolution & Scaling
**Files to modify:** `index.html`, `style.css`, `src/Game.js`

1. Change canvas attributes to 320×180
2. Keep CSS display at 960×540 (3× scale)
3. Add `ctx.scale(3, 3)` after getting context
4. Add `ctx.imageSmoothingEnabled = false`
5. Update GAME.width/height to 320/180
6. Adjust camera bounds for new resolution

### Step 2: Replace Procedural Backgrounds
**Files to modify:** `src/Game.js`

1. Replace gradient sky with flat pixel color OR tiled pixel art
2. Remove all `arc()` and `quadraticCurveTo()` calls
3. Draw backgrounds as solid color blocks or tiled sprites
4. Implement simple parallax with integer offsets

### Step 3: Tile-Based Platform Drawing  
**Files to modify:** `src/Game.js`, `src/Level.js`, `src/Assets.js`

1. Define `TILE_SIZE = 16` constant
2. Create tile index mapping in Assets.js for each tileset
3. Replace `fillRect` platform drawing with `drawImage` tile slicing
4. Snap all platform positions to tile grid

### Step 4: Player & Enemy Sprites
**Files to modify:** `src/Player.js`, `src/Enemies.js`, `src/Assets.js`

1. Ensure player uses spritesheet frames exclusively (no procedural fallback)
2. Define sprite frames for all animation states
3. Scale sprites appropriately for 320×180 base resolution
4. Replace enemy procedural drawing with sprite tiles

### Step 5: Pixel Art HUD
**Files to modify:** `src/Game.js`

1. Replace smooth heart shapes with 8×8 pixel hearts
2. Replace coin counters with pixel digits
3. Use integer positions for all HUD elements
4. Consider bitmap font for text

---

## SECTION 3: PRIORITY ORDER

| Priority | Task | Impact |
|----------|------|--------|
| 1 | Virtual resolution + scaling | Foundation for all SNES look |
| 2 | imageSmoothingEnabled = false | Crisp pixels |
| 3 | Replace gradient backgrounds | Remove vector look |
| 4 | Tile-based platforms | Authentic SNES terrain |
| 5 | Player sprite-only rendering | Character appearance |
| 6 | Pixel HUD | UI consistency |
| 7 | Enemy sprites | Complete visual overhaul |

---

## Files Modified Checklist

- [ ] `index.html` — Canvas 320×180
- [ ] `style.css` — Verify pixelated rendering
- [ ] `src/Game.js` — Scaling, smoothing, all drawing
- [ ] `src/Level.js` — Tile grid constants
- [ ] `src/Assets.js` — Tile metadata
- [ ] `src/Player.js` — Sprite-only drawing

*Ready for execution phase.*
