# Department of MCA - OUTR Bhubaneswar Website

Official academic website of the Department of MCA, Odisha University of Technology and Research, Bhubaneswar.

- **Live site:** https://outr-mca.pages.dev
- **Front end:** plain HTML, CSS and JavaScript (no framework, no build step)
- **Back end:** Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Hosting:** GitHub (code) + Cloudflare Pages (free hosting, HTTPS)
- **Cost:** free tiers only

The website shows content; the database stores it. Anyone can read public content. Only logged-in admins can change it.

## Folder map (what to edit for what)

```
*.html                       <- all pages (hand-edited, see "Editing")
  index, about, faculty, academics, programme, downloads, notices, events,
  gallery, placements, contact, privacy, login, forgot-password,
  reset-password, dashboard, admin, 404
_headers                     <- Cloudflare security and cache headers
sitemap.xml, robots.txt      <- SEO files (use the live domain)
favicon.svg                  <- site icon
assets/css/base.css          <- original design (colours in :root)
assets/css/enhancements.css  <- glow, shadows, ticker, slider polish
assets/css/phase4.css        <- styles for programme, downloads, events, gallery
assets/js/config.js          <- Supabase URL and public anon key
assets/js/supabase-client.js <- one shared database connection and helpers
assets/js/main.js            <- shared behaviour (slider, ticker, search, theme)
assets/js/auth.js            <- login, register, contact form, menu login button
assets/js/content.js         <- loads notices, faculty, placements
assets/js/pages.js           <- loads programme, downloads, events, gallery
assets/js/dashboard.js       <- student and admin dashboard logic
assets/js/recovery.js        <- password reset
assets/js/data.js            <- fallback content if the database is unreachable
assets/images/               <- logo, photos, og-image.png, apple-touch-icon.png
supabase/                    <- SQL scripts (see "Database setup")
tools/audit.py               <- SEO, accessibility and link checker (needs Python)
tools/set_domain.py          <- domain replacer (optional, needs Python)
.github/workflows/keepalive.yml <- keeps the free Supabase project awake
DEPLOYMENT.md                <- detailed deployment and SEO checklist
```

## Editing

- **Notices, faculty, placements, programme, downloads, events, gallery, users:** use `admin.html` while logged in as admin. No code change is needed.
- **Fallback text and search keywords:** `assets/js/data.js`.
- **Header, menu or footer:** edit every page by hand. There is no build script.
- **Colours:** edit the `:root` values at the top of `base.css`.
- **Do not use `tools/build.py`.** It has been removed because the pages are edited manually and a rebuild would overwrite them.

## Run locally

1. Open the folder in VS Code.
2. Install the **Live Server** extension, right-click `index.html`, choose **Open with Live Server**.
3. The local address is usually `http://127.0.0.1:5500`. Python is not required.

## Database setup (Supabase)

1. Create a project at supabase.com (strong DB password, nearest region such as Mumbai or Singapore).
2. In **SQL Editor**, run these scripts in order, each once. All are safe to re-run:
   - `supabase/schema.sql`
   - `supabase/phase3_migration.sql` (attachments, faculty, placements, media storage)
   - `supabase/phase4_migration.sql` (programme, downloads, events, gallery, user management)
   - `supabase/sample_courses.sql` (optional placeholder subjects; replace them in Admin, then Programme subjects)
3. In **Project Settings, API**, copy the **Project URL** and **anon public** key into `assets/js/config.js`. Never put the `service_role` key in the website or in Git.
4. In **Authentication, Providers, Email**, keep "Confirm email" ON for production.
5. For reliable confirmation and reset emails, set a custom SMTP (Gmail with an App Password). The built-in email allows only about 2 per hour.
6. Register on `login.html`, then make yourself admin in the SQL Editor:
   ```sql
   update public.profiles set role='admin'
   where id=(select id from auth.users where email='YOUR_EMAIL');
   ```
   After that, admins can promote or demote users from the admin page.

## Deploy (GitHub + Cloudflare Pages)

### First upload to GitHub (Git Bash)

Create an empty repository on github.com (leave README, .gitignore and license unchecked), then from the folder containing `index.html`:

```bash
git config --global user.name "Your Name"
git config --global user.email "your-github-email@example.com"
git init
git add .
git commit -m "Initial commit: MCA website"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Log in through the browser window when asked (GitHub does not accept account passwords in the terminal).

### Publish on Cloudflare Pages

1. Cloudflare dashboard, **Workers & Pages**, **Create**, **Pages**, **Connect to Git**, choose the repository.
2. Framework preset **None**, Build command **empty**, Build output directory **/**.
3. Deploy. Every `git push` now redeploys automatically.
4. Optional: add a custom domain under **Custom domains** (HTTPS is automatic).

### Update the site later

```bash
git pull
git add .
git commit -m "describe your change"
git push
```

## After the site is live

### 1. Replace the placeholder domain

The pages, `sitemap.xml` and `robots.txt` use `https://your-domain.com` as a placeholder. Replace it with the live address (no trailing slash). Leave `DEPLOYMENT.md` and `tools/set_domain.py` unchanged.

