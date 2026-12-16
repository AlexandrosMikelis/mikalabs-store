# Store front end, step 2: browsing

Status: draft, waiting for the founder's choices (section 7) and approval. Nothing is built.

This is the second of four small steps that build the store's front end. It follows
step 1 (`2026-12-11-store-step-1-frame-and-accounts-design.md`) and section 8.8 of
the approved listings design
(`mikalabs-server/docs/superpowers/specs/2026-12-11-agent-listings-design.md`).

## 1. Intent

Step 1 gave the store a frame and accounts. Nothing in it can be looked at yet.
Step 2 lets anyone find an agent: a catalogue that can be filtered and searched, a
page for each agent, and a page for each seller. It is the first part of the store
a visitor with no account has a reason to open.

## 2. Goals

- A visitor can list approved agents, filter by category, search by words, open an
  agent and open its seller.
- Every view has an address that can be shared and reopened: the category, the
  search words and the page number are in the address.
- A visitor can report a listing.
- The pages are honest about what is not there yet: no buying, and possibly few
  agents.
- Works on phones (360 px wide) through desktops, by keyboard alone, and with a
  screen reader, as step 1 does.

## 3. Non-goals

- Buying, baskets, checkout, "get this agent". Payments and the connector are
  separate projects. The price is shown; there is nothing to press.
- Seller screens (step 3) and the reviewer page (step 4).
- Ratings, reviews, sales counts, "featured" or "popular" agents. The listings
  design rules them out.
- Filters the API does not offer (price, works with). The list endpoint filters by
  category and search words only.
- Pages that search engines can read without running the app (section 6.2).

## 4. Anti-goals

- No invented content. An empty category says it is empty; no sample agents, no
  placeholder sellers.
- No file content anywhere. The agent page shows file names and sizes, which is all
  the API returns.
- No difference between "does not exist" and "not public". A withdrawn, suspended
  or unknown agent all show the same "not found" page, as the API answers them the
  same.

## 5. Constraints

- The API for this step is designed but not live. The public endpoints arrive with
  tasks 9 and 10 of the listings build plan and sit behind a switch that is off in
  production. Until the server part is merged, this step is built against the
  shapes in that plan and a faked API in tests, as step 1 was.
- Endpoints used, all without sign-in:
  `GET /api/v1/public/listings?category=&q=&page=` (24 per page, newest approval
  first), `GET /api/v1/public/listings/{slug}`,
  `POST /api/v1/public/listings/{slug}/reports`, and the existing public profile,
  which gains the seller's listings.
- The server lets only the company site's addresses read its public area from a
  browser (`mikalabs.cors.allowed-origins`). The store's address has to be added
  before any page of this step can load data in production. Step 1's design noted
  this; it is a one-line server setting and belongs to the server's release.
- Search matches up to five words against name, tagline and tags. The store sends
  what the visitor typed and does not try to be cleverer than the server.
- Hosting is static files. An address the build does not know (`/agents/some-slug`)
  is served through the existing `404.html` fallback, which loads the app.
- Categories, "works with" values and icon names are fixed lists kept on the
  server. The store needs the same lists (section 11).
- Founder's standing rules: calm visuals, options shown before a look is settled,
  plain English copy, no fabricated content.

## 6. Approaches

### 6.1 Layout (founder's decision)

Two layouts need choosing. They are drawn at laptop width in
`docs/mockups/2026-12-16-browsing-options.html`.

**Catalogue**

| | 1A. Chips and card grid (recommended) | 1B. Side filters and rows | 1C. A shelf per category |
|---|---|---|---|
| Shows per screen | Most | Fewest | Many, when full |
| With few agents at opening | Looks fine | Looks fine | Short or missing shelves show how little there is |
| More filters later | Tight | Easy | Tight |
| On a phone | One column, unchanged | Filters fold into a button | One column, unchanged |
| Tags visible in the list | No | Yes | No |

1A is recommended: it is the company site's own grid, it is the simplest to use on a
phone, and it does not look empty with a handful of agents. 1B becomes the better
choice once there are more filters than category.

**Agent page**

| | 2A. Description left, facts panel right (recommended) | 2B. Header band, one column |
|---|---|---|
| Price while reading | Stays in view | Scrolls away |
| Where "buy" goes later | In the panel, no redesign | Needs repeating at the bottom |
| On a phone | Panel moves above the description | Same as desktop |

2A is recommended because the panel is where buying will go, so the page will not
need rearranging when payments arrive.

### 6.2 Search engines and link previews (designer's call)

1. **Keep the static app and the `404.html` fallback (chosen for this step).** Agent
   and seller pages load for people and can be shared. Search engines that run
   scripts can read them; link previews in chat apps show the store's general
   title, and the first response carries a "not found" status.
2. **Write a real page per agent at build time.** Proper status, titles and
   previews, but the site would need rebuilding whenever a listing is approved,
   which ties the store's release to the server's data.
3. **Render on a server.** Best for search, but adds a running service and cost.

