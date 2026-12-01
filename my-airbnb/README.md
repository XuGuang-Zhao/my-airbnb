# Nuxt Minimal Starter

## Password reset

Run `pnpm exec prisma migrate deploy` and `pnpm exec prisma generate` after updating the local database schema.

With `pnpm dev` and no SMTP configuration, reset messages are saved in the ignored `.data/password-reset/` directory. Open the latest message and follow its link. The default link origin is `http://localhost:3000`.

To send real email, set these server-only environment variables in the environment that starts Nuxt.

| Variable | Value |
| --- | --- |
| `NUXT_PASSWORD_RESET_ORIGIN` | The public app origin, such as `https://stay.example.com` |
| `NUXT_PASSWORD_RESET_SMTP` | The SMTP URL, including credentials when required |
| `NUXT_PASSWORD_RESET_FROM` | The sender address authorized by the SMTP provider |

Links expire after 30 minutes. Resetting a password signs that account out on all devices.

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
