# Crimson

A private, end-to-end encrypted period and cycle tracker for two people:
she tracks, he gets discreet signals. Next.js PWA + Supabase.

- Pill mode at the centre: pack schedules (21+7, 21+7 placebo, 24+4, 28 continuous, progestin-only), one-tap daily check-in, streak, reminders with a follow-up and an optional heads-up to him, append-only pill log (every tap and edit kept, offline-safe), month-by-month pill history with a missed/late filter, back-filling earlier packs, a 1/3/6-month doctor report (print to PDF) and CSV, her own leaflet text for missed pills (no medical advice of our own)
- Cycle prediction on the phone (irregular-cycle aware, learns PMS lead time)
- Daily log: flow, cramps, body, mood, energy, sleep, cervical mucus, notes
- Three themes (Moonlight, Sage, Candy) behind a Theme button
- English UI, Libyan Arabic toggle (RTL)
- Partner mode: one-tap buttons, hug SOS (long press), mood translator, love notes
- Silhouette meter: kisses and notes reveal a photo; when full, she picks a reward category, gets a random item with 3 re-rolls, and can cash it in
- Foküs: a one-armed plush fox (own 3D model, drawn live, no downloaded assets) with his own home and day, about 1,760 lines, 21 tales with choices, sealed dinner invitations, visits on other screens, pill reminders that always say "pill", and a scripted chat that hands anything serious to people. An outside AI is optional and off
- Weather (Open-Meteo) with outfit advice and a "hormone forecast"
- Discreet pushes (Web Push / VAPID), reminders, ICS calendar feed (opt-in)
- Face ID / fingerprint (WebAuthn) or PIN lock, discreet Home Screen name/icon
- Weekly encrypted backup and a four times a day health check, both run from a separate private repository

## Privacy model
Everything she logs is encrypted on the phone with AES-256-GCM. The key comes
from a shared passphrase (PBKDF2-SHA256, 600k iterations) and never leaves
the two phones. Supabase stores opaque ids and ciphertext only. Push messages
carry no health data. What has just happened (a kiss, a turn in the card game)
travels as an opaque code that only the two phones can read. The only plaintext dates on the server are the ones she
chooses to share for the calendar feed and reminders.

## Develop
```
npm install
cp .env.example .env.local   # leave empty for "only on this phone" mode
npm run dev
npm test          # unit + UI tests
npm run test:db   # schema + RLS tests on a throwaway local PostgreSQL
```
Foküs's words live in `content/fokus/` (`node scripts/fokus/compile.mjs` checks and packs them, `node scripts/fokus/check-tales.mjs` checks the tales).

His chat is in `src/fokus/talk.ts` (the conversation), `hear.ts` (search) and `model.ts` (a small language model that runs on the phone, `public/fokus/ear.bin`). After a change in `content/fokus/talk`, run `compile.mjs` and then `node scripts/fokus/build-ear.mjs`; if the second one is forgotten, he falls back to the search. The model is [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) (sentence-transformers, Apache 2.0), made smaller by `scripts/fokus/shrink-model.py`; the licence is next to it in `ear.LICENSE.txt`.
Copy lives in `src/i18n/en.ts` and `src/i18n/ar.ts`. Rewards in `src/data/rewards.json`.

Deploy steps (Turkish): see `DEPLOY.md`.
