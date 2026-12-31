# The Dark Ages Chronicle

Public site: https://yavin-dark-ages-chronicle.vercel.app/ (Vercel publishes `main`).

The pieces are **not** in this repository. They live in the `yavin-journals` Supabase database and are written, edited and published from the private desk (repo `journals-desk`). Do not add pieces here as HTML files.

- `api/_front.html` front page text and layout; the list of pieces is filled in
- `api/_piece.html` layout of a piece
- `api/front.js`, `api/piece.js` read published records and fill the layouts
- `dac.css`, `site.css` the look

Vercel settings needed: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (public, read-only).
