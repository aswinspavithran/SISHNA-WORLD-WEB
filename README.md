# SISHNA WORLD

**A World of Endless Little Adventures.**

A premium 3D open-world browser game created with care by **Aswin** as a special birthday surprise for **Sishna**.

Explore Paradise Island, meet friends, play 14 arcade games, find the seven birthday stars, adopt a pet, decorate a mansion — and unlock **Aswin's Special Surprise**, a secret multi-phase adventure made just for one person.

## Play

- **Desktop:** WASD/arrows to move, Shift to sprint, Space to jump, E to interact, mouse-drag to orbit the camera, wheel to zoom.
- **Mobile/tablet:** virtual joystick + RUN/JUMP/INTERACT buttons; drag to orbit.

## The Nine Worlds + Paradise Island

Jyothi Engineering College · GEC Thrissur · Huggamug Cafe · Rapid Tech Project Centre · Family Mansion · Kerala Town · Nature Retreat · Celebration Plaza · Dream Mansion — plus the original **Paradise Island** with its eight zones and seven birthday stars. The two college worlds follow a real timetable (**Class time → Interval → Lunch break → Evening**) that moves every NPC.

## Login

- **Player login** — the password from `SISHNA_AUTH_PLAYER` opens the lobby. Wrong passwords show a clear error; the session survives page refreshes (signed token verified server-side).
- **Developer access** — a small, discreet `</>` icon in the **extreme top-right corner** of the login screen (tooltip: *Developer Access*). The developer password from `SISHNA_AUTH_DEV` unlocks the same game plus a **DEV CONSOLE**. Players never see developer tools, and the server rejects player tokens for developer endpoints.

### Passwords & secrets (server-side only)

Set these environment variables on Vercel (Project → Settings → Environment Variables) or in `.env.local` for local dev — see [`.env.example`](.env.example):

| Variable | Purpose | Development default (if unset) |
| --- | --- | --- |
| `SISHNA_AUTH_PLAYER` | Player login password | built-in access code (SHA-256 fallback hash) |
| `SISHNA_AUTH_DEV` | Developer login password | built-in access code (SHA-256 fallback hash) |
| `SISHNA_AUTH_SECRET` | HMAC key for session tokens | a local-only default |

Passwords never ship in client JavaScript: login POSTs to `/api/auth`, which compares SHA-256 hashes with `timingSafeEqual`, rate-limits attempts per IP (8/min, then a 60s lock), and returns a signed token. The built-in access codes are embedded only as SHA-256 digests, so the plaintext credentials never appear in the repository, logs, or the client bundle.

## Deploying to Vercel

1. Push this project to the GitHub repo (`aswinspavithran/SISHNA-WORLD`) — the Vercel project is already connected to it.
2. **Commit author matters:** Vercel blocks deployments on private Hobby repos when the commit author email isn't a verified email of a GitHub account with repo access (deployments show state `BLOCKED`, "commit attribution" error). Commit as `aswin2001sp@gmail.com` (or the `aswinspavithran@users.noreply.github.com` noreply address):
   ```bash
   git config user.name "Aswin S Pavithran"
   git config user.email "aswin2001sp@gmail.com"
   ```
3. Add the three environment variables above in the Vercel dashboard, then redeploy.
4. Framework is auto-detected (Next.js); no custom build command or rewrites are needed. `next.config.mjs` already sets asset caching headers.

## Development

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

All personal text (birthday message, Aswin's letter) lives in [`src/game/data/config.ts`](src/game/data/config.ts) — edit and redeploy to update.

## Characters (v2.1 — parametric realism)

All 20 named characters are built at runtime by `src/game/human.ts` from per-character specs in `src/game/data/characters.ts`:

- modeled facial geometry (jawline, chin, cheekbones, brow ridge, nose with bridge/tip/wings/nostrils, lips with cupid's bow, philtrum, ears, natural asymmetry),
- living eyes (eyeball, iris/pupil texture, corneal gloss, eyelids with auto-blink, eyelashes),
- canvas skin with pores and tone variation, seven hair styles with strand shading, outfits with fabric materials and individual fingers,
- procedural animation (Idle/Walk/Jog/Run/Jump/Fall/Dance/Talk/Cheer/Samba/Wave/Sit), facial expressions (smile, laugh, surprise, curiosity, confusion, sadness, anger) and talking mouth movement.

Every friend keeps a distinct face, hair, outfit and build — no two NPCs share a look. The old GLB files under `public/assets/characters/` are no longer referenced and can be deleted to slim the deployment.

## Tech

Next.js 14 · TypeScript · three.js (WebGL) · zustand · Web Audio API · Firebase (optional) · Vercel

---

*Created with care by Aswin. Happy Birthday, Sishna!*
