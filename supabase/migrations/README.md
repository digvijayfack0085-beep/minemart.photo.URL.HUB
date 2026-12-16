# MineMart Image Hub — Supabase Database & Storage Setup

## 1. Run Migrations
Open **Supabase Dashboard -> SQL Editor** (or use `supabase db push`) and run these files in order:
1. `20261216000001_initial_schema.sql`
2. `20261216000002_storage_bucket_and_policies.sql`

## 2. Create the Single Administrator Account
1. In **Supabase Dashboard -> Authentication -> Providers -> Email**, ensure **Email** provider is enabled and **Disable public signups** (in Authentication -> Sign In / Providers -> User Signups: turn OFF "Allow new users to sign up" so nobody can create public accounts).
2. Go to **Authentication -> Users -> Add user -> Create new user**.
3. Enter the administrator email and a strong password, and check **Auto Confirm User**.
4. Register that user as the authorized MineMart admin in **SQL Editor**:
```sql
INSERT INTO public.admin_users (user_id, email)
SELECT id, email
FROM auth.users
WHERE email = 'your-admin-email@minemart.com'
ON CONFLICT (email) DO NOTHING;
```

## 3. Configure Password Reset Redirect URL
In **Supabase Dashboard -> Authentication -> URL Configuration**:
- Set **Site URL** to your deployed domain (or `http://localhost:3000` for local testing).
- Add `https://your-domain.vercel.app/reset-password` and `http://localhost:3000/reset-password` to **Redirect URLs**.
