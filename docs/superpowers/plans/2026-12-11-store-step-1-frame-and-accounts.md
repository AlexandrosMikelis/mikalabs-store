# Store Step 1 (Frame and Accounts) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static site for `store.mikalaboratories.com`, in the company site's look, where a person can sign up, verify, sign in, recover a password and manage profile, handle, password and account deletion against the live accounts API.

**Architecture:** A React single-page app built by Vite. One small API layer owns credentials, the CSRF header and error parsing; a session provider owns "who is signed in"; pages are thin forms over those two. A post-build script writes one `index.html` per fixed address plus `404.html` for GitHub Pages.

**Tech Stack:** TypeScript (strict), React, React Router, Vite, Vitest, Testing Library, MSW, an axe matcher for Vitest, ESLint. All on their latest GA versions at build time; Node current LTS.

**Spec:** `docs/superpowers/specs/2026-12-11-store-step-1-frame-and-accounts-design.md`. Read it first; this plan argues from it.

## Global Constraints

- Work on branch `feature/step-1-accounts` (create from `main`). Do not push, and do not create the GitHub repository; both wait for the founder's word.
- Commit messages: an imperative sentence plus a prose body. No AI attribution lines of any kind.
- The repository is public: never commit a secret, a real email address or a real person's name. Test data uses `name@example.test`.
- No `localStorage`, `sessionStorage`, cookies set by script, or IndexedDB. Sign-in state and the CSRF token live in memory only.
- No third-party scripts, fonts, analytics or trackers. Fonts are self-hosted copies from `../mikalabs-webapp/public/fonts/`.
- No invented content: no sample agents, ratings, counts or testimonials. No "Browse" link, no prices, no provider sign-in buttons.
- Never reveal whether an email has an account: sign-up, resend and forgot-password always show the same outcome; sign-in shows one message for every refusal.
- Every request uses `credentials: 'include'`. Every POST, PUT and DELETE sends `X-CSRF-TOKEN`.
- Dev server on port **5174**. API base from `VITE_API_BASE_URL`: `http://localhost:8080` in `.env.development`, `https://api.mikalaboratories.com` in `.env.production`.
- The server's code is the authority for shapes and codes: `../mikalabs-server` (`ApiPaths`, `mikalabs-dto/.../dto/account/*`, `AccountAuthController`, `AccountMeController`, `ErrorCode`, `ProblemDetailFactory`, `PasswordPolicy`, `SlugValidator`). Read it when a shape is in doubt; change nothing there.
- Look, verbatim from the company site (`../mikalabs-webapp/src/styles.css`): `--navy:#0A2540; --ink:#1A1F36; --text:#425466; --soft:#5E6D82; --line:#E3E8EE; --tint:#F6F9FC; --accent:#635BFF`; error `#B42318` on `#FEF3F2` border `#FECDCA`; success `#127A4B` on `#DDF7EA`; body Inter 17px/1.6; container `max-width:1088px`; buttons are pills (`border-radius:999px`, 13px 24px, weight 600); inputs radius 10px; focus `outline:2px solid var(--accent); outline-offset:3px`; input focus `border-color:var(--accent); box-shadow:0 0 0 3px rgba(99,91,255,.15)`.
- Validation values, verbatim: password 10 to 128 characters and not equal to the email; handle 3 to 30, `^[a-z0-9]+(?:-[a-z0-9]+)*$`; display name 1 to 60; bio up to 500; website and link URL `https://` only, up to 300; link label up to 40; at most 3 links; email up to 254.
- Copy: plain English, short direct sentences, sentence case, no hype. Works from 360 px wide, by keyboard alone, with visible focus; honours `prefers-reduced-motion`.

**Commands:** `npm run dev` (port 5174) · `npm test` (Vitest, run once) · `npm run lint` · `npm run typecheck` · `npm run build` (Vite build then `scripts/postbuild.mjs`).

## File Structure

