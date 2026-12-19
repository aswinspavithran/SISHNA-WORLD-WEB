# SISHNA WORLD — ASSET BIBLE

**Version:** 1.0 · **Maintainer:** Aswin
**Rule #1:** Never reference an asset path that does not exist. Every path below is present in the repo.
**Rule #2:** One visual identity: warm gold + deep navy + teal accents, stylized-realistic game art, soft golden-hour lighting.

---

## 1. Directory layout & naming convention

```
public/assets/
├── backgrounds/          bg_<screen>.webp            (1440x720, WebP q84)
├── worlds/               world_<zone>.webp           (768x768, WebP q84) + island_map.webp
├── ui/
│   ├── buttons/          btn_<variant>.webp          (1024x1024, art-plate, CSS states)
│   ├── icons/            icon_<name>.webp            (1024x1024, centered, navy radial bg)
│   └── frames/           frame_<name>.webp, logo_sishna.webp
├── characters/           <Name>.glb                  (GLB, skinned, animations baked)
├── collectibles/         collect_<name>.webp
├── birthday/             (birthday scene extras)
├── audio/                aswin_message.mp3
└── ...
```

Naming: lowercase snake_case, prefixes `bg_` `world_` `btn_` `icon_` `frame_` `collect_` `pet_`.
Characters use PascalCase (`Sishna.glb`, `Aswin.glb`, `NPC_Male.glb`, `NPC_Gentleman.glb`).

## 2. Current manifest

| Asset | Type | Source | Used by |
| --- | --- | --- | --- |
| bg_main_menu.webp | background | procedural art (AI slot: `bg_main_menu`) | Intro, Main Menu |
| bg_loading.webp | background | procedural art | loading tips |
| bg_surprise_garden.webp | background | procedural art | Aswin's Surprise backdrop |
| bg_birthday.webp | background | procedural art | birthday overlays |
| bg_arcade.webp | background | procedural art | Arcade |
| bg_mansion.webp | background | procedural art | Mansion |
| bg_world_select.webp | background | procedural art | Zone select |
| bg_avatar_studio.webp | background | procedural art | Avatar studio + Settings |
| bg_achievements.webp | background | procedural art | Achievements |
| bg_pet_world.webp | background | procedural art | Pet world |
| world_village/forest/beach/peak/waterfall/ruins/sky/lighthouse.webp | card | procedural art | HUD zone cards |
| island_map.webp | map | provided by Aswin | World select hero (reference) |
| character_sheet.webp | reference art | provided by Aswin | Avatar Studio |
| btn_primary.webp / btn_secondary.webp | UI plates | crafted art | all `.gbtn` buttons |
| frame_panel.webp | UI frame | crafted art | dialogs/panels |
| frame_card.webp, frame_banner.webp | UI frames | procedural | cards/banners |
| logo_sishna.webp | logo | crafted typographic art | intro, menu, loading |
| icon_coin/gem/star/trophy/heart/gift/map/paw/envelope.webp | icons | procedural | HUD/stats/achievements |
| collect_cake.webp, collect_chest.webp | collectibles | procedural | surprises |
| pet_mochi.webp | pet art | procedural | Pet world |
| characters/Sishna.glb (5.5 MB) | 3D human + 6 anims | Mixamo Michelle + retargeted Mixamo clips | player, female NPCs |
| characters/Aswin.glb (7.7 MB) | 3D human + 5 anims | Avaturn scan + retargeted Xbot clips | companion |
| characters/NPC_Male.glb (2.2 MB) | 3D human + 4 anims | three.js Soldier (Mixamo) | male NPCs |
| characters/NPC_Gentleman.glb (4.8 MB) | 3D human + 4 anims | three.js readyplayer.me sample + retargeted Xbot clips | Professor Devan |
| audio/aswin_message.mp3 | voice | TTS (editable text in `src/game/data/config.ts`) | Surprise phase 7 |

## 3. Character animation sets

