# Store front end, step 1: the frame and accounts

Status: draft for the founder's approval, 2026-12-11.

This is the first of four small steps that build the store's front end. It follows
section 9 of the approved accounts design
(`mikalabs-server/docs/superpowers/specs/2026-11-26-accounts-login-profiles-design.md`)
and the founder's decisions of 2026-12-11 recorded below.

## 1. Intent

The MIKA Labs store will be the place where people find AI agents from MIKA Labs
and from independent sellers. The back end for accounts is live at
`https://api.mikalaboratories.com`; nothing a person can open in a browser uses it
yet. Step 1 gives the store its own site, in the company site's look, where a
person can create an account, sign in and manage their profile. It is small on
purpose: the founder wants to go slowly, one step at a time, each one shown before
the next begins.

The four steps, in order: (1) frame and accounts, (2) browsing (catalogue, search,
agent page, seller page), (3) seller screens, (4) the founder's reviewer page. Each
later step gets its own design.

## 2. Goals

- A new site at `https://store.mikalaboratories.com` that reads as MIKA Labs.
- A person can: sign up, verify their email and choose a password, sign in, sign
  out, recover a forgotten password, edit their profile, choose or change their
  handle, change their password, and delete their account.
- A home page that says honestly that the store is opening soon and invites people
  to create an account.
- Works on phones (360 px wide) through desktops, by keyboard alone, and with a
  screen reader.
- Can go live on its own, before any later step exists.

## 3. Non-goals

- No catalogue, search, agent pages or seller pages (step 2). That includes the
  public profile page at `/u/{handle}`: it becomes the seller page in step 2.
- No seller screens (step 3), no reviewer screens (step 4), no payments.
- No sign-in with Google or other providers. The API reports which providers are
  on; today none are, and the screens show none.
- No profile pictures. The account shows the person's initials in a circle.
- No email change (the API does not offer it).
- No change to the company site. Its link to the store stays switched off until
  the founder says otherwise.
- No translation; English only.

## 4. Anti-goals

- Invented content of any kind: sample agents, ratings, counts, testimonials,
  "trusted by" lines.
- Anything that tells a visitor whether an email address has an account. The API
  answers sign-up, resend and forgot-password identically for every address, and
  the screens must not undo that.
- Sign-in state kept anywhere a script from another site could read it. No tokens
  in `localStorage` or `sessionStorage`.
- Third-party scripts, fonts, analytics or trackers.

## 5. Constraints

- The API contract is fixed and live. This step changes nothing on the server.
- The session is an HttpOnly cookie on the API's host. Every request goes out with
  credentials included. The store never sees the cookie.
- Every POST, PUT and DELETE under `/api/v1/account` needs the header
  `X-CSRF-TOKEN`. The token comes from `GET /api/v1/account/session` and changes
  after sign-in, email verification and sign-out, so the store fetches the session
  again after each of those before its next write.
- The API only accepts browser calls from the address in its `STORE_BASE_URL`
  setting: `https://store.mikalaboratories.com` in production and
  `http://localhost:5174` locally. The dev server therefore runs on port 5174.
- Four addresses are already printed in the emails the server sends, so they must
  exist exactly: `/verify-email?token=…`, `/reset-password?token=…`, `/sign-in`,
  `/forgot-password`.
- Hosting is static files (GitHub Pages, as the company site). There is no server
  of the store's own, so no response headers can be set there.
- Founder's standing rules: latest GA versions; calm visuals; options shown before
  a look is settled; plain English copy.

## 6. Approaches

1. **A static single-page app in its own repository, hosted like the company site
   (chosen).** React, React Router and Vite, as the accounts design already
   settled. It releases separately from the company site, costs nothing to host,
   and the API already expects it at the `store.` address.
2. **Add the store's pages to the company site's repository.** One codebase, but
   the two would release together, and the API would have to accept account calls
   from the company site's address as well, which widens what can talk to it.
3. **A server-rendered app (for example on Cloud Run).** Better for search engines
   once there is a catalogue, but it adds a second running service and cost for a
   step that has no public content to index. Step 2 can revisit this for agent
   pages if search ranking matters.

The founder handed this choice to the designer; approach 1 is the designer's pick.

## 7. What the founder decided (2026-12-11)

- Build the whole store, opened in stages, in four small steps; start with step 1.
- **Sign in, sign up and the password pages use the split-screen layout:** a navy
  panel on the left with the logo and one line about the store, the form on the
  right. On a phone the panel shrinks to a strip above the form. These pages have
  no normal header.
- **The account area uses a side menu:** Profile, Handle, Password, Delete account
  on the left, one topic at a time on the right. On a phone the menu becomes a row
  above the content. It leaves room for "Your agents" and "Payouts" later; those
  are not shown in step 1.
- **The home page is a short "opening soon" page:** one heading, two or three
  plain sentences, and two buttons, "Create an account" and "Sign in". It may say
  the store will carry agents from MIKA Labs and from independent sellers (this
  replaces the earlier "no sell language yet" note in the accounts design). No
  date is promised.

The mockups the founder chose from are in `docs/mockups/`. Their wording is
placeholder; final copy is written during the build in the company site's tone
(short, direct sentences, sentence case, no hype).

## 8. What gets built

### 8.1 Pages

