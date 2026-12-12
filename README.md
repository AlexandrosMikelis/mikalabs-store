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

## How it is built

- `src/api/` is the only code that calls the API. It sends credentials, adds the CSRF
  header to writes, and turns refusals into one typed error.
- `src/session/` knows who is signed in. The account and the CSRF token are kept in
  memory only; nothing is written to browser storage.
- `src/pages/` holds one file per screen; `src/ui/` holds the shared form pieces and
  the plain-language error messages; `src/layout/` holds the frames.
- `scripts/postbuild.mjs` writes one `index.html` per address plus `404.html`, because
  the static host only answers for files that exist.

## Release

A push to `main` runs the checks, builds, and publishes `dist/` to GitHub Pages
(`.github/workflows/deploy.yml`). The custom address is in `public/CNAME`. The built
page carries its own content security policy, which allows connections to the API
address in `.env.production` and nothing else.

Design and plan documents are in `docs/superpowers/`.
