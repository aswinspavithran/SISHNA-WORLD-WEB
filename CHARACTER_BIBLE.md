# CHARACTER_BIBLE — SISHNA WORLD

All characters are ORIGINAL FICTIONAL 3D designs. No real photos, no invented real
appearances/voices/private memories. Dialogue is original fiction.

## Playable
- **SISHNA** — the only playable character. Avatar customizable (hair, outfit, accessories, shoes, colors).

## Main-world companions / NPCs
- **ASWIN** — NPC companion. Mandatory inside Aswin's Special Surprise / Our Memory World only.
  Personality: friendly, caring, playful, humorous. Drives his own scooter (Sishna rides as passenger).
  Never dismissible inside the special world. Exit-based choice controls whether he comes outside.
- **MOHANAN (Father)** — mansion ONLY. Warm, welcoming.
- **SWAPNA (Mother)** — mansion ONLY. Caring, affectionate.
- **SAHISHNA (Little sister)** — mansion only by default; leaves ONLY when Sishna explicitly chooses
  "TAKE SAHISHNA WITH ME" at the mansion exit. Optional companion; preference saved.

## Memory World characters
- **SNEHA** — Sishna's CSE Part 2 friend. Occasional companion, not a permanent follower.
- **INDRAJITH** — Mechanical student. Harmless, funny, shy subplot with Sneha. Never threatening.
- **ANUSREE** — Civil Dept student. Casual NPC. NO romantic storyline, not central.
- **NIRANJAN / ANTONY** — occasional visitors. NEVER appear together in one visit event.
- **ECE friends:** Anusree, Mubi, Aravind, Farah, Amal, Firoz, Kiran, Soorya, Aysel, Mariya,
  Joe, Gouri, Anagha, Aiswarya, Abhay (+ Sneha).
- **Faculty:** Jayan Sir, Riyas Sir, Neethu Miss, Latha Miss, Deepak Sir, Sooryan Sir,
  Premanand Sir, Athira Miss (ECE). **LALU SIR** — Mechanical faculty, based in ROS Lab (main block),
  regularly teaches ECE classes on a timetable routine.

## Clothing (Kerala engineering college setting)
Female faculty: Kerala/cotton/formal sarees, occasional modest salwar suits; varied colors,
realistic drape/pleats/pallu. Male faculty: formal shirts + trousers, optional ID cards.
Students: varied casual Indian college wear. Never identical outfits.

## Technical
- Distinct models/outfits/proportions/animations per character; consistent identity across scenes.
- Structured local dialogue trees with contextual variation. No external AI.
- NPCs follow schedules; never all standing in one place.


## Character realism standard (session 4, TASK-023)

Characters are built as detailed procedural humans in components/game/player/Avatar3D.tsx — shaped head with facial features (eyes with irises + blinking lids, brows, nose, lips, ears), layered hair, articulated hands with individual fingers, clothing (tee with collar, sleeves, jeans, sneakers), on a hierarchical joint rig driven by a damped pose system (idle breathing, walk, run, turn lean, jump tuck, wave/talk/celebrate gestures, look-around, pupil tracking). Primitive capsule/sphere-only bodies are prohibited for any human character. Companion/NPC instances reuse the same rig via `avatarOverride` + `gesture` props (TASK-010 companion, TASK-008 college NPCs). External rigged GLB/GLTF models may be adopted later for extra fidelity; flat 2D images are never acceptable as in-world characters. Sishna and Aswin keep one consistent fictional design everywhere (outfitColor/hairColor/accessory from the avatar save).