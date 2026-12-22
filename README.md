# SNIDEL × ASA & RUKA — Web Storefront (`snidel-store-web`)

Luxury editorial web storefront for the **SNIDEL × BABYMONSTER (ASA & RUKA)** capsule collection: `1023 · MY SELECT` and `1201 · HOLIDAY EDITION`. Built with React 19, Vite 6, TypeScript, Tailwind CSS v4, GSAP, Motion, and Lucide.

This academic storefront project connects to the live Spring Boot API at [snidel-store-api.onrender.com](https://snidel-store-api.onrender.com).  
*Bối cảnh: dự án học thuật về lookbook và trải nghiệm mua sắm trực tuyến cho bộ sưu tập SNIDEL × ASA & RUKA.*

## Key Features

- **Editorial home:** `DropSheet` and `DropMorphCard` present a measured-ghost, dual-face morph driven by a critically damped spring, with a product-image carousel on hover and live featured products.
- **Global Liquid Drop edition switcher:** Switch between `1023 · MY SELECT` (Sky) and `1201 · HOLIDAY EDITION` (Blush). It uses the View Transitions API (`startViewTransition`) and a circular `clip-path` reveal, with subtle edition mood tints across routes and a `prefers-reduced-motion` fallback.
- **Shoppable lookbook (`/lookbook`):** Editorial looks feature hotspots that link to matching products from the live catalog.
- **Catalog / PLP (`/shop`):** Category tabs, the `Mặc trên người | Sản phẩm` image-mode toggle, and a slide-over `FilterDrawer` for `editionCode`, `editLabel`, price range, and in-stock status. Filters stay in sync with URL query parameters, with active chips, `basePrice` sorting, pagination, quick-add variant selection, and a `Ctrl+K` `SearchOverlay`.
- **Cinematic PDP (`/products/:slug`):** A sticky 60/40 gallery and buy-column layout, lightbox zoom, color swatches, native radio size pills, hairline accordions, and “Complete the Look.”
- **Slide-over cart drawer:** Uses a native `<dialog>` with free-shipping progress, quantity controls, cross-sell products, and remove-with-undo toast (`HOÀN TÁC`). Guest carts persist in `localStorage`; member carts sync through `/api/v1/cart/**`.
- **Checkout and SePay QR (`/checkout`, `/orders/:orderCode`):** Two-column checkout with a sticky summary, COD and SePay QR payment options, copyable transfer details, payment-status polling, and `Idempotency-Key` protection for order submission.
- **Firebase auth and account (`/account`, `/lookup`):** Email/password and Google Sign-In, synchronized with `POST /api/v1/auth/sync`; WAI-ARIA account tabs for profile, address CRUD, and orders in table/card views, with a detail sheet and cancellation. Guest Order Lookup is also available.
- **AI Voice Stylist drawer:** Uses live `/api/v1/voice/status`, `/voice/stylist`, and `/voice/chat-tts` endpoints with `MediaRecorder`, RMS voice activity detection, barge-in, and text fallback. Includes mini product cards, an `OPEN_PRODUCT` countdown, and `ADD_TO_CART` handling.

## Tech Stack

Versions below are the dependency specifications declared in `package.json`.

| Technology | Declared version |
| --- | --- |
| React / React DOM | `^19.1.0` |
| Vite | `^6.3.5` |
| TypeScript | `~5.8.3` |
| Tailwind CSS / `@tailwindcss/vite` | `^4.1.4` |
| GSAP / `@gsap/react` | `^3.15.1` / `^2.1.2` |
| Motion | `^15.0.2` |
| Lucide React | `^0.511.0` |
| React Router | `^7.9.3` |
| TanStack React Query | `^5.108.7` |
| Firebase | `^13.5.0` |
| Zustand | `^5.1.0` |

### Design Tokens

- Colors: Ivory `#FAF7F2`, Cream `#F3EDE4`, Charcoal `#1F1B1A`, Mocha `#7A6658`, Sky `#CBDCE8`, and Blush `#EBC8CF`.
- Typography: **Cormorant Garamond** for display type and **Plus Jakarta Sans** for sans-serif text.

## Project Structure

```text
src/
├── components/   # Shared UI and feature components: auth, cart, catalog, checkout, home, layout, PDP, voice
├── data/         # Capsule and editorial look data
├── features/     # Auth, cart, catalog, orders, and voice API/state
├── lib/           # API client, Firebase, formatting, motion, storage, and utilities
├── pages/         # Home, lookbook, shop, product, checkout, order, account, and lookup routes
├── types/         # API and pagination types
├── App.tsx
├── index.css
└── main.tsx
```

## Local Development & Environment Variables

Create a local `.env.local` from `.env.example` and provide values for the Firebase settings. Keep local environment files out of source control.

Required variable names:

- `VITE_API_BASE_URL`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`

The Vite development server runs at **http://localhost:5173** and sets `Cross-Origin-Opener-Policy: same-origin-allow-popups`. The local origin matches the backend's default CORS configuration.

## Scripts

```bash
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Deployment Note

For Vercel deployment, configure the environment variables above in the Vercel project settings. Add the deployed Vercel domain to the backend's `CORS_ORIGINS` configuration on Render.

## Related Repositories

In the `snidel-asa-ruka-academy` organization:

- `SNIDEL-STORE-X-RUKASA-Academy-Product` — Spring Boot API and Expo app
- `SNIDEL-X-ASA-RUKA-Academy-Product` — Editorial lookbook landing page
- `snidel-admin-web` — Staff Admin Portal

## Disclaimer

This is an academic, unofficial lookbook storefront study. No real secrets are committed; `.env.example` contains empty Firebase credential placeholders.
