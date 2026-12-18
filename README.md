# Inventive Sports & Performing Arts

React/Vite/TypeScript public site and admin SPA + Laravel 12 REST API + MySQL.

## Status

The React and Laravel project includes Shop and Events, with admin publishing, enquiry and registration workflows. The public modules start with empty listings until administrators publish approved records. See [test results](docs/TEST-RESULTS.md) for completed checks and [deployment](docs/DEPLOYMENT.md) for production setup.

## Local prerequisites

- PHP 8.2+ with Laravel-required extensions (including mbstring, DOM/XML, cURL, PDO MySQL, OpenSSL, fileinfo, tokenizer), Composer 2; SQLite PDO for feature tests.
- Node 20.19+ or 22 LTS, npm; MySQL 8+.
- Use **localhost** consistently for both browser URLs (do not mix 127.0.0.1 with localhost).

## 1. MySQL

Create an empty `inventive_sports` database in MySQL using your local database administrator. For example:

```sql
CREATE DATABASE inventive_sports CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Create a dedicated database user and grant it access to this database. Never expose MySQL directly to the internet.

## 2. Laravel backend (terminal 1)

```powershell
cd backend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
composer install
php artisan key:generate
```

Edit `.env`: set `DB_USERNAME`, `DB_PASSWORD`, a real `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters. `ADMIN_PASSWORD` is not provided and is never sent to React. For mail, set SMTP values and `BOOKING_NOTIFICATION_EMAIL`; default mail driver only logs notifications. Then:

```powershell
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=localhost --port=8000
```

If using Windows without symlink privileges, enable Developer Mode or run `storage:link` with appropriate privileges. Check `http://localhost:8000/api/sports/categories` (3 categories, 10 programmes on a fresh seed).

After the initial admin is created, remove `ADMIN_PASSWORD` from the environment and protect the `.env` file. The seeder does not overwrite an existing admin or existing seeded content. There is no public admin registration.

## 3. React frontend (terminal 2)

```powershell
cd frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev -- --host localhost
```

- Public website: `http://localhost:5173`
- Admin dashboard: `http://localhost:5173/admin`
- API health: `http://localhost:8000/up`

macOS/Linux: use `cp .env.example .env` instead of `Copy-Item`.

## 4. Tests and build

```powershell
# from backend
php artisan test
# from frontend
npm run build
```

For an existing installation, run `php artisan migrate` before deploying the new frontend. The additive migration preserves existing data. Use `npm run build -- --configLoader runner` if your Windows environment prevents the default Vite config loader from reading the workspace.

Run the deployment acceptance checks in `docs/TEST-RESULTS.md`. Import `docs/Inventive-Sports.postman_collection.json` into Postman. For admin calls, use its cookie jar and a matching Origin header: retrieve CSRF first, then authenticate with your locally configured credentials. Do not commit credentials or Postman cookie exports.

## Preview and packaging

Open `artifacts/inventive-sports-preview.html` in a browser for a standalone responsive preview. It embeds the video, stills, fonts and logo. Booking, cart enquiries, registrations and administration require the connected application. After a fresh frontend build, run `node scripts/standalone-preview.mjs` from `frontend` to regenerate it.

The source ZIP contains the application, lockfiles, docs and previews. Install dependencies using the supplied lockfiles. Local environment files, credentials, databases and runtime data are excluded.

## Manage the new modules

School Programmes is paused on the public site by default. Set `SCHOOL_PROGRAMMES_ENABLED=true` in Laravel and refresh its configuration cache to restore the page, footer and Contact links, and sitemap entry. Existing school submissions remain available to administrators and the school enquiry API remains available to existing integrations.

Shop is paused by default. Set `SHOP_ENABLED=true` in the Laravel environment and refresh the configuration cache to restore the public pages and admin tools. The existing Shop tables and records persist while it is paused.

- **Shop Management** includes category and product CRUD, optional gallery images and order enquiries. Set a verified price in INR, stock quantity and publish status. Mark products as Featured to show them on Home. Enquiries preserve server-side quantities and prices as submitted. They do not collect payment or reserve stock.
- **Events Management** includes category and event CRUD, banner and gallery uploads, and participant status updates and CSV export. Enter event times in India Standard Time. Upcoming and Past Events are derived from end time. Registration requires a published event, the open switch and a start time in the future. Use the Event ID filter to export an individual event.
- Upload images via the existing authenticated media uploader. Product and event images can also be linked via HTTPS. Use the separate Product Images and Event Gallery Images screens for additional images.

## About page administration

Open **About Management → About page content** in the admin dashboard. Filter by section to edit copy, leadership, coaches, facilities and journey steps. Set display order within each section and publish approved records. Use the existing media uploader for portraits and photography. Manage the dedicated Gallery from **About Management → Gallery media**. Use the existing media uploader for JPG, PNG, WebP or MP4, then add a caption and choose a category. Confirm publication permission for identifiable students before publishing a new item.

The foundation story is intentionally undated while the academy clarifies the relationship between 2010 and 2018. The student journey is labelled as a proposed model. Confirm both and approve the source portraits before public deployment. Coach biographies appear only for profiles with supplied text.

## Page content and SEO

The Website Content editor manages site copy and programme-specific additions. Programme overview, methodology and benefits remain on the Sports programme records. Use `programme_<slug>_skills` with semicolon-separated items and `programme_<slug>_faq` as `Question|Answer`. Static and individual routes accept optional `seo_<route>_title` and `seo_<route>_description` overrides such as `seo_sports_chess_description`. Replace route separators and hyphens with underscores and use `home` for the homepage.

Set Laravel `SITE_URL` and Vite `VITE_SITE_URL` to the same public origin. Serve Laravel's `/sitemap.xml` from that origin. See deployment documentation for the proxy route and social metadata behaviour.

## Project structure

- `frontend/src/App.tsx`: responsive navigation, public pages, forms, video, gallery.
- `frontend/src/Admin.tsx`: authenticated admin routes, dashboard, CRUD, uploads, filters and CSV.
- `frontend/src/api.ts`: Axios, credentials, CSRF, API helpers.
- `backend/app/Http/Controllers`: public and protected admin API, auth.
- `backend/database`: migrations and repeatable seed data.
- `docs/`: API contract, deployment, content provenance and test checklist.

## Client approval before publishing

- Confirm the main enquiry phone and email; the current official contact page labels the verified email as recruitment. Confirm WhatsApp is active on the same number before advertising it.
- The bundled logo is sourced from the official website. Confirm product records, prices, stock, events and publication dates with the academy. Gallery and programme photos come from the official Inventive Sports homepage. Additional academy photos can be managed from the admin dashboard.
- Confirm the editable Vision/Mission wording, programme descriptions, school offering, staff information, legal text and social profile URLs. Establishment dates conflict on the current reference site and have deliberately been omitted. No unverified metrics, testimonials or qualifications have been added.
- Confirm specific age groups, pricing, schedules and programme-specific FAQs; these were not supplied. Content fields can be edited in admin.
- Configure HTTPS, production CORS/session settings, SMTP, backups, privacy retention and server upload limits. See `docs/DEPLOYMENT.md`.

The public media catalogue is initialized by the media migrations. Keep `backend/database/media` in source packages so a fresh installation can import the original files, and use `php artisan storage:link` to expose the runtime files. Back up both the MariaDB database and `backend/storage/app/public` to retain later client uploads and replacements. The optional standalone HTML preview can be generated from the connected Laravel API with `node scripts/standalone-preview.mjs` after a frontend build.