```
index.html                    meta CSP + referrer policy, font stylesheet link
public/fonts/…  public/favicon.svg  public/CNAME
scripts/postbuild.mjs         per-route index.html + 404.html
src/main.tsx  src/App.tsx     providers + route table
src/routes.ts                 PATHS constants + STATIC_ROUTES list (shared with postbuild)
src/api/types.ts  http.ts  account.ts
src/session/SessionProvider.tsx  guards.tsx  returnPath.ts
src/ui/Button.tsx Field.tsx Notice.tsx Initials.tsx messages.ts  ui.css tokens.css
src/layout/SiteLayout.tsx Header.tsx Footer.tsx AuthLayout.tsx AccountLayout.tsx
src/pages/Home.tsx NotFound.tsx
src/pages/auth/SignUp.tsx CheckEmail.tsx VerifyEmail.tsx SignIn.tsx ForgotPassword.tsx ResetPassword.tsx
src/pages/account/Profile.tsx Handle.tsx Password.tsx DeleteAccount.tsx
src/test/server.ts handlers.ts render.tsx    MSW server, default handlers, renderApp(path, opts)
.github/workflows/ci.yml  deploy.yml
```

Tests sit beside the file they test as `*.test.ts(x)`.

## Review Focus

Things the spec does not spell out that a real person will do. Each is pinned by a test in the task named.

1. **Double-clicking a submit button.** Expected: one request; the button is disabled and says it is working until the answer arrives. (Task 4, in `Button`/form helper; asserted again in Task 6)
2. **The API cannot be reached** (offline, server down). Expected: a plain "can't reach the store right now" notice, the typed values (except passwords) still in the form, nothing thrown to a blank page. (Task 2 maps it; Task 6 asserts it on sign-up)
3. **A write fails because the CSRF token went stale** (tab left open, signed in from another tab). Expected: the store fetches the session once, retries the write once, and only then shows an error. (Task 2)
4. **Emails and handles typed loosely:** leading or trailing spaces, capitals in a handle. Expected: email trimmed before sending; handle lower-cased as typed. (Tasks 6 and 10)
5. **An email link with no token, opened twice, or expired.** Expected: one calm "this link is no longer valid" screen that offers a fresh link, never an empty form that fails on submit. (Tasks 7 and 8)

---

### Task 1: Project scaffold, tokens and checks

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `.env.development`, `.env.production`, `src/main.tsx`, `src/App.tsx`, `src/ui/tokens.css`, `src/test/setup.ts`, `public/fonts/*` (copied), `public/favicon.svg` (copied), `.github/workflows/ci.yml`, `README.md`. Test: `src/App.test.tsx`.

**Produces:** the npm scripts above; Vitest with jsdom and Testing Library configured; `tokens.css` holding the Global Constraints' values as CSS variables plus the base body styles.

- [ ] **Step 1:** Scaffold by hand (no template leftovers). Look up and pin the latest GA of each tool. `vite.config.ts`: `server.port = 5174`, `strictPort: true`.
- [ ] **Step 2:** `index.html` carries `<meta http-equiv="Content-Security-Policy">` with `default-src 'self'; connect-src 'self' %VITE_API_BASE_URL%; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'` and `<meta name="referrer" content="no-referrer">`. In dev, Vite's own client needs must still work: verify `npm run dev` loads without CSP errors in the console, and relax only for dev if needed (never in the production build).
- [ ] **Step 3: Failing test** `App.test.tsx`: `renders_theStoreName` (finds text "MIKA LABS" and "Store"). Run; expect fail. Implement a minimal `App`. Run; expect pass.
- [ ] **Step 4:** `ci.yml`: on push and pull request, Node LTS, `npm ci`, lint, typecheck, test, build.
- [ ] **Step 5:** `npm run lint && npm run typecheck && npm test && npm run build` all succeed. Commit `Scaffold the store app with the company site's tokens`.

### Task 2: API layer

**Files:** Create `src/api/types.ts`, `src/api/http.ts`, `src/api/account.ts`, `src/test/server.ts`, `src/test/handlers.ts`. Test: `src/api/http.test.ts`, `src/api/account.test.ts`.

**Produces:**

