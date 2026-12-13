# WORLD_BIBLE — SISHNA WORLD

## A. Main world — 8 regions (each distinct atmosphere/lighting/audio/activity)
Loaded independently (scene streaming; never all at once):
Paradise Island, Dream Carnival, Neon City, Mystery Forest, Snow Adventure,
Ocean World, Galaxy Zone, Sishna's Dream Mansion.
Systems: world map, region unlock, fast travel, collectibles, secrets,
day/night cycle, weather, ambient sound, exploration rewards.

## B. Memory World (Aswin's Special Surprise) — story order
### 1. Jyothi Engineering College, Cheruthuruthy (FIRST destination)
Main building: ground floor + 4 upper floors, two sections, bridges on floors 1–3, NO bridge on floor 4.
- **GF:** Library, Data Center, corridors, stairs (left/middle/right), elevators.
- **F1:** Left: Auditorium (extreme left), EEE (right of it); bridge; Right: CSE Part 1.
- **F2:** Left: Balcony overlooking Mechanical (extreme left); bridge; Right: CSE Part 2 (Sishna's dept).
- **F3:** Left: Balcony overlooking auditorium, Mechatronics; bridge; Right: ECC.
- **F4:** Left: AI Dept; Right: Civil Dept. NO BRIDGE.
Campus: Playground (right side) + Mechanical Workshop (near it); Ladies Hostel (left);
Boys Hostel (right, top of playground); Amphitheatre (top of complex); Canteen (below building).
Time scenarios: INTERVAL / CLASS / LUNCH / EVENING (class time = separate classes:
Aswin→Mechanical, Sishna→CSE Part 2; evening = talk by college bus; Aswin does not ride the bus).
2. GEC Thrissur (7 departments, playground, SFI stone sofa, roads, ROS Lab in main block).
3. Huggamug Cafe (lemon tea, snacks, seating together).
4. Rapid Tech Robotics & Embedded Systems Project Centre.
5. Secret memory locations. 6. Special birthday destination.
Main-story tasks only unlock the next location; everything else optional.

## C. Secret Garden & birthday spaces (Special Surprise phases)
Mysterious invitation (hidden glowing envelope) → Secret Garden (butterflies, 3 stars,
3 puzzles, chest, golden key) → Special Birthday Room (cake, candles, balloons, fairy lights)
→ Wish sequence (honour-based, no camera) → Candle blowing (mic WebAudio OR touch hold;
never compulsory) → Cake cutting (drag knife, slices) → Aswin's chest message (typewriter,
editable in config) → 8 bonus secrets.
Normal Birthday Adventure (separate): invitation → 7 stars → Secret Birthday Treasure Room.

## D. Interaction rules
Proximity prompts (E / tap). Family NEVER outside mansion. Sahishna outside ONLY by choice.
Aswin NEVER outside special world unless exit-choice YES. Collision required for solids.


## PARADISE ISLAND — canonical map (session 5, mandatory reference)

Reference: `DEVELOPMENT/references/Sishna World_ Paradise Island Map.png`.
Compass: N = top. Island is ringed by ocean; continuous navigable paths link every location.

| Location | Map position | Signature elements |
|---|---|---|
| Island Village | SW | terracotta-roof tropical houses, market stalls, walking paths, NPC villagers |
| Mystic Forest | W | giant glowing magenta tree, stone arch portal, glowing flowers/mushrooms, puzzle spots |
| Waterfall Valley | NW | mountain waterfalls into pools, rocky cliffs, cave behind the falls |
| Crystal Peak | N center | snowy peak, blue crystal formations, halo glow, climbing routes, mountain caves |
| Paradise Lake | Center | lake with gazebo pavilion island, wooden bridges, boats, reflections |
| Ancient Ruins | Center-S | stone stairs, broken pillars, overgrown temple gate, secret chamber |
| Golden Beach | E | sandy beach, pier, boats, umbrellas, beach restaurant |
| Sky Islands | NE (floating) | floating islands, pink trees, pagoda, suspended bridges, jump platforms |
| Lighthouse Point | SE | red-white striped lighthouse on a rocky islet, pier, coastal cliffs |

Visual direction: saturated tropical palette (turquoise sea `#35c5d8`, sand `#e8d49b`, lush greens), red-terracotta roofs; magical accents — magenta glow west (Mystic Forest), crystal blue north (Crystal Peak), pink northeast (Sky Islands).
Every location must be real explorable 3D geometry (terrain, buildings, vegetation, water, paths, collision, interactions) — **never a flat image background**.
