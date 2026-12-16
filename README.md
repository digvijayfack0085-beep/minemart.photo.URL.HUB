# MineMart Image Hub

Private image hosting, asset organization, and permanent Direct Image URL management for the **MineMart** fashion brand.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend / Cloud**: Supabase Authentication, Supabase Storage (`minemart-images` public bucket), Supabase PostgreSQL with Row-Level Security (RLS)
- **Deployment**: Vercel-compatible SPA (`vercel.json` included)

## Supabase Setup
1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run the migrations in order:
   - `supabase/migrations/20261216000001_initial_schema.sql`
   - `supabase/migrations/20261216000002_storage_bucket_and_policies.sql`
3. In **Authentication -> Sign In / Providers**:
   - Ensure **Email** provider is enabled.
   - Disable **Allow new users to sign up** so public registration is closed.
4. Create the single administrator user in **Authentication -> Users -> Add user**, then register them in `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   SELECT id, email
   FROM auth.users
   WHERE email = 'admin@yourdomain.com'
   ON CONFLICT (email) DO NOTHING;
   ```
5. In **Authentication -> URL Configuration**, add `/reset-password` to **Redirect URLs** for your local and production domains.

## Local Development
```bash
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm install
npm run dev
```

## Build & Type Check
```bash
npm run lint
npm run build
```

## Vercel Deployment
1. Push this repository to GitHub.
2. Import the repository in Vercel (Framework Preset: **Vite**).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project **Settings -> Environment Variables**.
4. Deploy. `vercel.json` handles SPA route rewrites automatically.