```ts
// types.ts
export type ProfileLink = { label: string; url: string };
export type Profile = { handle: string | null; displayName: string; bio: string | null; website: string | null; links: ProfileLink[] };
export type Account = { id: string; email: string; hasPassword: boolean; providers: string[]; memberSince: string; profile: Profile };
export type Session = { authenticated: boolean; account: Account | null; csrfToken: string; providers: string[] };
export type FieldError = { field: string; code: string; message: string };
export type Problem = { status: number; code: string; detail?: string; requestId?: string; errors?: FieldError[] };
export type ProfileUpdate = { displayName: string; bio: string | null; website: string | null; links: ProfileLink[] };
// http.ts
export class ApiError extends Error { readonly problem: Problem; readonly retryAfterSeconds?: number }
export const NETWORK_ERROR = 'NETWORK_ERROR';      // synthetic code, status 0, when fetch itself rejects
export function setCsrfSource(get: () => string | null, refresh: () => Promise<string>): void;
export function apiFetch<T>(method: 'GET'|'POST'|'PUT'|'DELETE', path: string, body?: unknown): Promise<T>;
// account.ts — paths under /api/v1/account
getSession(): Promise<Session>                       // GET  /session
signUp(email, displayName): Promise<void>            // POST /signup            202
resendVerification(email): Promise<void>             // POST /verify-email/resend 202
verifyEmail(token, password): Promise<Account>       // POST /verify-email
login(email, password): Promise<Account>             // POST /login
logout(): Promise<void>                              // POST /logout            204
forgotPassword(email): Promise<void>                 // POST /password/forgot   202
resetPassword(token, password): Promise<void>        // POST /password/reset    204
changePassword(currentPassword: string | null, newPassword): Promise<void>   // POST /password/change 204
getMe(): Promise<Account>                            // GET  /me
deleteMe(password: string | null): Promise<void>     // DELETE /me              204
updateProfile(p: ProfileUpdate): Promise<Profile>    // PUT  /me/profile
setHandle(handle): Promise<Profile>                  // PUT  /me/handle
isHandleAvailable(handle): Promise<boolean>          // GET  /handles/{handle}/available
```

`apiFetch` rules: base URL from `import.meta.env.VITE_API_BASE_URL`; always `credentials: 'include'`; JSON in and out; 204/202-without-body resolve to `undefined`; a non-2xx parses the problem document into `ApiError` (if the body is not JSON, code `INTERNAL_ERROR` with the status); `Retry-After` header becomes `retryAfterSeconds`; a rejected `fetch` becomes `ApiError` with code `NETWORK_ERROR`. Writes send `X-CSRF-TOKEN` from the source; if the source has none, call `refresh()` first. If a write answers 403 `ACCESS_DENIED`, call `refresh()` once and retry once; a second failure is thrown.

- [ ] **Step 1: Failing tests** (MSW, `onUnhandledRequest: 'error'`). `http.test.ts`: `get_sendsCredentials_noCsrfHeader`; `post_sendsCsrfHeader`; `post_withoutToken_refreshesFirst`; `post_403AccessDenied_refreshesAndRetriesOnce`; `post_403Twice_throwsApiError`; `problem_isParsed_withFieldErrors`; `rateLimited_carriesRetryAfterSeconds` (header `Retry-After: 42` → 42); `nonJsonError_becomesInternalError`; `fetchRejects_becomesNetworkError`; `noContent_resolvesUndefined`. `account.test.ts`: one test per function asserting method, path and body, e.g. `deleteMe_sendsDeleteWithPassword`, `isHandleAvailable_encodesHandleInPath`.
- [ ] **Step 2:** Run; expect failures. **Step 3:** Implement. **Step 4:** Run; expect pass.
- [ ] **Step 5:** Commit `Add the API layer with CSRF handling and error parsing`.

### Task 3: Session, guards and return address

**Files:** Create `src/session/SessionProvider.tsx`, `src/session/guards.tsx`, `src/session/returnPath.ts`, `src/routes.ts`, `src/test/render.tsx`. Test: `SessionProvider.test.tsx`, `guards.test.tsx`, `returnPath.test.ts`.

**Consumes:** Task 2. **Produces:**

```ts
// routes.ts
export const PATHS = { home:'/', signUp:'/sign-up', checkEmail:'/check-email', verifyEmail:'/verify-email', signIn:'/sign-in',
  forgotPassword:'/forgot-password', resetPassword:'/reset-password', account:'/account', profile:'/account/profile',
  handle:'/account/handle', password:'/account/password', deleteAccount:'/account/delete' } as const;
export const STATIC_ROUTES: string[];                 // every PATHS value except home; read by scripts/postbuild.mjs
// SessionProvider.tsx
useSession(): { status: 'loading' | 'ready' | 'unreachable'; account: Account | null; refresh(): Promise<Session>; setAccount(a: Account | null): void; confirmSignedIn(): Promise<boolean> }
// guards.tsx
<RequireAuth>   // loading → nothing but an aria-busy region; signed out → /sign-in?next=<current path+search>
<RequireAnon>   // signed in → safeReturnPath(next) ?? PATHS.profile
// returnPath.ts
safeReturnPath(next: string | null): string | null   // only a path starting with a single "/", not "//", no scheme, no backslash; else null
// test/render.tsx
renderApp(path: string, opts?: { account?: Account | null }): RenderResult   // full app in a memory router with MSW session handler preset
```

