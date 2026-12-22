# React + Vite

## Checkout payments (Vercel)

Before enabling checkout:

1. Run [`db/migrations/001_checkout_payment_fields.sql`](./db/migrations/001_checkout_payment_fields.sql) against the existing Neon database. It adds checkout/payment fields without recreating the existing tables.
2. Add `DATABASE_URL` and a Paystack **test** secret key (`PAYSTACK_SECRET_KEY`, beginning with `sk_test_`) to the Vercel project's environment variables for Development, Preview, and Production as appropriate.
3. Redeploy the project so the serverless functions receive those values.

The checkout API uses `/api/payments/initialize` and `/api/payments/verify`. The Paystack reference is also the customer tracking code. The order and its item rows are written only after the server verifies a successful NGN payment. `GET /api/orders/track?code=...` returns order status and item/price information without returning customer phone numbers or delivery addresses.

The server calculates payment amounts from the shared fish prices and delivery fee configuration; it does not trust totals sent by the browser. Current prices and delivery rates are estimates, so keep this integration in Paystack test mode until the amounts are finalized.

For local development, copy `.env.example` to `.env` and set `DATABASE_URL` and `PAYSTACK_SECRET_KEY` there. `npm run dev` serves both the Vite frontend and the checkout API handlers; the backend variables are loaded by the Vite config and are not exposed to browser code. Production continues to use the Vercel API routes and Vercel environment variables.

## Vite template

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn-fishery/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
