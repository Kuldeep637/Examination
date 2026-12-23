# EduRank Studio — cloud accounts & progress sync (design, not built yet)

**Goal:** sign in once, keep progress on every device. **Rule:** the app stays offline-first; the cloud is an optional extra layer.

## Why not "write to GitHub"
A browser can only commit to a repo with a token, and the HTML is public: anyone could copy that token, delete papers, rewrite
user data, or push malicious code into the repo that serves the app. A user file in a public repo also exposes everyone's
details, and every progress save would be a commit (conflicts, rate limits). **GitHub stays read-only: it only serves the app and `paper/`.**

## Recommended stack: Firebase Auth + Firestore
- **Sign-in:** Google sign-in (no passwords stored by you). Optional email link later.
- **Why Firebase:** works from a static GitHub Pages site; free Spark plan (about 20,000 writes + 50,000 reads per day at the time of writing —
  re-check current limits; if a monthly quota is exceeded that product pauses until next month).
- **Alternative:** Supabase (Postgres, 50k monthly users free) but free projects pause after a week of low activity.
- The Firebase web config is *not* a secret; security comes from **Firestore rules**, not from hiding keys.

## Data model
```
users/{uid}                    profile: name, emoji, createdAt, schema, updatedAt
users/{uid}/state/main         APP.user (xp, stats, srs, mistakes, elo, achievements, goal, exam date)   < 1 MiB
users/{uid}/attempts/{id}      SUMMARY only: paperId, srcPath, title, date, score, acc, time, answers[], qTimes[], uids[]
```
Do **not** upload `questionSnapshot` (full question text): it is large (Firestore limit 1 MiB per document) and can be rebuilt
from the paper via `srcPath`. If the paper is missing on another device, show the summary only.

Rules (owner only):
```
match /users/{uid}/{document=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }
```

## Sync algorithm (offline-first)
1. Everything is written locally first (as today). A small outbox records what changed.
2. When online + signed in: push the outbox, then pull anything newer.
3. **Attempts:** append-only, merged by `id` (no conflicts).
4. **State:** field-wise merge — counters/XP take the larger value, `srs` per question by `lastReviewed`, mistakes as a set with
   deletion marks, goal/exam date last-write-wins by `updatedAt`.
5. First sign-in on a device with existing local progress: ask **"Upload this progress / use cloud progress / merge"**.
6. Profiles: one cloud account links to one on-device profile; other profiles stay local.

## Privacy and safety
- Collect the minimum: name/email from Google, progress. No phone numbers, no addresses.
- If students under 18 will use it, check the school's policy and India's data-protection rules for children's data (consent) first.
- Add a visible "Delete my cloud data" button (deletes `users/{uid}` recursively).

## Test offline before going live
Use the **Firebase Emulator Suite** (Auth + Firestore emulators run on your PC, no internet, no cost) and point the app at
`localhost` during testing.

## Build phases
| Phase | What | Needs |
|---|---|---|
| 0 | On-device profiles + backup file (**done**) | — |
| 1 | Sign in + upload/download one state snapshot | Firebase project, Google sign-in enabled, site domain authorised |
| 2 | Attempt sync + merge rules | — |
| 3 | Optional teacher view (class code, read-only role) | custom claims / Cloud Function |