The provider calls `getSession()` once on mount, wires `setCsrfSource` to its in-memory token and `refresh`, and re-reads the session when the window regains focus after 5 minutes away. A 401 is ambiguous on account pages (the API also answers 401 for a wrong current password), so the provider also offers `confirmSignedIn(): Promise<boolean>`: it calls `refresh()` and returns whether the session is still authenticated. Account pages call it on any 401; `false` means `account` is now null and the guard redirects, `true` means the page shows its own "wrong password" message.

- [ ] **Step 1: Failing tests:** `provider_loadsSessionOnce_andExposesAccount`; `provider_apiUnreachable_statusUnreachable`; `refresh_updatesCsrfTokenUsedByNextWrite`; `requireAuth_signedOut_redirectsToSignInWithNext`; `requireAnon_signedIn_goesToNextOrProfile`; `confirmSignedIn_sessionGone_clearsAccount_returnsFalse`; `confirmSignedIn_stillSignedIn_returnsTrue`; `safeReturnPath` table: `/account/handle` ok, `/account/profile?x=1` ok, `//evil.example` null, `https://evil.example` null, `/\\evil` null, `javascript:alert(1)` null, `` null.
- [ ] **Steps 2–4:** fail, implement, pass. **Step 5:** Commit `Add session state, route guards and the return-address rule`.

### Task 4: Form building blocks and messages

**Files:** Create `src/ui/Button.tsx`, `Field.tsx`, `Notice.tsx`, `Initials.tsx`, `messages.ts`, `useSubmit.ts`, `ui.css`. Test: one test file each.

**Produces:**

```tsx
<Button variant="primary"|"outline"|"danger"|"link" busy? type? />            // busy → disabled, aria-busy, label unchanged + "…" 
<TextField label name type? value onChange error? hint? autoComplete required? maxLength? />   // label bound; error in <p id> linked by aria-describedby, aria-invalid
<TextArea …same… rows? />
<Notice tone="info"|"success"|"error" title? >children</Notice>               // error tone has role="alert"
<Initials name size? />                                                       // first letters of first two words, upper-cased; "?" if empty
messageFor(e: unknown): string                                                // ApiError code → sentence; unknown → general sentence + requestId if present
fieldErrorsFrom(e: unknown): Record<string, string>                           // from problem.errors
useSubmit<T>(fn: () => Promise<T>): { submit(): Promise<T | undefined>; busy: boolean; error: unknown; clear(): void }   // ignores calls while busy
```

`messageFor` covers: `NETWORK_ERROR`, `RATE_LIMITED` (says how long to wait, rounded up to minutes when over 60 s), `UNAUTHENTICATED`, `ACCESS_DENIED`, `REAUTHENTICATION_REQUIRED`, `TOKEN_INVALID`, `HANDLE_TAKEN`, `VALIDATION_FAILED` (uses `detail` when there are no field errors, since the password rule arrives that way), `CONFLICT`, `RESOURCE_NOT_FOUND`, `INTERNAL_ERROR`, `UPSTREAM_UNAVAILABLE`, default. Pages may override a code with their own sentence.

- [ ] **Step 1: Failing tests:** `button_busy_isDisabledAndAriaBusy`; `textField_error_isLinkedAndInvalid`; `textField_passesAxe`; `notice_error_hasAlertRole`; `initials` table (`"Ada Lovelace"`→`AL`, `"ada"`→`A`, `"  "`→`?`, `"Ada B. Lovelace"`→`AB`); `messageFor_rateLimited_saysSeconds` (42 → contains "42 seconds"), `_saysMinutes` (130 → "3 minutes"); `messageFor_unknown_includesRequestId`; `useSubmit_secondCallWhileBusy_isIgnored` (fn called once).
- [ ] **Steps 2–4.** **Step 5:** Commit `Add form building blocks and plain-language error messages`.

### Task 5: The frame, home page and route table

**Files:** Create `src/layout/SiteLayout.tsx`, `Header.tsx`, `Footer.tsx`, `AuthLayout.tsx`, `src/pages/Home.tsx`, `NotFound.tsx`; modify `src/App.tsx`. Test: `Header.test.tsx`, `Home.test.tsx`, `App.routes.test.tsx`.

