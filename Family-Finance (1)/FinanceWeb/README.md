# FinanceWeb — Persistent AI Edition

A Vue 3 family expense tracker, rebranded from FamilyLedger. The existing Supabase table names and member identities are retained. No database migration is required for the UI changes.
**Persistent AI setup:** Read [DEPLOY-PERSISTENT-AI.md](DEPLOY-PERSISTENT-AI.md) and run `supabase/ai-memory.sql` before deploying. It adds one compact account-scoped memory table.


## Run locally
1. Install Node.js (20 or 22).
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local` and fill in your existing Supabase project URL and public anon/publishable key.
4. Run `npm run dev`.
5. Run `npm run build` to verify production output before deploying.

## Cloudflare Pages
Use the existing GitHub repository and production branch. Commit the updated project files (not `node_modules` or `.env.local`). Build command: `npm run build`; output directory: `dist`. Keep `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` in Cloudflare. Use only a public anon/publishable key, never the service role key.

## Important authentication change
The original app embedded PINs and account passwords in browser JavaScript via VITE_PIN_* and VITE_PASS_* variables. This revision removes those variables from the login flow. Select the same member and enter that account's actual Supabase password. Rotate all previously exposed passwords in Supabase Auth before redeploying, remove the old PIN/password build variables from Cloudflare, and verify row-level security policies on every finance table. Old deployments may still contain the old credentials. Existing sessions may require revocation. Authenticated API response caching was also removed from the PWA configuration; clear old site data/service worker caches on devices that used previous versions.

## Changes
- Responsive sidebar and mobile tab bar, FW SVG branding and PWA app icons.
- Dashboard with daily spending chart, true remaining budget and family/category summaries.
- Search and category filter for trips, consistent Rupiah labels, selected-year reporting.
- Loading failure state, improved keyboard focus and reduced-motion support.

## Verification
Source edits were made without live Supabase access. Dependency installation could not be completed in the offline environment, so the production build and browser/backend integration still need local testing. Back up the existing repository and test the login, trip CRUD, comments, budgets, reports and PWA on a preview deployment before replacing production.

### Fast Input Shopping (FIS)
On Overview, click FIS beside Manage trips; on Shopping Trips, click FIS beside + New Trip. Both buttons expand the quick-entry panel below the page header; click FIS again to collapse it. Both panels start collapsed on each visit, focus the trip-name field when opened, preserve unsaved input while toggling on that tab, and remain open after saving for repeated entry. Leaving the tab resets any unsaved draft. + New Trip still opens the original detailed form. Enter a trip name and whole Rupiah amount, then save. The device's current local date/time and signed-in family member are applied automatically. Uses the existing trips and expenses tables; uses the Smart Category suggestion or a manually selected existing category. Store is set to Not specified. The two inserts are not atomic; if the second cannot be confirmed, the app warns you to check Shopping Trips before retrying. No database migration required if existing insert permissions work.

### Smart Category (FIS)
The trip name is classified locally with Indonesian and English keyword/phrase rules and an on-device supervised nearest-neighbor model. The model uses character bigram/trigram similarity and edit distance, with labeled shopping examples and saved corrections. Bensin/pertamax map to Transport (or legacy Kendaraan), rental cosplay to Anime (or Entertainment), and mie ayam/nasgor to Food (or Makanan). The suggestion uses the actual category names loaded from Supabase. If the preferred category is absent, the UI explains the fallback; add the missing category in Budgets to use it. Unknown names use Other/Lainnya, or require a manual selection if Other is absent. No categories are silently created for existing accounts. New empty category lists include Anime.
The suggested category appears as soon as a name is entered. Change it only if needed; after a successful save, the normalized name and manual correction become labeled training examples stored locally in that browser, separately by member. Similar spellings can be suggested by the model when no explicit rule matches. Low-confidence or ambiguous matches fall back to Other/Lainnya or require a selection. Corrections now synchronize with the account memory when the AI memory SQL migration is installed. No AI API, additional dependencies or API key are required; the classifier is a small example-based machine-learning model, not an LLM or a general-purpose chatbot. No expense text is sent to an AI provider.
Run `node tests/smartCategory.test.js` for the standalone category tests. The classifier tests passed (including spelling variation, learned examples, unknown inputs and missing categories); Vue production build and live Supabase integration remain unverified.

### Personal vocabulary and manual corrections
The model now includes your exact examples (Nasgor mas nopal, Momoyo, Es tea, Grab Car, Bis, Sewa Prop cos, Rental baju cosplay) and related shopping vocabulary. Transport is the preferred category, with Kendaraan as a legacy alias. Food delivery such as Grab Food and GoFood maps to Food. The FIS selector is always editable. You can also expand an already saved Shopping Trip, select another category and save the correction immediately. This requires an existing Supabase UPDATE policy that allows the signed-in user to update that trip. Successful manual corrections train the current member's local model and synchronize its vocabulary; corrections learned under Kendaraan are mapped to Transport after the rename.

### Rename Kendaraan in your existing database (one-time, if needed)
New projects already default to Transport. If your existing database has Kendaraan, the classifier prefers Transport when it exists but can continue using the old name until you migrate. Back up your tables and review `supabase/rename-kendaraan-to-transport.sql`, then run it in the Supabase SQL Editor. It assumes the existing app's public.categories(name), public.trips(category) and public.budgets(category) schema; verify that other tables do not reference the old category first. It migrates old trip and budget labels in a transaction, without touching expense amounts or comments. If both categories already have budget rows, it deliberately stops rather than deciding which limit to keep. Review and reconcile the conflicting limits first. The migration has not been executed or verified against your live database.

### Tests
Run `node --test tests/*.test.js`. 137 classifier assertions passed, including the personal vocabulary, typo recognition, correction priority and legacy Transport alias. Production build, interactive Vue UI, Supabase trip updates and migration remain unverified.

### Custom categories and Teach AI
Open Budgets → Add Custom Category. Enter any unique category name, an optional monthly budget (defaults to zero), and optional examples separated by commas, semicolons or new lines. The category and budget are saved in Supabase using the existing tables; examples are cached in browser localStorage and synchronized to the signed-in account when the AI memory SQL migration is installed. Use Budgets → Teach AI to add examples to any existing category without making an expense. Examples can also be learned through successful manual FIS corrections or edits of saved trips. Exact and whole-phrase personal examples take priority over generic vocabulary, with similarity-based suggestions for some spelling variations; ambiguous or novel names may still need correction. A new Cats Expense (or supported alias such as Cats, Kucing or Pets) category automatically activates built-in pet vocabulary such as cat food, cat toys, Whiskas, Royal Canin, makanan kucing, pasir kucing and grooming kucing. No new category is silently created. Synced examples survive clearing browser data; examples not yet synced may be lost. No AI API is needed. Persistent synchronization requires the included one-time AI memory migration. Run `node tests/customCategory.test.js` for custom category and learning tests. Production build and live Supabase writes are not verified.

## Phone app name (latest update)

The installed PWA name and short name are now **Family Finance**. The browser title, application-name and Apple home-screen title are also Family Finance. The existing FW icon, in-app FinanceWeb branding, app scope/start URL, authentication, local storage keys and database are unchanged. No new SQL or Cloudflare settings are needed for this rename.

Deploy the updated source to your existing Cloudflare Pages project. On the deployed site, check that the generated web app manifest reports `name` and `short_name` as `Family Finance`. Open the updated site on the phone. If the previously installed shortcut still says Family Ledger, first make sure AI Memory shows Synced and export a backup if there are unsynced corrections. Remove the old home-screen shortcut/installed web app, then reinstall from the same website (Android Chrome: menu → Install app or Add to Home screen; iPhone Safari: Share → Add to Home Screen, then confirm the displayed name). Menu wording varies by device. Do not clear site data just to rename the app. The OS may truncate the label or require reinstallation; this has not been tested on a physical phone.