| Address | Who | What it does |
|---|---|---|
| `/` | anyone | Opening-soon page. Signed in: the buttons become "Your account". |
| `/sign-up` | signed out | Email and display name. Always ends on `/check-email`. |
| `/check-email` | signed out | "If that address can be used, we've sent a link." Offers resend. |
| `/verify-email?token=` | anyone | Choose a password; verifies, signs in, goes to choose a handle. |
| `/sign-in` | signed out | Email and password. One message for every refusal. |
| `/forgot-password` | signed out | Email. Same answer for every address. |
| `/reset-password?token=` | anyone | New password; then sign in again (the API signs out every device). |
| `/account/profile` | signed in | Display name, bio, website, up to three links. |
| `/account/handle` | signed in | Choose or change the handle, with a live "available" check. |
| `/account/password` | signed in | Current and new password. |
| `/account/delete` | signed in | Asks for the password and a typed confirmation, then deletes. |
| anything else | anyone | A plain "page not found" with a link home. |

`/account` goes to `/account/profile`. A signed-out visitor to an account page is
sent to `/sign-in` and returned afterwards; only paths inside the store are
accepted as a return address. A signed-in visitor to a signed-out page is sent to
their account. A person with no handle yet is nudged to choose one after verifying
but can skip it.

### 8.2 The frame

- Header on ordinary pages: the MIKA Labs mark with the word "Store", and on the
  right "Sign in" and "Create an account", or the person's initials with a small
  menu (Account, Sign out). No "Browse" link until step 2 exists.
- Footer: company legal lines and links to the company site, as its footer has.
- Look: the company site's tokens and fonts copied in (navy `#0A2540`, accent
  `#635BFF`, tint `#F6F9FC`, Inter and JetBrains Mono self-hosted, pill buttons,
  1088 px container). The company site has no form styles, so inputs, labels,
  field errors, notices and the danger button are new here, built from the same
  tokens and its existing focus ring.

### 8.3 Rules across all screens

- **Validation matches the server.** Password: 10 to 128 characters, not the same
  as the email. Handle: 3 to 30 characters, lower-case letters, digits and single
  hyphens. Display name up to 60, bio up to 500, website and links `https://`
  only, link label up to 40. The server stays the judge; its field errors are
  shown beside the fields.
- **Errors** arrive as a standard problem document with a `code`. Each code maps
  to a plain sentence; unknown ones get a general "something went wrong, try
  again" with the request id so support can find it. `RATE_LIMITED` shows how long
  to wait, from the `Retry-After` header. A link that is used or expired
  (`TOKEN_INVALID`) offers a fresh one.
- **Tokens in addresses** are read once and removed from the address bar, and
  never sent anywhere but the API.
- **A session that ends** while the person is on an account page takes them to
  sign in, keeping nothing they typed in passwords.
- **The first visit to the handle page after verifying** also shows the display
  name for editing, because the accounts design notes that a name typed at
  sign-up by someone else could otherwise stay on the account.
- **Email links opened while already signed in** still work. Verifying signs the
  browser in as the verified account, replacing whatever session was there;
  resetting a password signs out every device and leads to sign in. After either,
  the store fetches the session again.
- **The "resend" button on `/check-email`** uses the address typed on the previous
  page, held in memory only. After a refresh the page asks for the address again.
- **The server's code is the authority** for error codes and response shapes
  (`ErrorCode`, the DTO records and the controllers in `mikalabs-server`); the
  typed client and the faked API in tests are written from it.
- **Deleting the account** signs the person out and lands on the home page with a
  short confirmation.

### 8.4 Hosting and release

- Repository `mikalabs-store` (new, beside the others). A check on every
  push runs the tests and the build; a push to `main` publishes to GitHub Pages
  with the custom address `store.mikalaboratories.com`.
- Every address in the table of 8.1 gets its own `index.html` at build time, as
  the company site does, so email links, bookmarks and refreshes open with a
  normal 200 answer. A `404.html` copy of the app covers every other address and
  shows the "page not found" page.
- Whether the repository is public or private is the founder's choice (section
  11). The company site's repository is public; GitHub Pages on a private
  repository needs a paid GitHub plan. If it is public, the mockups and this
  document are public with it, and nothing secret may ever be committed (nothing
  secret is needed: the API address is public).
- The API address is a build setting: production `https://api.mikalaboratories.com`,
  local `http://localhost:8080`.
- Because the host cannot send headers, the page itself carries a content security
  policy and a no-referrer policy in `<meta>` tags: scripts and styles from the
  store only, connections to the API only, no framing where the tag allows it.

## 9. Testing

- Component and flow tests with a faked API cover every page: the happy path, each
  error code the page can meet, the CSRF refresh after sign-in and sign-out, the
  signed-in and signed-out redirects, and the return-address rule.
- Accessibility checks run in the tests (labels, roles, focus order).
- One walk-through by hand against the real server running locally, and one
  against production after release, using a real mailbox.

## 10. Left to the builder

File layout; how state is held; the testing libraries; exact component names; the
wording of every sentence (within section 7's tone); the phone breakpoints; how
the initials circle picks its letters.

## 11. What the founder needs to do

- Say yes to creating the GitHub repository `mikalabs-store`, and choose public
  (like the company site; free hosting) or private (needs a paid GitHub plan for
  Pages).
- Add one DNS record at Squarespace for `store` (the builder gives the exact
  values) and switch on GitHub Pages for the repository.
- Approve the final wording of the home page before it goes live.

None of these block building and testing locally.

## 12. Calls made by the designer, for the founder to check

- **TypeScript**, though the company site is plain JavaScript: the store talks to
  an API with a strict contract, and typed requests catch mistakes early.
- **The public profile page waits for step 2.** The server today lets only the
  company site read public profiles from a browser; the one-line server setting
  that adds the store rides along with step 2.
- **No "Browse" link and no mention of prices** until there is something to browse.
- **Provider sign-in buttons are not drawn at all** while the API reports none.
- **Approach 1** (static app, own repository) as section 6 explains.
