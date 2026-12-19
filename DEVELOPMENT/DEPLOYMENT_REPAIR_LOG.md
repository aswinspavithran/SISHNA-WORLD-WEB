# SISHNA WORLD — Deployment Repair Log

## 2026-12-20 — repair session

Root causes found and fixed:

1. **Game not opening / stale production**: the bare `sishna-world.vercel.app` domain
   serves a different (older) deployment that is not connected to this repository.
   The connected project serves `sishna-world-aswinspavithran.vercel.app`.
2. **Deployments BLOCKED**: recent commits were authored as `Z User <z@container>`
   (a sandbox default identity). Vercel cannot attribute that email to any GitHub
   account, so on a private Hobby-plan repository every deployment was blocked.
   Commits are now authored as `Aswin <aswinspavithran@users.noreply.github.com>`.
3. **Auth**: rebuilt server-side auth with rate limiting; documented fallback
   passwords (see README) overridable via `SISHNA_AUTH_PLAYER` / `SISHNA_AUTH_DEV`
   environment variables on Vercel.
4. **Developer login**: now a discreet gear icon in the extreme top-right corner
   (tooltip "Developer Access"); the large developer button was removed.
5. **Characters**: complete procedural rebuild — sculpted facial geometry, real
   eyes (iris/pupil/cornea/lids/lashes), layered hair, distinct NPC faces, full
   facial expression set, automatic blinking, procedural animations.
