# KitchenFlix.in — Next.js + Hostinger MySQL + Visual Admin Dashboard

## Quick Setup
1. Install packages: `npm install`
2. Create `.env` from `.env.example` with your Hostinger MySQL `DATABASE_URL` and `ADMIN_PASSWORD`.
3. Create tables manually in Hostinger phpMyAdmin using the SQL script, or run `npm run db:push` if SSH is available.
4. Start locally: `npm run dev` and open `http://localhost:3000/admin`