| Character | Animations baked | Source rig | Notes |
| --- | --- | --- | --- |
| Sishna | Idle, Walk, Run (Soldier/Mixamo), Cheer, Talk (Xbot), Samba (own) | mixamorig 65 joints | True world-space retarget — see `scripts/retarget_michelle.mjs` |
| Aswin | Idle, Walk, Run, Cheer, Talk (Xbot) | Mixamo-compatible 52 joints | Direct name match |
| NPC_Male | Idle, Run, Walk, TPose (native) | mixamorig 49 joints | Soldier |
| NPC_Gentleman | Idle, Walk, Cheer, Talk (Xbot) | Mixamo-compatible 67 joints | RPM sample avatar |

Missing aliases resolve at runtime (`Jog→Run`, `WalkBack→Walk`, `Jump/Fall→Idle`, `Wave→Cheer`, `Dance→Samba/Cheer`).

## 4. Button interaction states (requirement 3 of the art spec)

`.gbtn` uses the generated/crafted plate image as its background; states are CSS:
- hover → `brightness(1.18) saturate(1.12) translateY(-2px)`
- pressed → `brightness(0.88) translateY(2px)`
- disabled → `grayscale(0.85) brightness(0.6)`
- keyboard focus → gold outline ring
- click feedback → `audio.click()` + transform

Text, menus and buttons are separate DOM elements — no flattened screenshots.

## 5. AI generation slot specification

The art direction prompt base (append to every prompt):
`premium mobile game art, stylized realistic 3D render, rich saturated colors, cinematic lighting, polished AAA game quality, highly detailed, no text, no letters, no watermark`

| Slot | Size | Prompt (after base) | Notes |
| --- | --- | --- | --- |
| bg_main_menu | 1440x720 | Aerial view of a lush tropical paradise island at golden sunset, turquoise ocean, sandy beaches, palm trees, village with red roofs, lighthouse, waterfalls, floating sky islands | empty centre for UI |
| bg_surprise_garden | 1440x720 | Enchanted night garden, glowing purple/teal flowers, fireflies, moonlit stone path, waterfall, nebula sky | |
| bg_birthday | 1440x720 | Festive birthday room, balloons, fairy lights, cake with candles, confetti | |
| bg_loading | 1440x720 | Tropical beach sunset, palm silhouettes, footprints in sand | |
| bg_arcade | 1440x720 | Retro arcade hall, neon signs, arcade cabinets | |
| bg_mansion | 1440x720 | Luxury mansion living room, ocean view windows | |
| bg_world_select | 1440x720 | Dreamy sky, clouds, distant floating islands | soft, low contrast |
| bg_avatar_studio | 1440x720 | Boutique dressing room, golden mirror, red velvet | |
| bg_achievements | 1440x720 | Trophy hall, marble columns, spotlights | |
| bg_pet_world | 1440x720 | Pet meadow, flowers, butterflies, wooden pet house | |
| world_<zone> ×8 | 768x768 | One per zone (village / mystic forest / golden beach / crystal peak / waterfall / ruins / sky islands / lighthouse) | see `scripts/gen_assets_slow.sh` |
| btn_primary | 1024x1024 | Ornate round golden button plate on pure black | CSS masks the states |
| btn_secondary | 1024x1024 | Emerald-and-gold round plate on pure black | |
| frame_panel | 1152x864 | Golden baroque panel frame on pure black | |
| frame_card / frame_banner | 768/1152 | Thin golden frame / banner plate on pure black | |
| logo_sishna | 1152x864 | Golden royal "SISHNA WORLD" logo | current: crafted typography |
| icon_* ×9 | 1024x1024 | coin / gem / star / trophy / heart / gift / map / paw / envelope on navy radial | |
| collect_cake / collect_chest / pet_mochi | 1024x1024 | birthday cake / treasure chest / cloud-fox mascot on navy radial | |

Regeneration pipeline: run `scripts/gen_assets_slow.sh` (writes PNGs to /tmp/gen_assets), then
`python3 scripts/finalize_assets.py` converts to WebP in place, `scripts/craft_ui_fallbacks.py` +
`scripts/craft_bg_fallbacks.py` re-craft procedural art for slots that remain empty.

## 6. Licences

- three.js example models (Soldier.glb, Michelle.glb, Xbot.glb, readyplayer.me.glb): CC0/public per three.js repo.
- readyplayerme/animation-library: see repo licence (free for RPM avatars; used here only as engineering reference — final clips are Mixamo-derived from three.js assets).
- Procedural art: generated for this project, no third-party rights.
- Aswin's voice: generated TTS, original text by Aswin.
