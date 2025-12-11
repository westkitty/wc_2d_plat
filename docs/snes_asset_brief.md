# SNES Asset Brief — WestCat Goes East

**Generated:** December 10, 2025  
**Project:** WestCat Goes East  
**Engine:** Vanilla HTML5 Canvas + JavaScript (no external frameworks)

---

## Engine & Framework

| Property | Value |
|----------|-------|
| **Engine** | HTML5 Canvas 2D Context |
| **Language** | Vanilla JavaScript (ES6 modules) |
| **Canvas Resolution** | 960×540 (16:9 aspect ratio) |
| **Rendering** | `requestAnimationFrame` driven, delta-time based |
| **Sprite Handling** | Manual `ctx.drawImage()` with horizontal flip via `ctx.scale(-1, 1)` |
| **Asset Format** | PNG spritesheets (horizontal frame strips preferred) |

---

## Camera & Perspective

| Property | Value |
|----------|-------|
| **View Type** | **Side-scrolling 2D platformer** |
| **Camera** | Horizontal scrolling, follows player with margins |
| **Parallax** | Multiple background layers at different scroll speeds |

---

## Tile Size & Grid Assumptions

Based on hitbox definitions in the handoff document:

| Entity | Hitbox Size | Notes |
|--------|-------------|-------|
| **Player (WestCat)** | 48×54 px | Catlike proportions, slightly taller than wide |
| **Standard Enemies** | 48×48 px | Raccoon, Squirrel, Seagull |
| **Boss (Owl)** | 128×128 px | Large sprite, head vulnerability top 50px |
| **UI Elements** | Variable | Hearts, coin counter, etc. |
| **Tiles/Platforms** | ~64×64 px estimated | Ground segments, floating platforms |

**Inferred tile grid:** 48px base unit for characters, 64px for environment tiles.

---

## Primary Themes, Settings & Mood

### Level Themes

| Level | Theme | Visual Direction |
|-------|-------|------------------|
| **Level 1: Downtown** | Urban/small-town | Sidewalks, power lines, brick buildings, Duncan BC landmarks (totem poles, hockey stick) |
| **Level 2: Forest** | Nature/wilderness | Tree trunks, branches, leaves, forest floor, mushrooms |
| **Level 3: Deep Woods** | Vertical forest | Tall trees, dark canopy, atmospheric, more vertical layout |
| **Boss Arena** | Owl's domain | Single-screen arena, platforms, dramatic lighting |

### Enemies

| Enemy | Style Notes |
|-------|-------------|
| **Raccoon** | Cute but mischievous, classic SNES animal enemy |
| **Squirrel** | Tree-dwelling, fast, acorn-related attacks |
| **Seagull** | Flying enemy, swooping attacks |
| **Great Horned Owl (Boss)** | Majestic but threatening, 2-phase fight, feather projectiles |

### Mood

- **Whimsical and lighthearted** — this is a fun platformer, not dark/grim
- **Cozy small-town BC vibes** — forests, nature, local landmarks
- **Classic SNES nostalgia** — reminiscent of games like Super Mario World, DKC, ActRaiser

---

## Technical Constraints

1. **Horizontal Spritesheets**: Frames arranged left-to-right in a single row
2. **Right-Facing Default**: All character sprites face RIGHT; engine flips horizontally when needed
3. **Alpha Transparency**: PNG with transparent backgrounds (no color-keying)
4. **Limited Palette**: 16-32 colors per sprite/tileset for authentic SNES look
5. **No Anti-Aliasing**: Hard pixel edges only, crisp 1:1 pixels
6. **Atlas-Friendly**: Assets should be organized for easy texture atlas creation

---

## Intended SNES-Like Aesthetic

**WestCat Goes East** aims to evoke the visual charm of mid-era SNES platformers (1992-1995), specifically channeling the colorful, character-driven aesthetic of games like **Super Mario World**, **Donkey Kong Country** (without the pre-rendered 3D look), and **Kirby Super Star**.

The art style should feature:
- **Bold outlines** (1-2px black or dark outlines around sprites)
- **Vibrant but limited palettes** (16-32 colors per sprite group)
- **Clear silhouettes** with readable animations even at small sizes
- **Chunky pixels** that look intentional, not low-resolution
- **Expressive character animations** (idle breathing, run cycles with personality)
- **Layered parallax backgrounds** with 3-4 depth layers
- **Consistent lighting direction** (typically top-left light source)

The player character (a calico cat named WestCat) should be immediately recognizable and appealing, with animations that convey personality: curious idle poses, energetic running, and expressive reactions to damage/victory.

---

## Search Plan for Asset Research

Based on this brief, I will search for:

### Primary Search Terms
- `SNES platformer tileset`
- `16-bit side-scrolling sprites`
- `pixel art forest tileset 16-bit`
- `SNES town tileset`
- `pixel art cat character sprite`
- `retro platformer enemy sprites`
- `SNES UI elements pixel art`

### Secondary/Specific Terms
- `pixel art raccoon sprite`
- `pixel art owl boss sprite`
- `forest background parallax SNES`
- `small town pixel art tileset`
- `platformer grass tiles 16-bit`

### Palette Focus
- SNES-compatible 32-color palettes
- Warm forest greens and browns
- Urban grays with colorful accents
- Sunset/twilight colors for boss arena

---

*This brief will guide the asset research phase.*
