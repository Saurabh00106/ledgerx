# LedgerX

Private, mobile-first PWA for pooled trading capital, deposits/withdrawals, and immutable P&L allocation.

## Local setup

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Set `DATABASE_URL` to PostgreSQL and set `JWT_SECRET` to a random value of at least 32 characters.

3. Install, migrate, and seed:

```bash
npm install
npx prisma migrate dev
npx prisma db seed
```

4. Start the app:

```bash
npm run dev
```

## Accounting rules

- Each P&L entry snapshots every investor's `balanceBefore`, `sharePct`, `allocatedPnl`, and `balanceAfter`.
- Share % uses balances immediately before that P&L entry.
- Rounding remainder is assigned to the largest shareholder so allocated P&L sums exactly to the pool P&L.
- Historical allocations are never recalculated after deposits, withdrawals, or later P&L entries.
- Capital and P&L writes run inside `prisma.$transaction()`.

## Vercel deployment

1. Create a PostgreSQL database (Vercel Postgres or Neon) and copy the connection string.
2. Import this repository into Vercel.
3. Set environment variables:
   - `DATABASE_URL` — PostgreSQL URL, typically with `sslmode=require`
   - `JWT_SECRET` — random string of at least 32 characters. Do not reuse a local or example value.
4. Set the build command to `npm run build` (this already runs `prisma generate`).
5. After the first deploy, apply migrations and seed from your machine or a one-off job:

```bash
npx prisma migrate deploy
npx prisma db seed
```

6. Sign in as the admin, create investor accounts, and record deposits before adding the first P&L entry.

SQLite is not supported. The app is designed for Vercel serverless + PostgreSQL.
