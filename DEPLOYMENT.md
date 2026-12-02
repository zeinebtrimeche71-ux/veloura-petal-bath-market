# Supabase setup and deployment

Supabase stores the data and uploaded images. Secrets are read only by server
code from platform environment variables (or a gitignored local `.env.local`).
No Lovable connector or Supabase Edge Function is needed.

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Name it `veloura`.
3. Choose a strong database password and save it outside the repo.
4. Region: choose **West Europe (Frankfurt)** for Tunisia.
5. Wait until the project is **Active**.

## 2. Create the database schema and image bucket

1. In Supabase, open **SQL Editor** → **New query**.
2. Paste the entire contents of [`supabase-setup.normalized.sql`](./supabase-setup.normalized.sql).
3. Click **Run**.

> The older `supabase-setup.sql` is the previous single-row JSONB version and is
> superseded. Always use the `.normalized.sql` file.

That creates normalized, RLS-enabled tables for:

- `veloura_meta` (settings, counters, version)
- `categories`, `products`
- `customers`, `orders`, `order_items`
- `messages`, `subscribers`, `reviews`

It also creates:

- server-only RPCs `veloura_read_state`, `veloura_replace_state` and `veloura_place_order`,
- public Storage bucket `catalogue-images` (5 MB, JPG/JPEG/PNG/WEBP only),
- public `SELECT` policies only for active categories/products, approved reviews, and bucket images.

No public write policies are created. All writes go through server functions
using the service-role key.

## 3. Get the connection values

In Supabase: **Project Settings → API**.

Copy:

- **Project URL**
- **service_role / secret key** — not the anon/publishable key.

## 4. Connect locally first

1. Copy `.env.example` to `.env.local` (both are gitignored) and fill in:

   ```dotenv
   SUPABASE_URL=https://<ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service-role key>
   SUPABASE_STORAGE_BUCKET=catalogue-images
   SESSION_SECRET=<long random value>
   ```

2. Verify the schema, RPC and bucket:

   ```powershell
   bun run verify:supabase
   ```

   You should see `Schema OK`, data counts, `Storage OK`, and
   `Supabase verification passed.`

3. Start the app:

   ```powershell
   bun run dev
   ```

4. Optional: import the current local snapshot instead of starting from a fresh
   seed. Keep `.data/veloura.json` local; it contains customer PII and password
   hashes and must never be committed.

   ```powershell
   bun run import:supabase
   ```

   This uploads any data-URL images to Storage, rewrites their URLs, and calls
   `veloura_replace_state` to populate all normalized tables.

## 5. First boot behavior

On the first request, if `veloura_meta` has no `main` row, the app creates the
normal VELOURA seed data and writes it to the normalized tables. Categories,
products, orders, customers, messages, subscribers, reviews and settings each
live in their own table.

Uploaded category and product images are written to `catalogue-images` and their
public URLs are saved with the records. Checkout uses `veloura_place_order`,
which re-checks and decrements stock atomically.

## 6. Verify in the app

1. Open the URL Vite prints (for example `http://localhost:8080/`) and go to `/shop`.
2. In Veloura's Supabase **Table Editor → admins**, enter a password of 10–200
   characters in the `password` field for `admin@veloura.tn` and save the row.
   The database clears that field after hashing the password. Add other staff
   by inserting an email and password in the same table. Sign in at `/admin/login`.
   Sessions last eight hours. Changing the email or password, or deleting the
   row, revokes its sessions. Login uses Veloura's public project URL and
   publishable key. For a different project set `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY` together and apply the admin schema there.
3. Add or edit a category image, then confirm the file appears in
   **Supabase → Storage → catalogue-images**.
4. In Supabase **Table Editor**, confirm `veloura_meta` has row `main`, and that
   `categories`, `products`, `orders` and `order_items` contain the expected rows.
5. Place a test COD order and confirm stock decreased in `products` and one row
   appeared in `orders` plus its lines in `order_items`.
6. Confirm `/shop` only shows active categories and products.

## 7. Hosting

Hosting is not pinned to a provider. The current build uses Nitro's default
`cloudflare-module` output in `.output/`. Set the same environment variables in
your host's dashboard before deploying.

If you later choose Vercel again, re-add this to `vite.config.ts`:

```ts
nitro: { preset: "vercel" },
```

and set the variables in **Project Settings → Environment Variables** for
Production, Preview and Development. Root Directory must be the repository root.

Do **not** prefix any secret with `VITE_`. Do not put secret values in the repo.

## Security notes

- `SUPABASE_SERVICE_ROLE_KEY` is server-only. It is read via `readServerEnv()`
  in `src/server/env.ts` and never exposed to browser code.
- Every table has RLS enabled. Only active categories/products and approved
  reviews have public `SELECT` policies; all other tables have no anon/authenticated access.
- The hidden promo add-on stays `status = 'active'` with `visible = false`, so it
  remains readable by design for cart/promo logic; storefront grids still hide it.
- All state and checkout RPCs are executable only by `service_role`.
- Admin mutations remain protected by `requireAdmin()` in `src/functions/admin.ts`;
  RLS is defence in depth, not a replacement.
- Public visitors only receive server-filtered active catalogue data.
- Local `.data/` and `.env*` files are ignored by git.

## Storefront SEO

Set the server environment variable `SITE_URL` to your preferred public origin
(for example, `https://shop.example.com`). Without it, SEO URLs use the request
origin. After deploying, the sitemap is available at `/sitemap.xml` and is
advertised in `/robots.txt`.
