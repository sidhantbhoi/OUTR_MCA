# Department of MCA - OUTR Bhubaneswar Website

## Folder map (what to edit for what)
```
index.html ... login.html, dashboard.html, admin.html  <- the 10 pages (GENERATED - see "Editing" below)
assets/css/base.css          <- your ORIGINAL design (colours in :root)
assets/css/enhancements.css  <- glow, shadows, ticker, slider polish
assets/js/data.js            <- notices, slider text, search index  (edit content here)
assets/js/main.js            <- shared behaviour (slider, ticker, search...)
assets/js/config.js          <- YOUR Supabase keys
assets/js/auth.js, content.js, dashboard.js, supabase-client.js <- Phase 2 backend code
assets/images/               <- put logo_outr.png, college1.jpg, college2.webp, college3.png
tools/build.py               <- builds pages from shared header/footer
supabase/schema.sql          <- Phase 2 database
```
## Editing
- Change a notice / slider text -> `assets/js/data.js`. Refresh browser. Done.
- Change header, menu or footer on ALL pages -> edit `tools/original.html` (or build.py), then run `python tools/build.py`.
- Change one page's text -> edit that .html file directly (but a later build overwrites it, so make permanent changes in build.py).
- Test locally: `python -m http.server 8000` then open http://localhost:8000

## Phase 1 - Go live (free)
1. **GitHub**: create repo `mca-website` -> upload this folder (or `git init; git add .; git commit -m "v1"; git push`).
2. **Cloudflare Pages**: dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> pick repo.
   Framework preset: **None**. Build command: *(empty)*. Output directory: **/** . Deploy.
   Every `git push` now redeploys automatically.
3. **Domain + HTTPS**: Pages project -> Custom domains -> add domain. HTTPS is automatic and free.
4. **SEO**: run `python tools/set_domain.py https://your-address` (updates every page, sitemap.xml and robots.txt),
   then submit `/sitemap.xml` in Google Search Console. Full step-by-step: see `DEPLOYMENT.md`.

## Phase 2 - Backend (Supabase) - step by step
1. **Create project**: supabase.com -> New project (pick a strong DB password, region: Mumbai/Singapore).
2. **Create tables**: SQL Editor -> New query -> paste all of `supabase/schema.sql` -> Run. Expect "Success".
3. **Add keys**: Project Settings -> API -> copy *Project URL* and *anon public* key into `assets/js/config.js`.
   (Never use the `service_role` key in the website.)
4. **Allow your site**: Authentication -> URL Configuration -> set Site URL to your Cloudflare/your domain
   (and `http://localhost:8000` or Live Server URL while testing).
5. **Email confirmation**: Authentication -> Providers -> Email. Keep "Confirm email" ON for production;
   turn it OFF while testing so registration logs you in immediately.
6. **Register** on `login.html`, then make yourself admin (SQL Editor):
   `update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_EMAIL');`
7. Log in again -> you land on `admin.html`. Publish a notice -> it appears on Notices page and in the rolling ticker.
8. Submit the Contact form -> read it in admin.html (also visible in Supabase -> Table Editor -> messages).
9. `git push` to deploy.

### How it fits together
`config.js` (keys) -> `supabase-client.js` (one connection) -> `auth.js` (login/register/contact),
`content.js` (notices from DB), `dashboard.js` (student + admin pages). Without keys the site runs in static mode.

### Security notes
- The anon key is public by design; the **RLS policies in schema.sql are what protect your data**.
- Students cannot become admin from the browser (no update policy on `profiles`).
- Text from the database is escaped before display. Contact form has a honeypot and length limits.
- Backups: Supabase free plan has no downloadable daily backups. Export from Table Editor (CSV) regularly, or upgrade.
- Free Supabase projects pause after ~1 week of no activity.

## Honest notes
- I tested the code with a simulated Supabase connection, not your live project. Follow the steps above and report any error message to me.
- Placement, faculty and notice content is placeholder; replace with verified data.

## Phase 3 notes
- Run `supabase/phase3_migration.sql` ONCE in the Supabase SQL Editor (adds attachments, faculty, placements, media storage).
- Pages in this folder were hand-edited, so DO NOT run `tools/build.py` any more - it would overwrite your edits.
- Faculty and Placements: manage them in admin.html. While a list is empty, the static cards in the HTML stay.

## Phase 4 notes (Phases A, B and C)
**New pages**: `programme.html` (semester-wise syllabus), `downloads.html`, `events.html`, `gallery.html`, `privacy.html`, `404.html`,
`forgot-password.html`, `reset-password.html`.
**New files**: `assets/css/phase4.css`, `assets/js/pages.js` (loads the new public pages), `assets/js/recovery.js` (password reset),
`supabase/phase4_migration.sql`, `supabase/sample_courses.sql` (optional placeholder subjects), `favicon.svg`,
`tools/audit.py` (SEO/accessibility/link checker), `tools/set_domain.py`, `.github/workflows/keepalive.yml`, `DEPLOYMENT.md`.
**Admin page** now also manages: programme subjects, downloads, events, gallery (multi-photo upload) and users (promote/demote admins).
**Setup**: run `supabase/phase4_migration.sql` ONCE in the Supabase SQL Editor, then follow `DEPLOYMENT.md`.
**Still do not run `tools/build.py`** - it would overwrite the hand-edited pages.
**Programme page** shows a clearly marked SAMPLE until real subjects are added in Admin. Verify subjects against the official OUTR syllabus.
