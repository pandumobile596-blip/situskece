# Pennyhour — GPT / micro-task rewards MVP

Users complete surveys and offers from partner offerwalls (CPX Research, BitLabs). The partner sends a signed
server-to-server postback, the user's points land in **Pending** (anti-fraud hold), then **Available**, and the user
requests a **PayPal** cashout that an admin pays out in batches.

**Stack:** Next.js 16 (App Router, `proxy.ts`), TypeScript, Tailwind CSS v4, shadcn-style UI primitives, Supabase
(Postgres, Auth, RLS).

---

## 1. Quick start

```bash
npm install
cp .env.example .env.local      # then fill it in (see §3)
npm run dev                     # http://localhost:3000
```

Without Supabase credentials the landing page still renders and every app page shows a "connect Supabase" notice.

## 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. **Run the migration**: open *SQL Editor* → paste `supabase/migrations/001_init.sql` → *Run*.
   (Or with the CLI: `supabase link --project-ref <ref>` then `supabase db push`.)
3. **Auth → URL configuration**
   - Site URL: `http://localhost:3000` (your production URL later)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://YOUR_DOMAIN/auth/callback`
4. **Auth → Providers → Email**: enabled. For local testing you can turn off *Confirm email* so sign-up logs
   straight in; leave it on in production.
5. Copy the project URL, `anon` key and `service_role` key into `.env.local`.

### Promote the first admin

Sign up through the app, then in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Reload: an **Admin** link appears in the sidebar and `/admin` opens. Non-admins get a 404 there, and every admin
database function re-checks the role itself.

### Change the economics

The database is the source of truth. Edit the single settings row:

```sql
update public.app_settings set
  points_per_usd            = 100,  -- 100 pts = $1.00
  min_cashout_points        = 500,  -- $5.00 minimum
  pending_hold_hours        = 48,   -- hold before points become Available
  instant_credit_max_points = 0,    -- credits ≤ this skip the hold (0 = hold everything)
  referral_bonus_percent    = 10;   -- referrer gets 10% of referee's credits
```

The `NEXT_PUBLIC_POINTS_PER_USD` / `NEXT_PUBLIC_MIN_CASHOUT_POINTS` / `NEXT_PUBLIC_PENDING_HOLD_HOURS` env vars are only
fallbacks for when the database can't be reached. Keep them in step.

## 3. Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Anon key (RLS applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Used only by `/api/postback/*` to call `process_postback()` and write logs |
| `NEXT_PUBLIC_SITE_URL` | public | Public base URL, used for auth email links and BitLabs signature checks |
| `NEXT_PUBLIC_APP_NAME` | public | Brand name (default "Pennyhour") |
| `POSTBACK_SECRET` | **server only** | HMAC secret for the generic postback endpoint |
| `NEXT_PUBLIC_CPX_APP_ID` | public | CPX Research app id |
| `CPX_SECURE_HASH` | **server only** | CPX "secure hash": signs the iframe user id and verifies postbacks |
| `NEXT_PUBLIC_BITLABS_UID` | public | BitLabs **App Token** (also accepted as `NEXT_PUBLIC_BITLABS_TOKEN`) |
| `BITLABS_SECRET` | **server only** | BitLabs App Secret, used to verify callback hashes |
| `POSTBACK_ALLOWED_IPS_CPX` / `_BITLABS` | server only | Optional comma-separated IP allowlist per provider |

Never prefix the secrets with `NEXT_PUBLIC_`.

## 4. Offerwalls & postbacks

The `/earn` page builds each offerwall URL **on the server** with the signed-in user's id:

- **CPX:** `offers.cpx-research.com/index.php?app_id=…&ext_user_id=<uuid>&secure_hash=md5(<uuid>-CPX_SECURE_HASH)`
- **BitLabs:** `web.bitlabs.ai/?uid=<uuid>&token=<app token>`

When a wall's env vars are missing, its card shows **Setup needed** and lists exactly what to add.

### Postback URLs to paste into the partner dashboards

**CPX Research** (Postback settings → "Postback URL"):

```
https://YOUR_DOMAIN/api/postback/cpx?status={status}&trans_id={trans_id}&user_id={user_id}&amount_local={amount_local}&amount_usd={amount_usd}&hash={secure_hash}
```

- Verified with `hash == md5("{trans_id}-{CPX_SECURE_HASH}")`.
- `status=1` credits and `status=2` reverses the same `trans_id`.
- Set the CPX currency to your points (e.g. 100 per USD) so `amount_local` arrives in points.

**BitLabs** (App settings → Callback URL):

```
https://YOUR_DOMAIN/api/postback/bitlabs?uid=[%UID%]&tx=[%TX%]&val=[%VAL%]&usd=[%RAW%]&type=[%TYPE%]
```

- BitLabs appends `&hash=`, which we verify as `HMAC-SHA1(full URL without &hash, BITLABS_SECRET)`.
- `type=RECONCILIATION` reverses the transaction; any other type with `val > 0` credits it.
- **Check the placeholder names against your BitLabs dashboard before going live**, because dashboards differ.
- `NEXT_PUBLIC_SITE_URL` must match the public URL BitLabs calls, or signatures won't match behind a proxy.

### What the endpoint guarantees

`GET|POST /api/postback/[provider]`

1. **Signature first.** Unsigned or badly signed requests get `403` and never reach the ledger.
2. **Idempotent.** `(provider, external_tx_id)` is unique. Duplicate callbacks return `200 OK` and change nothing,
   so providers stop retrying.
3. **Atomic.** `process_postback()` locks the user's profile row, writes the ledger line and updates the balance
   in one transaction.
