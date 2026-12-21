# Authentication setup notes

- The storefront now has Account login/sign-up UI backed by Supabase Auth.
- Admin button opens an email/password login when signed out.
- Admin panel is shown only when the signed-in user's JWT has app_metadata.role = admin.
- New signups are customer accounts by default. A customer cannot self-assign admin role.
- To grant admin, use a trusted server-side process / Supabase dashboard user management to set app_metadata role to admin, then sign out and sign in again so a fresh JWT is issued.
- Customer signup may require email confirmation depending on Supabase Auth settings.
- The profile table is included in supabase-schema.sql, but profile editing UI and migration of existing products/orders are not yet completed.
- Run the updated supabase-schema.sql in Supabase SQL Editor. Existing SQL objects are guarded with IF NOT EXISTS / policy drops where applicable.
- Do not expose service_role keys in browser code.
