# TASK-002 — Two-profile auth
- Status: DONE | Branch: develop | Commit: 2a28c53
- Files: lib/auth/{profiles,session,rate-limit}.ts, app/api/auth/{login,session,logout}/route.ts, app/api/dev/verify/route.ts, components/profile/ProfileSelect.tsx
- Verified: build passes; PIN verified server-side (SHA-256 + timing-safe), HMAC-signed httpOnly cookie,
  5 fails → 60s lockout, /api/dev/verify returns 403 for non-developer
- Bugs: none known. Note: PROFILE_PINS/SESSION_SECRET must be set in Vercel (dev fallback exists for local only)
- Next: none