Option 1 is enough while the catalogue is small and being found through search is
not yet the way people arrive. This is recorded as a known limit, to be revisited
under roadmap track F (reaching people).

## 7. What the founder needs to decide

1. **Catalogue layout:** 1A, 1B or 1C.
2. **Agent page layout:** 2A or 2B.
3. **The home page once agents exist.** Either (a) the home page keeps a short
   introduction and shows the newest agents beneath it, with the full catalogue at
   `/agents`; or (b) the home page becomes the catalogue. (a) is recommended: it
   leaves room to say what the store is to someone who has never seen it.
4. **What stands in place of "buy".** Recommended: the price, and a quiet line
   "Buying opens soon" with no button to press. The alternative is to show nothing
   but the price.

## 8. What gets built

### 8.1 Pages

| Address | Who | What it does |
|---|---|---|
| `/agents` | anyone | The catalogue. Reads `category`, `q` and `page` from the address. |
| `/agents/{slug}` | anyone | One agent. |
| `/u/{handle}` | anyone | A seller: display name, bio, website, links, and their agents. |
| `/` | anyone | As decided in section 7, point 3. |

The header gains a "Browse" link to `/agents`. The account menu gains "Your public
page" for a person who has a handle.

### 8.2 The catalogue

- A search box and the category list, laid out as chosen. Choosing a category or
  submitting a search changes the address and returns to page 1.
- Each agent shows its icon, name, tagline, price and seller. The whole entry is one
  link to the agent; the seller's name is not a second link inside it, so a screen
  reader hears one clear target.
- Price wording: `Free`, `€12`, `€5 / month`. Whole euros drop the decimals;
  otherwise two decimals.
- "Previous" and "Next" with "Page 2 of 7". No endless scrolling, so the address
  always names what is on screen.
- Empty results: "No agents match" with a link that clears the search. An empty
  store: "No agents yet", and an invitation to create an account. Never a sample.
- While loading: the frame stays still and entries appear in place; nothing jumps.

### 8.3 The agent page

- Name, tagline, icon, category, tags, description, works with, version label and
  the date it was approved, price, seller, and the names and sizes of the files.
- The description is shown as plain text with its line breaks kept. It is never
  interpreted as HTML or Markdown, because it is written by sellers.
- The seller's name and initials link to `/u/{handle}`.
- "Report it" opens a short form: a reason from the API's list (copyright, harmful,
  misleading, spam, other) and an optional note of up to 1,000 characters. Reports
  are anonymous. After sending: "Thank you. We will look at it." A rate-limit
  answer shows how long to wait, as elsewhere in the store.
- Not found, withdrawn and suspended all show the store's "page not found" with a
  link to the catalogue.

### 8.4 The seller page

- The public profile as the API returns it, with initials in a circle (no pictures,
  as in step 1), followed by the seller's agents in the catalogue's layout.
- A seller with no public agents shows the profile and "No agents yet".
- A handle that does not exist, or an account that is not public, shows "page not
  found".

### 8.5 Rules across these screens

- Step 1's rules hold: errors map from the API's `code` to a plain sentence, the
  server is the judge, and the typed client is written from the server's code.
- These pages never read the session to decide what to show. A signed-in person
  sees the same catalogue as a visitor.
- Links to a seller's website and their other links open in a new tab with
  `rel="noopener noreferrer nofollow"`, and only `https://` addresses are made
  into links.

## 9. Testing

- Each page against a faked API: filled, empty, loading, failing, rate-limited.
- The address drives the view: opening `/agents?category=…&q=…&page=2` shows that
  exact state, and using the controls changes the address.
- A description containing HTML and Markdown characters is shown as typed.
- The price wording for free, one-time and monthly, with and without cents.
- The automated accessibility check used in step 1 on every new page, plus keyboard
  paths: search, change category, page forward, open an agent, send a report.
- The build's route list and its matching test are extended for `/agents`.
- Before release: checked by hand against the server's `local` profile with real
  listings, at 360 px and at desktop width.

## 10. Order of work

1. Typed client and faked API for the three endpoints and the extended profile.
2. Catalogue page.
3. Agent page and report form.
4. Seller page.
5. Home page change and header link.
6. Shown to the founder locally; released only after the server allows the store's
   address on its public area and its listings switch is on in production.

## 11. Left to the builder

- Where the store gets the category list from. The API does not serve it today.
  Either copy the five names (and keep a test that names them), or ask for a small
  public endpoint on the server. The second is better once the list changes.
- How the icon names map to drawings: the company site's icon set is the source.
- Loading placeholders and exact spacing.

## 12. Calls made by the designer, for the founder to check

- No filters beyond category and search, because the API has none.
- Paged, not endless, lists.
- Descriptions are plain text, never formatted.
- The catalogue lives at `/agents` and agents at `/agents/{slug}`.
- Search engines and link previews are left as they are for this step (6.2).
- The release of this step waits for the server's listings switch.
