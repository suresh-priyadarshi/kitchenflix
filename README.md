# KitchenFlix.in v5: Next.js + Hostinger MySQL + full admin

## Hostinger setup (no SSH needed)
1. Push these files to GitHub and redeploy on Hostinger.
2. Environment variables: `DATABASE_URL` and `ADMIN_PASSWORD` (login is disabled without it).
3. Open `/admin`, sign in, press **Update database** on the Dashboard. This creates every table/column.
   (Alternative: run `sql/migrate-v5.sql` in phpMyAdmin.)
4. Optional: **Import sample products**.

## What the admin manages
Products (bulk price update, Amazon + Flipkart, scores, pros/cons, FAQs, images, badges), Categories (intro, FAQs, order, SEO),
Blog/Guides (Markdown, `[[product:slug]]` cards), Pages (About, Methodology, Contact, Privacy…), Images (upload), Site settings
(homepage text, banner, WhatsApp, Amazon tag, reviewer box, analytics).

## Notes
- Uploaded images are stored in MySQL and served from `/media/ID` (max 3 MB each, resized in the browser).
- The admin cookie is now signed; changing `ADMIN_PASSWORD` logs everyone out.
- Route layout: public site in `src/app/(site)`, admin in `src/app/admin`.
