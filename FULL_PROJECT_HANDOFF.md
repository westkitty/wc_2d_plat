# 🚀 WESTCAT GOES EAST — TOTAL PROJECT HANDOFF

**Current Date:** December 9, 2025
**Project Status:** Functionally Complete / Alpha
**Engine:** Vanilla HTML5 Canvas + JavaScript (No external frameworks)
**Workspace Path:** `~/DAO_Linux_Workspace/westcat-antigravity`

---

## 1. EXECUTIVE SUMMARY

**"WestCat Goes East"** (aka WestCat AntiGravity) is a 16-bit SNES-style action platformer featuring a calico cat protagonist. The game is set in a whimsical version of Duncan, BC, featuring landmarks like the "World's Largest Hockey Stick" and totem poles.

**Core Gameplay:**
- **Physics:** Tight, custom 2D physics with acceleration, friction, wall-jumping, and wall-sliding.
- **Combat:** Mario-style stomp mechanics and projectile dodging.
- **Progression:** 3 distinct levels + 1 Final Boss Arena.
- **Input:** Keyboard + Touch controls (Mobile web ready).

**Current Mission:**
The code is solid. The logic is done. The game is playable start-to-finish.
**THE PROBLEM:** All graphics are currently "Procedural Placeholders" (colored rectangles/circles drawn via JS).
**THE GOAL:** Replace procedural art with high-quality 16-bit pixel art assets (spritesheets).

---

## 2. FILE SYSTEM & ARCHITECTURE

### Root Directory
- `index.html`: Entry point. Sets up the `<canvas>` and loads modules.
- `style.css`: Basic centering and "press start" overlay styling.
- `server.py`: Simple Python HTTP server for local testing (`python3 server.py`).
- `README.md`: Functional documentation.
- `GPT_ASSET_CORRECTION_HANDOFF.md`: **CRITICAL** guide for fixing the failed asset generation.
- `ASSET_GENERATION_HANDOFF.md`: The original spec sheet for assets.

### Source Code (`src/`)
| File | Responsibility |
|---|---|
| **`Game.js`** | The "Brain". Main loop (`update`/`draw`), state management (title, play, victory), camera logic, level transition logic. |
| **`Player.js`** | The "Body". Physics integration, state machine (Idle, Run, Jump, Fall, WallSlide, Dead), input handling. |
| **`Level.js`** | The "World". Contains `loadLevel1()`, `loadLevel2()`, `loadLevel3()`, `loadLevel4()`. Defines tile maps, enemy placement, and platforms. |
| **`Boss.js`** | The "Villain". Logic for the *Great Horned Sentinel*. 2-Phase AI, health system, feather projectiles. |
| **`Assets.js`** | The "Depot". Central registry `Loaded.assets`. Currently calls `AssetGenerator` functions. **Needs to be updated to load PNGs.** |
| **`AssetGenerator.js`** | The "Artist" (Legacy). Draws procedural placeholder graphics on off-screen canvases. **To be deprecated.** |
| **`Input.js`** | Input abstraction layer. Handles keyboard and touch events, action buffering. |
| **`Audio.js`** | Web Audio API synthesizer. Procedurally generates SFX (Jump, Coin, Hit, Victory). |
| **`Prop.js`** | Base class for non-enemy entities. |
| **`Raccoon.js`, `Squirrel.js`, `Seagull.js`** | Enemy AI classes. |

### Asset Directory (`assets/`)
- Stores generated PNG files.
- **Current Status:** Contains a subfolder `gpt assets` with failed/incorrect generations (high-res renders instead of pixel art).

---

## 3. CURRENT IMPLEMENTATION STATUS

### Level Breakdown
- **Level 1 (Downtown):** Urban theme. Sidewalks, wires, raccoon enemies.
- **Level 2 (Forest):** Nature theme. Tree trunks, branches, squirrel enemies.
- **Level 3 (Deep Woods):** Verticality focus. High trees, seagull enemies.
- **Level 4 (Boss Arena):** Single screen (1200x800). Platforms. Boss fight.

### Boss Mechanics
- **Name:** Great Horned Sentinel.
- **Phase 1 (>3 HP):** Hovers, swoops, shoots feathers.
- **Phase 2 (<3 HP):** "Enraged". Turns red, faster attacks, screen darkens.
- **Victory:** Boss explodes -> Victory Fanfare -> Game Over (Win) screen.

---

## 4. IMMEDIATE ACTION ITEMS (YOUR MISSION)

We are in the **"Asset Injection Phase"**.

### Task A: Asset Correction & Generation
The previous AI agent generated assets that were:
1.  Too high resolution (1MB+ files).
2.  Single images instead of spritesheets.
3.  Not strictly 16-bit pixel art.

**You must:**
1.  Read `GPT_ASSET_CORRECTION_HANDOFF.md` carefully.
2.  Execute the asset generation prompts defined there to get **true spritesheets**.
3.  Ensure filenames match the convention (e.g., `westcat_run.png`).

### Task B: Pipeline Integration
Once valid PNGs exist in `assets/`:
1.  Open `src/Assets.js`.
2.  Rewire the `Loaded` object to load these images via `new Image()` instead of calling `AssetGenerator`.
3.  Ensure `AssetGenerator.js` is kept as a fallback or removed only when all assets are confirmed working.

### Task C: Visual Polish
- Verify sprite alignment (hitboxes are 48x48, make sure sprites center correctly).
- Add the "Juice" effects defined in the handoff:
    - Dust particles on wall slide.
    - Starburst on enemy defeat.
    - Glow aura on power-ups.

---

## 5. TECHNICAL CONSTRAINTS & NOTES

- **Canvas Size:** 960x540 (logical resolution). Scaled via CSS.
- **Loop:** `requestAnimationFrame` driven.
- **Dt (Delta Time):** Use `dt` for all movement to ensure framerate independence.
- **Sprite Directions:** The engine flips sprites horizontally via `ctx.scale(-1, 1)` when `facingLeft` is true. Spritesheets should face **RIGHT** by default.
- **Hitboxes:**
    - Player: 48x54
    - Enemies: 48x48
    - Boss: 128x128 (Head vulnerability is top 50px).

---

## 6. FINAL MESSAGE

The game is fun. The physics feel good. It just looks like colored boxes.
**Make it look like a lost SNES classic.**

*End of Handoff.*