**Consumes:** Tasks 3, 4. **Produces:** `<SiteLayout>` (header, `<main>`, footer); `<AuthLayout title lead>` (split screen: navy panel with logo, one line, company name; form column; under 900 px the panel is a strip on top; no site header); the route table with every `PATHS` entry (pages not yet built render a temporary `<NotFound/>` and are replaced by later tasks), `/account` → `/account/profile`, `*` → `NotFound`. Each route sets `document.title` ("Sign in · MIKA Labs Store").

Header: the M/L mark (copy the inline SVG from `../mikalabs-webapp/src/components/Layout.jsx`) + "MIKA LABS" + "Store" linking home. Signed out: "Sign in" (link) and "Create an account" (pill). Signed in: an `Initials` button opening a menu with "Account" and "Sign out" (menu: `aria-expanded`, closes on Escape, outside click and route change). Sign out calls `logout()`, then `refresh()`, then goes home. Footer: the company legal lines and links as in the company site's footer, pointing at `https://mikalaboratories.com/…`.

Home (placeholder wording; the founder approves final copy before release): eyebrow "MIKA Labs Store"; heading "Opening soon."; two or three sentences saying the store will carry AI agents from MIKA Labs and from independent sellers and that an account can be created now; buttons "Create an account" and "Sign in". Signed in: one button, "Your account". No date, no numbers.

- [ ] **Step 1: Failing tests:** `header_signedOut_showsSignInAndCreate`; `header_signedIn_showsInitialsMenu_withAccountAndSignOut`; `header_signOut_callsLogout_refreshes_goesHome`; `header_hasNoBrowseLink`; `home_signedOut_hasBothButtons`; `home_signedIn_hasYourAccount`; `home_passesAxe`; `routes_unknownPath_showsNotFound`; `routes_account_redirectsToProfile`; `routes_setDocumentTitle`.
- [ ] **Steps 2–4.** Also check by eye at 360, 768 and 1280 px in `npm run dev`. **Step 5:** Commit `Add the site frame, the opening-soon home page and the route table`.

### Task 6: Sign up and check your email

**Files:** Create `src/pages/auth/SignUp.tsx`, `CheckEmail.tsx`. Test beside each.

**Consumes:** `signUp`, `resendVerification`, Tasks 3–5. Both under `<RequireAnon>` and `<AuthLayout>`.

Sign up: fields Email (`type=email`, `autocomplete=email`) and Display name (`autocomplete=name`, max 60); email is trimmed before sending; on 202 navigate to `/check-email` passing the email in router state (memory only). Any `VALIDATION_FAILED` shows field errors; every other outcome that is not an error looks identical. Check email: says a link was sent if the address can be used, valid 24 hours; "Send it again" calls `resendVerification` with the remembered email and then shows "Sent, if that address can be used."; with no remembered email (refresh, direct visit) it shows an email field instead.

- [ ] **Step 1: Failing tests:** `signUp_trimsEmail_andGoesToCheckEmail`; `signUp_fieldErrors_areShownBesideFields`; `signUp_doubleClick_sendsOneRequest`; `signUp_apiUnreachable_keepsTypedValues_showsNotice`; `signUp_rateLimited_saysHowLong`; `signUp_signedIn_isRedirected`; `checkEmail_resend_usesRememberedEmail`; `checkEmail_withoutEmail_asksForIt`; `checkEmail_neverShowsWhetherAccountExists` (same text for two different handler outcomes); `signUp_passesAxe`.
- [ ] **Steps 2–4.** **Step 5:** Commit `Add sign-up and the check-your-email page`.

### Task 7: Verify email

**Files:** Create `src/pages/auth/VerifyEmail.tsx` + test.

**Consumes:** `verifyEmail`, session `refresh`/`setAccount`. Open to anyone (not under `RequireAnon`), in `<AuthLayout>`.

On mount: read `token` from the query, keep it in memory, and replace the address with `/verify-email` (no token) using history replace. No token → the "link no longer valid" state. Form: New password and Repeat password (`autocomplete=new-password`), client checks: 10 to 128, both equal. Submit → `verifyEmail(token, password)`; on success `setAccount`, `refresh()`, navigate to `/account/handle` with router state `{ welcome: true }`. `TOKEN_INVALID` → the "link no longer valid" state, which links to `/sign-up` ("Start again") and `/sign-in`. A `VALIDATION_FAILED` with only `detail` (password rule) shows that sentence under the password field.

