# MIKA Labs Store

The front end for `store.mikalaboratories.com`. Step 1 holds the site frame and the
account screens (sign up, verify, sign in, profile, handle, password, delete).

## Commands

- `npm run dev` starts the dev server on port 5174.
- `npm test` runs the tests once.
- `npm run lint` and `npm run typecheck` check the code.
- `npm run build` builds the static site into `dist/`.

## Talking to the API

The store calls the accounts API of `mikalabs-server` with credentials. The API
address comes from `VITE_API_BASE_URL`: `http://localhost:8080` in development
(`.env.development`) and `https://api.mikalaboratories.com` in production
(`.env.production`). The API only accepts browser calls from the store's own
address, which is why the dev server must stay on port 5174.

Nothing secret belongs in this repository.
