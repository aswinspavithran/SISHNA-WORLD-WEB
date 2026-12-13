# SISHNA WORLD — AI-Generated Asset Manifest

> Visual asset pipeline for custom AI-generated artwork (TASK-022).
> Every file below exists in the repo at the listed path. Prompts are stored so
> any asset can be regenerated consistently. **Never reference an asset that is
> not listed here or in the repo.**

---

## 1. Visual design system (single system for the whole game)

| Token | Value | Usage |
|---|---|---|
| Night base | `#0b0e2a` | Panel scrims, UI behind-scenes, deep backgrounds |
| Violet primary | `#8b5cf6` | Sishna's identity, primary buttons, magic effects |
| Amber gold | `#f59e0b` / `#f5c542` | Aswin's identity, CTAs, coins, rewards |
| Cyan accent | `#22d3ee` | Neon, tech, holograms |
| Cream text | `#f5f3ff` / `#efeaff` | Body text on dark surfaces |
| Illustration style | Premium stylized 3D game render, cinematic volumetric lighting, soft bloom, painterly detail | All generated art |
| Lighting | Twilight/night with warm amber practical lights + violet-cyan sky | All generated art |
| Forbidden | Text, watermarks, logos, flat screenshots of UI, photoreal humans | All generated art |

Regeneration prompt prefix (use at the start of every new asset prompt):
`Premium stylized 3D game render, cinematic volumetric lighting, soft bloom, deep indigo and violet palette with warm amber and cyan accents, painterly detail, no text, no watermark, no logos, no people`

## 2. Naming convention

```
public/assets/<domain>/<name>.webp
```

- **domain** — one of: `backgrounds`, `birthday`, `worlds`, `ui/buttons`,
  `ui/icons`, `characters`, `collectibles`, `audio`
- **name** — `bg_{screen}` for full-screen backgrounds, `thumb_{region}` for
  world cards, `btn_{variant}` for button plates, later: `icon_{thing}`,
  `art_{achievement}`, `char_{who}`
- **format** — WebP quality ~85 for photographic/scene art, transparent PNG or
  WebP for UI overlays, AVIF only if a browser target needs it
- Every new file MUST be added to the table below in the same commit.

## 3. Asset table

| # | Path (from `public/`) | Px | Size | Used by | Status |
|---|---|---|---|---|---|
| 1 | `assets/backgrounds/bg_main_menu.webp` | 1672×941 | 197 KB | Login/profile-select screen backdrop | ✅ live |
| 2 | `assets/backgrounds/bg_loading.webp` | 1881×836 | 126 KB | Loading screen backdrop | ✅ live |
| 3 | `assets/birthday/bg_birthday.webp` | 1536×1024 | 194 KB | Birthday Adventure / Special Surprise backgrounds (TASK-013/014) | ✅ generated, wiring pending |
| 4 | `assets/worlds/thumb_paradise.webp` | 1536×1024 | 308 KB | World Map card — Paradise Island | ✅ live |
| 5 | `assets/worlds/thumb_carnival.webp` | 1536×1024 | 306 KB | World Map card — Dream Carnival | ✅ live |
| 6 | `assets/worlds/thumb_neon.webp` | 1536×1024 | 286 KB | World Map card — Neon City | ✅ live |
| 7 | `assets/worlds/thumb_forest.webp` | 1536×1024 | 295 KB | World Map card — Mystery Forest | ✅ live |
| 8 | `assets/ui/buttons/btn_primary.webp` | 2172×724 | 78 KB | `GameButton` variant `primary` (Save Look, actions) | ✅ live |
| 9 | `assets/ui/buttons/btn_gold.webp` | 2172×724 | 144 KB | `GameButton` variant `gold` (UNLOCK & ENTER, CTAs) | ✅ live |

**Batch 2+ (planned, not yet generated):** remaining region thumbs
(snow/ocean/galaxy/mansion), arcade menu art, mansion menu art, avatar studio
backdrop, achievement artwork, collectible/inventory icons, decorative frames,
menu frame ornaments, reward illustrations, `bg_surprise` for Aswin's Special
Surprise, desktop/mobile background variants, `assets/audio/` hooks.

## 4. Original generation prompts

