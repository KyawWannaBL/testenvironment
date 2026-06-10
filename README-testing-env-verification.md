# Britium Testing Environment Verification Patch

This patch is for the testing environment package.

## What it changes

- Adds `.env.testing.example` and `.env.local.example`
- Adds `scripts/check-testing-env.cjs`
- Adds package scripts:
  - `typecheck`
  - `check:env`
  - `verify:testing`
  - `build:checked`
- Imports `src/styles/britium-ui-stabilizer.css` from `src/main.tsx`
- Removes hardcoded Supabase URL/key fallback from `src/integrations/supabase/client.ts`
- Updates `ConfigGuard` so the app blocks if `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` are missing

## Local testing steps

```powershell
copy .env.testing.example .env.local
notepad .env.local

npm ci
npm run check:env
npm run typecheck
npm run build
npm run lint
```

Or run the combined check:

```powershell
npm run verify:testing
```

## Required env values

```env
VITE_APP_ENV=testing
VITE_SUPABASE_URL=https://YOUR-TEST-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_TEST_SUPABASE_ANON_KEY
VITE_ENABLE_ROUTE_MESSAGING=true
```

Never put service-role keys in frontend `.env` files.