- [ ] **Step 1: Failing tests:** `verify_removesTokenFromAddress`; `verify_noToken_showsLinkInvalid`; `verify_shortPassword_isRefusedBeforeSending`; `verify_mismatch_isRefusedBeforeSending`; `verify_success_signsIn_refreshesSession_goesToHandleWithWelcome`; `verify_tokenInvalid_showsLinkInvalidWithWaysForward`; `verify_passwordRuleFromServer_isShownUnderField`; `verify_whileSignedInAsSomeoneElse_stillWorks`.
- [ ] **Steps 2–4.** **Step 5:** Commit `Add email verification with password choice`.

### Task 8: Sign in, forgot password and reset password

**Files:** Create `src/pages/auth/SignIn.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx` + tests.

Sign in (`RequireAnon`): Email, Password (`autocomplete=current-password`), links "Forgot password?" and "Create an account". Success: `setAccount`, `refresh()`, go to `safeReturnPath(next) ?? PATHS.profile`. Every 401 shows one sentence: "That email and password don't match, or the account is temporarily locked. Try again in a few minutes or reset your password." The password field is cleared on failure; the email stays.
Forgot password (`RequireAnon`): Email → always "If that address has an account, we've sent a link. It works for 1 hour."
Reset password (anyone): token handling exactly as Task 7; New and Repeat password; success → if a session exists it is gone server-side, so `refresh()`, then `/sign-in` with a success notice "Password changed. Sign in with the new one."; `TOKEN_INVALID` → "link no longer valid" with a link to `/forgot-password`.

- [ ] **Step 1: Failing tests:** `signIn_success_goesToNextWhenSafe`; `signIn_unsafeNext_goesToProfile`; `signIn_401_showsTheOneMessage_clearsPassword_keepsEmail`; `signIn_rateLimited_saysHowLong`; `signIn_refreshesCsrfBeforeNextWrite`; `forgot_sameMessageForAnyOutcome`; `reset_removesTokenFromAddress`; `reset_noToken_showsLinkInvalid`; `reset_success_goesToSignInWithNotice`; `reset_tokenInvalid_offersNewLink`; `signIn_passesAxe`.
- [ ] **Steps 2–4.** **Step 5:** Commit `Add sign-in, forgot password and password reset`.

### Task 9: Account area and profile

**Files:** Create `src/layout/AccountLayout.tsx`, `src/pages/account/Profile.tsx` + tests.

`AccountLayout` (inside `SiteLayout`, under `RequireAuth`): left menu `nav aria-label="Account"` with Profile, Handle, Password, Delete account (the last in the error colour), the current one marked `aria-current="page"`; above the menu the `Initials` circle and the email. Under 900 px the menu is a horizontal row above the content. No "Your agents" or "Payouts" entries.

Profile: Display name (required, max 60), Bio (textarea, max 500, live count), Website (optional, must start `https://`), Links: up to 3 rows of Label (max 40) and URL (`https://`), "Add a link" hidden at 3, "Remove" per row; empty rows are dropped before sending; empty bio/website are sent as `null`. Save → `updateProfile`, then `setAccount` with the returned profile and a success notice "Saved." that is announced (`role="status"`). The form is pre-filled from `account.profile`; Save is disabled until something changes.

- [ ] **Step 1: Failing tests:** `accountLayout_marksCurrentItem`; `accountLayout_signedOut_redirectsToSignInWithNext`; `accountLayout_hasNoSellerEntries`; `profile_prefillsFromAccount`; `profile_save_sendsNullForEmptyBioAndWebsite_dropsEmptyLinkRows`; `profile_httpWebsite_isRefusedBeforeSending`; `profile_fourthLink_cannotBeAdded`; `profile_serverFieldErrors_areShown` (e.g. field `links[1].url`); `profile_saved_updatesHeaderInitials`; `profile_sessionExpired_goesToSignIn`; `profile_passesAxe`.
- [ ] **Steps 2–4.** **Step 5:** Commit `Add the account area and the profile page`.

### Task 10: Handle, password and delete account

**Files:** Create `src/pages/account/Handle.tsx`, `Password.tsx`, `DeleteAccount.tsx`, `src/pages/account/useHandleAvailability.ts` + tests.

