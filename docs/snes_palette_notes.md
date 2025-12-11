# SNES Palette Notes — WestCat Goes East

**Generated:** December 10, 2025

---

## Recommended Lospec Palettes

### 1. Super16 Palette
| Property | Value |
|----------|-------|
| **Colors** | 16 |
| **Source** | Lospec |
| **Style** | Adheres to SNES 16-color limit and 15-bit RGB |
| **Best For** | Authentic SNES sprite work |

**Notes:** This palette respects the actual SNES hardware limitation of 16 colors per sprite palette with 15-bit color depth. Ideal for characters and enemies.

---

### 2. SNESS Palette
| Property | Value |
|----------|-------|
| **Colors** | 16 |
| **Source** | Lospec |
| **Style** | Inspired by Super Mario World and Earthbound |
| **Best For** | Colorful, whimsical platformer aesthetic |

**Notes:** This palette captures the warm, inviting feel of classic Nintendo platformers. Matches WestCat's cozy, lighthearted tone.

---

### 3. General SNES 32-Color Palettes
For environments that need more color variety:
- Use dedicated environment palettes (16 colors for ground/platforms, 16 for backgrounds)
- SNES allowed 256 on-screen colors split across 16-color sub-palettes

---

## SNES Technical Color Constraints

| Constraint | Value |
|------------|-------|
| **Color Depth** | 15-bit (32,768 possible colors) |
| **On-Screen Limit** | 256 colors total |
| **Sprite Palettes** | 8 palettes × 16 colors each |
| **RGB Increment** | Steps of 8 (0, 8, 16... 248) |
| **Transparency** | First color in each palette = transparent |

---

## Palette Recommendations by Level

| Level | Palette Direction | Notes |
|-------|-------------------|-------|
| **Level 1: Downtown** | Warm earth tones + urban grays | Brick reds, sidewalk grays, green totem accents |
| **Level 2: Forest** | Natural greens + browns | Forest floor browns, leaf greens, sky blue |
| **Level 3: Deep Woods** | Darker greens + purples | Evening feel, deeper shadows, mystical tones |
| **Boss Arena** | Dramatic oranges + blacks | Sunset/twilight feel, owl gold accents |

---

## Keeping Custom Art Consistent

1. **Choose 1-2 base palettes** from Lospec snapped to SNES 15-bit values
2. **Limit highlights/shadows** to 2-3 values per base color
3. **Use consistent light direction** (top-left source)
4. **Avoid anti-aliasing** — hard pixel edges only
5. **Match saturation levels** across all assets
6. **Test at 1:1 and 2:1 zoom** to check readability

---

## Color Ramps (Example Structure)

For each major color in your palette, use a 4-5 step ramp:

```
Darkest → Shadow → Base → Highlight → Brightest

Example (Forest Green):
#1a3a1a → #2e5a2e → #4a8a4a → #6bab6b → #8fcc8f
```

---

*Palette guidance for maintaining SNES visual consistency across all assets.*
