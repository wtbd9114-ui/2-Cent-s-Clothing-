# 2 Cents Clothing — Supabase setup pack

This pack adds a starting database schema and browser configuration template.
It does NOT yet replace the demo LocalStorage logic in app.js, and it does not
mean the Supabase project has been remotely changed.

## Setup
1. Open Supabase Dashboard for your project.
2. Go to SQL Editor and run `supabase-schema.sql`.
3. Copy your Publishable Key into `supabase-config.js`.
4. Load Supabase JS v2 and `supabase-config.js` before app.js in index.html.
5. Build and test the authentication, product and checkout flows against these
   tables before accepting real orders.

## Security notes
- The schema enables RLS on every table.
- Admin checks use JWT `app_metadata.role = admin`. This value must only be
  assigned by a trusted server-side admin process. Do not add a browser UI that
  lets users promote themselves.
- Customer order access is limited to the signed-in customer's own records.
- Browser-submitted totals and stock are not trusted. Use a Supabase Edge
  Function for production checkout validation and atomic stock updates.
- Do not share passwords, secret keys, service-role keys, or customer data.

## Current website status
The uploaded site currently stores products, cart and demo orders in LocalStorage.
This pack provides the database foundation only; the existing storefront is not
yet fully migrated to Supabase.