Handle: one field, lower-cased as typed, with the hint "3 to 30 characters: letters, numbers and single hyphens." and a preview line `store.mikalaboratories.com/u/<handle>` (text, not a link; the page arrives in step 2). `useHandleAvailability(handle)` → `'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'unknown'`: checks the pattern locally first, waits 400 ms after the last keystroke, ignores answers that arrive for an older value, treats the person's current handle as `idle`, and on error or `RATE_LIMITED` returns `unknown` (the Save button still works; the server decides). Save → `setHandle`; `HANDLE_TAKEN` → "That handle is taken or reserved." With router state `welcome` (first visit after verifying): a welcome line, the Display name field shown above the handle and saved with `updateProfile` if changed, and a "Skip for now" link to `/account/profile`.
Password: Current password (shown only when `account.hasPassword`), New, Repeat; success notice "Password changed. Your other devices were signed out."; 401 → "The current password is wrong." under that field; `REAUTHENTICATION_REQUIRED` → a notice asking the person to sign out and in again, then retry.
Delete account: explains it is permanent; Password field (when `hasPassword`) and a field that must contain the word `delete`; the danger button stays disabled until it does. Success: `setAccount(null)`, `refresh()`, home with the notice "Your account was deleted." 401 → "The password is wrong."

- [ ] **Step 1: Failing tests:** `handle_typedUppercase_isLowercased`; `availability_badPattern_isInvalid_withoutCallingApi`; `availability_waits400ms_thenChecks` (fake timers); `availability_olderAnswerArrivingLate_isIgnored`; `availability_error_isUnknown_andSaveStillWorks`; `handle_taken_showsTakenOrReserved`; `handle_welcome_showsNameField_andSkip`; `handle_welcome_savesChangedName`; `password_withoutExistingPassword_hidesCurrentField`; `password_wrongCurrent_showsFieldError`; `password_success_showsNotice_andClearsFields`; `delete_buttonDisabledUntilWordTyped`; `delete_success_signsOut_goesHomeWithNotice`; `delete_wrongPassword_showsError`; `delete_passesAxe`.
- [ ] **Steps 2–4.** **Step 5:** Commit `Add handle, password and delete-account pages`.

### Task 11: Static build, release workflow and walk-through

**Files:** Create `scripts/postbuild.mjs`, `public/CNAME` (`store.mikalaboratories.com`), `.github/workflows/deploy.yml`; modify `package.json` (build script), `README.md`. Test: `scripts/postbuild.test.mjs` (Vitest, runs the function on a temp folder).

**Produces:** `writeStaticRoutes(distDir: string, routes: string[]): void` — copies `dist/index.html` to `dist/<route>/index.html` for every `STATIC_ROUTES` entry and to `dist/404.html`. `deploy.yml`: on push to `main`, same checks as CI, then the GitHub Pages upload and deploy actions (latest majors), `permissions: pages: write, id-token: write`, concurrency group `pages`. README: what the store is, the commands, how it talks to the API (port 5174, the two env files), and the release steps.

- [ ] **Step 1: Failing test:** `postbuild_writesIndexForEveryRoute_and404` (asserts `dist/sign-in/index.html`, `dist/verify-email/index.html`, `dist/account/profile/index.html`, `dist/404.html` exist and equal `index.html`). **Steps 2–4.**
- [ ] **Step 5:** `npm run build`, then `npx vite preview --port 5174` and open `/sign-in`, `/verify-email?token=x`, `/account/profile` and `/nope` directly: each renders the right page. Confirm in the built `index.html` that the CSP `connect-src` names `https://api.mikalaboratories.com` and nothing else external, and `grep -rE "localStorage|sessionStorage" src` prints nothing.
- [ ] **Step 6: Walk-through against the real server, locally.** Needs `mikalabs-server` running with the `local` profile (Docker for its database and mail catcher). Sign up, open the mail, verify, choose a handle, edit the profile, sign out, sign in, forgot and reset, change password, delete. If Docker is not available, record this step as NOT DONE in the hand-back; do not claim it.
- [ ] **Step 7:** Commit `Build one page per address and add the release workflow`. Hand back: commit list, test counts, what was and was not walked through. **FOUNDER STEPS, not done by the builder:** create the public GitHub repository and push; switch on Pages; add the `store` DNS record; approve the home page wording; then the production walk-through with a real mailbox.