4. **Hold rules.** Credits go to `pending_points` with `release_at = now() + pending_hold_hours`, unless they are
   ≤ `instant_credit_max_points` and the user isn't flagged.
5. **Reversals.** These take points from whichever bucket holds them. If the user already cashed out, the balance
   floors at 0, the shortfall is recorded, and the account is **flagged** for review. The referrer's bonus from that
   credit is clawed back too.
6. **Everything is logged** to `postback_logs` (signature validity, applied or not, message, IP). The hash/sig
   values themselves are not stored.

Matured holds are released automatically when the user next opens the app (`release_my_matured_points()`), or for
everyone via **Admin → Ledger → Release matured**. Flagged accounts are never auto-released.

Optional, to release on a schedule: enable `pg_cron` in Supabase and run
`select cron.schedule('release-holds', '*/30 * * * *', $$select public.admin_release_matured()$$);`

### Test a postback locally

1. Sign up in the app and copy your **Account ID** from `/profile`.
2. With `npm run dev` running and `POSTBACK_SECRET` set in `.env.local`:

```bash
npm run postback:test -- --user <account-id> --points 250                  # credit (goes to Pending)
npm run postback:test -- --user <account-id> --points 250 --tx test-1      # run twice → 2nd is a no-op duplicate
npm run postback:test -- --user <account-id> --points 250 --tx test-1 --action reversal
```

Or with curl. The signature is `hex(HMAC-SHA256("{tx_id}:{user_id}:{points}:{action}", POSTBACK_SECRET))`:

```bash
SIG=$(printf 'tx-1:<uuid>:250:credit' | openssl dgst -sha256 -hmac "$POSTBACK_SECRET" | cut -d' ' -f2)
curl "http://localhost:3000/api/postback/generic?tx_id=tx-1&user_id=<uuid>&points=250&action=credit&sig=$SIG"
```

To skip the 48h wait while testing: **Admin → Ledger → Release now**, or set `pending_hold_hours = 0`.

## 5. Cashouts (manual PayPal batches)

1. The user requests a cashout on `/cashout`. `request_withdrawal()` checks the minimum, balance and email, allows
   **one in-flight request per user**, deducts `available_points`, writes a `withdraw_lock` ledger line and creates
   the `withdrawals` row, all in one transaction.
2. The admin opens `/admin`, reviews the risk signals (flag, reversals, shared PayPal email across accounts, account
   age, lifetime earnings) and downloads the **PayPal CSV** for a Payouts batch.
3. After sending, the admin clicks **Mark paid** (optionally with the PayPal batch id). The payout then appears,
   masked, in the public **Verified payouts** ticker.
4. Or the admin clicks **Reject & refund** with a reason. The points return to Available with a `withdraw_refund`
   ledger line, and the user sees the reason.

## 6. Security model

- RLS is on for every table. Users can `SELECT` only their own `profiles`, `point_transactions` and `withdrawals`.
  Admins can read everything through `is_admin()` policies. `postback_logs` is admin-only.
- `INSERT/UPDATE/DELETE` privileges are **revoked** from `anon` and `authenticated` on all tables, so clients cannot
  touch balances, roles or withdrawal status, even if a permissive policy is added later.
- All mutations go through `SECURITY DEFINER` functions with `search_path = ''`:

| Function | Who can call | Purpose |
| --- | --- | --- |
| `process_postback` | service role only | Credit / reverse from a verified postback |
| `request_withdrawal` | signed-in user | Lock points + create withdrawal |
| `release_my_matured_points` | signed-in user | Settle own matured holds |
| `touch_daily_streak`, `my_referral_count` | signed-in user | Streak / referral stats |
| `recent_payouts` | anyone | Masked paid withdrawals for the ticker |
| `admin_*` | admin (checked inside) or service role | Mark paid, reject & refund, release, reverse, flag |

- The public payout ticker uses `recent_payouts()`, which only returns masked emails, amounts and timestamps, so the
  `withdrawals` table itself is never exposed to the public.
- Referral (`?ref=`) and UTM params are captured first-touch into httpOnly cookies by `proxy.ts`, passed as user
  metadata at sign-up, and written by the `handle_new_user()` trigger.

## 7. Project layout

```
proxy.ts                         session refresh, route guards, ref/UTM capture
supabase/migrations/001_init.sql schema, RLS, RPCs
app/
  page.tsx                       landing
  (auth)/login, (auth)/signup    password or magic-link auth
  auth/callback/route.ts         magic-link / email-confirm handler
  (app)/earn|cashout|activity|profile
  admin/ (queue) ledger/ users/ export/   admin panel + PayPal CSV
  api/postback/[provider]/route.ts
  actions/                       server actions (auth, cashout, admin)
components/ui/                   button, card, input, badge, table, progress
components/app/                  balances, cashout goal, streak, ticker, nav, forms
lib/
  supabase/{server,admin,proxy}.ts
  postback/providers.ts          CPX / BitLabs / generic signature + parsing
  offerwalls.ts, ledger.ts, auth.ts, config.ts, utils.ts
scripts/test-postback.mjs
```

## 8. Before going live

- Confirm each provider's exact postback parameters and signing scheme in their current docs and dashboard.
- Add the providers' published postback IPs to `POSTBACK_ALLOWED_IPS_*`.
- Turn on email confirmation, set up custom SMTP and add a CAPTCHA to sign-up (Supabase Auth supports hCaptcha and
  Turnstile).
- Publish Terms and a Privacy Policy (you are processing PayPal emails and survey data), and check the offerwalls'
  country and age requirements.