1. **bg_main_menu** — Wide cinematic landscape game menu background: a magical archipelago of floating islands above a sea of clouds at twilight — a lush tropical island with palm trees in the foreground, a glowing vintage carnival ferris wheel on a mid-distance island, a neon-lit futuristic city skyline on the right horizon, an ancient forest with glowing trees on the left island, waterfalls cascading off island edges into the clouds, lanterns and fireflies drifting, deep indigo and violet sky with warm amber glows and cyan accents, generous open sky in the upper middle for menu layout, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, painterly detail, no text, no watermark, no logos, no people
2. **bg_loading** — Wide cinematic landscape loading screen: serene aurora night over a calm ocean, ribbons of violet, cyan and magenta aurora across the sky, three small floating luminous islands silhouetted with waterfalls, scattered stars and one shooting star, soft mist above the water, deep indigo palette with warm amber island lights, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, tranquil and dreamy, no text, no watermark, no people
3. **bg_birthday** — Wide cinematic scene: enchanted garden birthday celebration at night, an elegant tiered cake with softly glowing candles on a decorated table, balloon arches in violet and gold, fairy lights strung between trees, gentle confetti and sparkles in the air, a small wrapped gift beside the cake, warm amber candlelight against a deep indigo violet night, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, heartwarming and magical, no text, no watermark, no people
4. **thumb_paradise** — Aerial three-quarter view of a tropical paradise island: turquoise lagoon, white sand beach, swaying palm trees, small wooden dock with a colorful boat, rocky cliffs with a waterfall, sunny golden hour with volumetric sun rays, lush saturated greens, premium stylized 3D game render, cinematic lighting, soft bloom, inviting and joyful, no text, no watermark, no people
5. **thumb_carnival** — A vintage amusement carnival at dusk: glowing ferris wheel, carousel with striped canopy, game stalls with striped awnings, string lights and paper lanterns, gentle confetti in the air, warm amber lighting against a violet twilight sky, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, festive and charming, no text, no watermark, no people
6. **thumb_neon** — A futuristic neon city street at night after rain: wet asphalt reflections, towering skyscrapers with lit windows, abstract holographic signs glowing violet and cyan, light trails from vehicles, steam from vents, deep indigo sky, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, cyberpunk but friendly and clean, no text, no watermark, no people
7. **thumb_forest** — An enchanted night forest: ancient stone colonnade ruins with glowing teal rune carvings, bioluminescent mushrooms, giant mossy trees, floating fireflies, low mist, shafts of moonlight through the canopy, violet and teal mysterious glow with warm amber fireflies, premium stylized 3D game render, cinematic volumetric lighting, soft bloom, mysterious and magical, no text, no watermark, no people
8. **btn_primary** — A single horizontal game UI button plate shown front-facing flat, completely filling the frame edge to edge: glossy violet to deep indigo gradient surface, ornate brushed gold border trim along all edges with subtle filigree corner accents, faint sparkle particles inside the surface, soft inner glow along the top edge, perfectly smooth empty center area reserved for text, premium stylized game UI asset, no text, no watermark, no logo
9. **btn_gold** — A single horizontal game UI button plate shown front-facing flat, completely filling the frame edge to edge: glossy warm amber gold to deep honey gradient surface, ornate dark bronze border trim along all edges with subtle filigree corner accents, faint sparkle particles inside the surface, soft inner glow along the top edge, perfectly smooth empty center area reserved for text, premium stylized game UI asset, no text, no watermark, no logo

## 5. Interactive button rules (TASK-022 acceptance)

- All command buttons go through `components/ui/GameButton.tsx`.
- Plate art is a **background-image**; the label stays live HTML — text and
  buttons are always independently interactive. Never embed a screenshot of UI.
- States required and implemented: `:hover` (lift + brightness + glow),
  `:active` (press-down + scale), `disabled` (dim + grayscale + no pointer),
  `:focus-visible` (amber ring for keyboard), `touch-manipulation` with
  min-heights 36/44/52 px for sm/md/lg (mobile tap targets).
- Rollout: ProfileSelect UNLOCK (gold), Avatar Studio SAVE LOOK (primary),
  Switch profile (ghost). Next: Settings actions, World Map travel, arcade and
  birthday CTAs as those stages land.

## 6. Folder structure (canonical)

```
public/assets/
├── backgrounds/    full-screen scene art (menu, loading, cinematic)
├── birthday/       Birthday Adventure + Special Surprise art
├── worlds/         region thumbnails + world preview art
├── ui/buttons/     GameButton plates
├── ui/icons/       inventory/ability icons (transparent)
├── characters/     character portraits/turnarounds (2D reference art only —
│                   actual characters are 3D, see TASK-023)
├── collectibles/   chest/collectible/reward illustrations
└── audio/          future audio hooks
```
