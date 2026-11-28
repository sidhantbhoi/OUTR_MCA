# Deployment & SEO guide (Task 8)

Do the steps in order. Everything is free. Tick each box as you go.

## 0. Before you deploy
- [ ] In Supabase SQL Editor, run **`supabase/phase4_migration.sql`** once (adds Programme, Downloads, Events, Gallery and user management).
      Expect "Success. No rows returned". Safe to re-run.
- [ ] (Optional) run `supabase/sample_courses.sql` once to fill the Programme page with a SAMPLE subject list.
      These are placeholders, not the official syllabus: replace them in Admin -> Programme subjects.
- [ ] Open the site locally (VS Code Live Server). Log in as admin and add one item in every Admin section.
- [ ] Replace placeholder faculty, placement and notice content with real, verified data.
- [ ] Run `python tools/audit.py` -> it should end with "Total issues: 0".

## 1. Verify the security rules (2 minutes, important)
Log in as a normal **student** account, open the browser console (F12) on any page and run:
```js
await sb.rpc('set_user_role', { target: (await sb.auth.getUser()).data.user.id, new_role: 'admin' })
```
You must get an error (not allowed). Then check that a student cannot read other users:
```js
(await sb.from('profiles').select('*')).data.length   // must be 1 (only yourself)
```
Both results prove the database rules, not just the buttons, protect your data.

## 2. Put the code on GitHub
1. Create a GitHub repository (e.g. `mca-website`).
2. Upload this whole folder (or `git init`, `git add .`, `git commit -m "MCA website"`, `git push`).
3. `config.js` contains only the public anon key, which is safe. Never commit the `service_role` key.

## 3. Publish on Cloudflare Pages
1. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> choose the repo.
2. Framework preset: **None**. Build command: **(empty)**. Build output directory: **/** (project root). Deploy.
3. You get an address like `https://mca-outr.pages.dev` with HTTPS. This is your live website.
4. Optional: Custom domains -> add your own domain (HTTPS stays automatic).

## 4. Put your real address into the pages
The pages contain the placeholder `https://your-domain.com` in canonical links, social-sharing tags, `sitemap.xml` and `robots.txt`.
Replace it everywhere with one command from the project folder:
```
python tools/set_domain.py https://mca-outr.pages.dev
```
No Python? In VS Code press Ctrl+Shift+H, search `https://your-domain.com`, replace with your address (no trailing slash), Replace All.
Then `git add . && git commit -m "set domain" && git push`.

## 5. Tell Supabase about your live address (login and password reset depend on this)
Supabase -> Authentication -> URL Configuration:
- **Site URL**: `https://mca-outr.pages.dev` (your address)
- **Redirect URLs** (add each):
  - `https://mca-outr.pages.dev/reset-password.html`
  - `https://mca-outr.pages.dev/**`
  - `http://127.0.0.1:5500/**` (Live Server, for local testing)

## 6. Test the live site
- [ ] Register a new account, confirm by email, log in, log out.
- [ ] Login page -> "Reset it by email" -> check the email arrives -> open the link -> set a new password -> log in with it.
- [ ] Admin: publish a notice, add a download (upload a PDF), add an event and a gallery photo; confirm each shows on the public pages.
- [ ] Open a wrong address such as `/abc` -> the custom 404 page appears.
- [ ] Check a page on your phone (dark mode too).

## 7. Basic SEO (what the assignment asks for)
Already built into every page: unique title and description, one `<h1>`, image alt text, canonical link, Open Graph and Twitter
tags, favicon, `sitemap.xml`, `robots.txt`, structured data on the home page, mobile-responsive layout, HTTPS (Cloudflare).
You still need to register the site with the search engines:
1. **Google Search Console** (search.google.com/search-console) -> Add property -> *URL prefix* -> your address.
   Verify with the **HTML tag** method: paste the `<meta name="google-site-verification" ...>` line inside `<head>` of `index.html`, push, then click Verify.
2. Sitemaps -> add `sitemap.xml` -> Submit. Then URL Inspection -> paste your home URL -> **Request indexing**.
3. **Bing Webmaster Tools** (bing.com/webmasters) -> *Import from Google Search Console*.
4. Ask the department / college to link to your site from the official OUTR page (links from trusted sites help ranking most).
5. Indexing takes a few days. Screenshot the Search Console "Sitemaps: Success" status and the Coverage/Pages report for your report.

### Lighthouse (for your report)
Chrome -> open your live site -> F12 -> **Lighthouse** tab -> check Performance, Accessibility, Best practices, SEO -> *Analyze page load*.
Or use pagespeed.web.dev. Reference scores I measured locally on the home page: SEO 100, Accessibility 95, Best practices 96,
Performance about 76 (slower because the test machine was throttled; your live score is usually higher on Cloudflare's CDN).
Known remaining accessibility notes: some small orange text on white and grey text on light grey are below the strict contrast ratio.
That is a brand-colour decision; darken `--orange` / `--muted` in `base.css` if you want a perfect score.

## 8. Keep the free Supabase project awake
Free projects pause after about a week with no activity, which would make the site look empty/broken.
1. GitHub repo -> Settings -> Secrets and variables -> Actions -> add **SUPABASE_URL** and **SUPABASE_ANON_KEY**.
2. The included `.github/workflows/keepalive.yml` then pings the database every 3 days. Test it once from the Actions tab (Run workflow).
3. GitHub stops scheduled jobs after 60 days with no repository activity, so push any small change now and then.
4. Also export your tables as CSV from Supabase regularly (free plan has no downloadable backups).

## Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| New pages show "Could not load..." | `phase4_migration.sql` not run yet, or Supabase project is paused (resume it in the dashboard) |
| Admin shows "...schema cache..." | Run the SQL script named in the message, then reload |
| Reset email link says invalid/expired | The link was already used or is old; request a new one. Also check the Redirect URLs in step 5 |
| No reset email arrives | Check spam; Gmail SMTP daily limit; Supabase email rate limit |
| Users list shows only you | `phase4_migration.sql` not run (the admin-read policy is missing) |
| Social preview shows no image | Run `set_domain.py` (the og:image address must be real), then re-share |
