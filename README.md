This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Authentication

No public registration is available. Create the first admin with:

```bash
ADMIN_NAME="Admin User" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="a-strong-password-at-least-12-chars" npm run create-admin
```

The password must be at least 12 characters. After login, admins can manage users from `/users`.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Production Readiness (Phase 8)

### Security
- Login rate limiting and progressive delays are applied in memory per IP/email.
- Security headers are set in `next.config.ts`.
- Sessions use HttpOnly cookies and SHA-256 hashed tokens.
- CSRF protection relies on Next.js server action origin checks.
- Role checks run on the server in pages, actions, and API routes.

### MFA (requirements)
- Add a TOTP secret per user and recovery codes.
- Require MFA verification after password login for privileged roles.
- Store secrets encrypted at rest.

### Database
- SQLite is suitable for small deployments only.
- Run `npm run db:check` for integrity checks.
- Run `npm run db:backup` to create a backup in `backups/`.
- Run `npm run db:restore <file>` to restore.

### Audit Logs
- The `AuditLog` table records user actions with timestamp, user ID, action, and entity.
- Passwords and session tokens are never logged.

### Health Check
- `GET /api/health` returns application and database status.

### Limitations
- Rate limiting is in-memory and resets on restart.
- No MFA or account lockout beyond rate limiting.
- SQLite has limited concurrency.
- Stock costing uses current product cost; historical costing methods (FIFO/weighted average) are not implemented.
- Operating expenses are not tracked.
