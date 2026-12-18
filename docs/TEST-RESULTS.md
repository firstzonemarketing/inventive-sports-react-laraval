# Verification results

## Build, API and migrations

| Check | Result |
| --- | --- |
| React production build | Passed TypeScript checking and Vite bundling. The Windows sandbox required `npm run build -- --configLoader runner`. Vite reported a bundle-size advisory for the approximately 721 kB JavaScript bundle (231 kB gzip). |
| Existing local database upgrade | Laravel applied the additive Shop and Events migration. The original migration remains applied and both public listing endpoints return HTTP 200 with empty datasets. |
| API feature suite | 10 passed with 84 assertions on SQLite and on isolated MariaDB 10.4.32 through Laravel's MySQL connection. Covers programme listings, existing demo/contact/school forms and admin permissions, plus Shop publication and filters, cart isolation and validation, enquiry retry and price snapshots, registration opening and closure, participant CSV, upload MIME validation, and database persistence. |

Headless Chrome passed at viewport widths of 320, 390, 768, 1024 and 1440 px without horizontal overflow. At 1440 px the form measured 420 × 423 px. At 320, 390 and 768 px the form sat below the video. The browser verified the exact nav order, About and Sports menus, programme navigation, mobile CTA scrolling, demo success reference, admin session, product and event creation through the authenticated API, cart enquiry and event registration. The standalone file played the embedded video, showed the original logo and navigated offline, with form submissions disabled.

The browser test uses an isolated local database for fixture submissions. Fixture records are absent from the distributed archive and from the running application's published listings.

## About page and scroll upgrade

- Laravel passed 12 feature tests with 104 assertions on SQLite. The new test covers authenticated About editing, draft privacy, display order, validation, deletion and gallery visibility. The About migration was applied to the configured local MySQL-compatible database and its public endpoint returned all thirteen content types. Every assigned About image returned HTTP 200.
- Headless Chrome verified the ordered About sections, sports explorer switching, hero scroll button, leadership switcher, student journey, gallery lightbox, scroll progress and back-to-top, contact navigation and return, and reduced-motion behavior. About layouts were checked at 320, 390, 768, 1024 and 1440 px.
- Production build passed TypeScript and Vite. Vite still reports the large JavaScript chunk advisory.

## Content, branding and page restructuring

- Production build passed TypeScript and Vite. The postbuild step generated route-specific HTML metadata, canonical URLs and robots sitemap discovery. Vite still reports a large JavaScript chunk advisory.
- Laravel applied the additive local migration. The feature suite passed 13 tests with 114 assertions on SQLite, including discipline-specific content, sitemap exclusions, admin access and existing enquiry submissions.
- Chrome verified dedicated routes, canonical URLs, homepage separation, admin branding and the school partnership fields. The leadership grid displays four biographies at once and moves portraits above the text on mobile. Checked 320, 390, 768, 1024 and 1440 px for horizontal overflow.
- The standalone HTML was opened offline and verified for leadership portraits and detailed programme content. The local sitemap was checked through the development URL and excludes the paused Shop.

## Homepage achievements and partners

Chrome verified the count-up animation, all ten source logos loading, hover and manual pause, reduced motion and homepage-only placement. The five counters stayed on one row at 320, 390, 768 and 1440 px. The figures match the academy-published homepage figures.

## Deployment acceptance

- Verify admin login and CSRF on the target HTTPS origin.
- Validate approved products and events before publishing, with test submissions and participant export against the production configuration.
- Verify media URL delivery, mail configuration, privacy copy, backups and retention.
- Check the target browsers and assistive technologies. Review the packaged desktop and mobile screenshots and the interactive standalone HTML.

## Database integration update

The XAMPP MariaDB connection to `inventive_sports` was verified using Laravel schema inspection and the live homepage media API. The additive migration exposes five existing achievement values and ten existing partner logos through the administration panel. The Laravel feature suite runs against isolated SQLite. Verify authenticated browser flows with the client account and MariaDB before deployment.

## Media migration verification

- Applied both media migrations to the existing XAMPP MariaDB database, `inventive_sports`. Compared SHA-256 digests for all 53 bundled originals against their Laravel Storage copies. The media catalogue also indexed four existing uploads.
- Audited all 68 current media assignments across settings and content tables. Each points to a catalogued file.
- Ran 16 Laravel feature tests with 133 assertions and a separate MariaDB media integration test with 85 assertions. The MariaDB run used an isolated transaction and cleaned up its uploaded fixtures. It covered media authorization, image and MP4 upload, MIME rejection, reads, renames, replacement, association updates, and deletion, including the guard against deleting in-use files.
- Chrome verified the homepage, About, Gallery, all three sports category pages, the programme detail images, and the past event banner in the list and detail views. The hero MP4 decoded from its API-supplied Storage URL at 1280 pixels wide. The first browser pass verified successful HTTP responses for 48 public media URLs.
- Shop remains paused in the live site. Shop product photos and gallery MP4 publication were exercised through the MariaDB REST integration test. No published gallery video was present for the browser check.
- The React source and HTML contain no hardcoded content image or video file paths. Typography fonts and interface icons remain bundled. The standalone HTML artifact is a snapshot generated from public API responses.

To repeat the MariaDB check from the backend directory on Windows PowerShell:

```powershell
$env:INVENTIVE_MEDIA_INTEGRATION = '1'
$env:APP_ENV = 'testing'
php vendor/bin/phpunit --no-configuration --bootstrap vendor/autoload.php tests/Integration/MariaDbMediaTest.php
```