**Option A (browser):** open the repo, press `.` to open github.dev, press Ctrl+Shift+H, search `https://your-domain.com`, replace with `https://outr-mca.pages.dev`, dismiss the two files above, Replace All, save all (Ctrl+K then S), then Source Control, message `Set domain`, Commit and Push.

**Option B (Git Bash, no Python needed):**

```bash
git pull
sed -i 's#https://your-domain.com#https://outr-mca.pages.dev#g' *.html sitemap.xml robots.txt
grep -r "your-domain.com" *.html sitemap.xml robots.txt   # must print nothing
git add .
git commit -m "Set domain"
git push
```

Check `/sitemap.xml` and `/robots.txt` on the live site after about a minute (Ctrl+F5 if old content shows).

### 2. Tell Supabase the live address

Supabase, **Authentication, URL Configuration**:

- **Site URL:** `https://outr-mca.pages.dev`
- **Redirect URLs:**
  - `https://outr-mca.pages.dev/reset-password.html`
  - `https://outr-mca.pages.dev/**`
  - `http://127.0.0.1:5500/**` (Live Server)

Login and password reset do not work on the live site without this.

### 3. Keep Supabase awake

Free projects pause after about a week with no activity. In the GitHub repo, **Settings, Secrets and variables, Actions**, add `SUPABASE_URL` and `SUPABASE_ANON_KEY`. The workflow reads one row every 3 days. Test it from the **Actions** tab with **Run workflow**. GitHub pauses scheduled workflows after 60 days without repo activity, so push a small change now and then.

## Testing checklist

- [ ] Register, confirm by email, log in, log out.
- [ ] Forgot password: email arrives, link opens, new password works.
- [ ] Admin: add a notice, a download (PDF), an event and a gallery photo; each shows on its public page.
- [ ] A wrong address such as `/abc` shows the custom 404 page.
- [ ] Check on a phone, including dark mode.
- [ ] If Python is available, `python tools/audit.py` ends with "Total issues: 0".

### Security verification (as a normal student)

Open the browser console (F12) while logged in as a student:

```js
await sb.rpc('set_user_role', { target: (await sb.auth.getUser()).data.user.id, new_role: 'admin' })
// must return an error

(await sb.from('profiles').select('*')).data.length
// must be 1 (only yourself)
```

## SEO

Built in: unique title and description per page, one h1, image alt text, canonical links, Open Graph and Twitter tags, favicon, sitemap, robots.txt, structured data on the home page, responsive layout, HTTPS.

To do after deploy:

1. **Google Search Console:** add a URL-prefix property for `https://outr-mca.pages.dev`, verify with the HTML tag method. Paste the `<meta name="google-site-verification" ...>` line inside `<head>` of `index.html` only (for example after the `<title>` line), push, then click Verify. Keep the tag permanently.
2. Submit `sitemap.xml` under Sitemaps and use URL Inspection, then Request indexing for the home page.
3. **Bing Webmaster Tools:** import from Google Search Console.
4. **Lighthouse:** F12, Lighthouse tab, or pagespeed.web.dev.
5. Ask the department or college to link to the site from the official OUTR page.

Indexing takes a few days to two weeks.

## Security notes

- The anon key is public by design. **The Row Level Security rules in the SQL files protect your data.**
- Everyone can read public content; only admins can write it. Only admins can read or delete contact messages.
- Students cannot change their own role (no update policy on `profiles`).
- Text from the database is escaped before display; links must start with http or https.
- The contact form has a hidden spam-trap field and length limits.
- Storage bucket `media`: public read, admin-only write, 5 MB limit, PDF, JPG, PNG or WEBP only.
- Admin, dashboard and login-related pages are `noindex`.
- `_headers` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and asset caching.
- Never commit the `service_role` key or a `.env` file.

## Maintenance

- Export the Supabase tables as CSV regularly. The free plan has no downloadable backups.
- To make someone an admin, use Admin, Users, or run the SQL update shown above.
- Database changes: write a small SQL script, run it once in the SQL Editor, keep a copy in `supabase/`.

## Known limitations

- Some faculty, placement, notice and programme text is placeholder. Replace it with verified data and check subjects against the official OUTR syllabus.
- Spam protection is basic (no CAPTCHA). Cloudflare Turnstile is a free option.
- No email alert is sent when a contact message arrives.
- Gmail SMTP has a daily sending limit and suits a small department site.
- Free Supabase projects pause after about a week of no activity (the keep-alive workflow reduces this).

## Honest notes

- The code was tested with a simulated Supabase connection and locally, and is now live. Report any error message you see so it can be fixed.
- The `.pages.dev` address ranks more slowly in search than a custom domain.
