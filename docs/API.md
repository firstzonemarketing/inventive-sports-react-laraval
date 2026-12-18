# API contract

## About page

- `GET /api/about` returns published About content ordered by `display_order` then ID.
- Admin CRUD lives under `/api/admin/about-sections`. The list accepts `kind` and `search`. Records accept `kind`, `title`, optional `subtitle`, `body` and `image_url`, `display_order` and `published`. Publication is opt-in for new records in the admin editor.
- `GET /api/gallery` includes `show_on_about`. The admin Gallery editor can change it independently of overall publication.

## Shop and Events

Shop endpoints live under `/api/shop`.

| Method and path | Behaviour |
| --- | --- |
| GET `/categories` | Categories with published products |
| GET `/products` | Published catalog. Accepts `search`, `category` (slug), `min`, `max`, `sort` (`newest`, `price-asc`, `price-desc`, `name`), `featured`, `page`, `per_page` |
| GET `/products/{slug}` | Published product with images and related products |
| GET `/cart` | Current cart for the supplied token |
| PUT `/cart/{productId}` | Set `quantity` (0–99). Zero removes an item |
| POST `/enquiries` | Submit cart with `full_name`, `email`, and accepted `consent`. Returns a reference and clears the cart |

Cart and enquiry calls require the same random UUIDv4 in `X-Cart-Token`. Treat the token as a bearer credential and rotate it after a successful enquiry. The server stores a hash of the token and snapshots prices and product names. Repeating an enquiry with the same token returns the previous reference. Enquiries do not collect payment or hold stock.

| Method and path | Behaviour |
| --- | --- |
| GET `/api/events/categories` | Categories with published events |
| GET `/api/events` | Published events. Accepts `period` (`upcoming` default, or `past`), `category` (slug), `search`, `featured`, `page`, `per_page` |
| GET `/api/events/{slug}` | Published event with gallery and computed registration availability |
| POST `/api/events/{slug}/registrations` | Submit `full_name`, `email`, `contact_number`, and accepted `consent` while registration is open |

Admin resource CRUD uses the existing Sanctum session and admin role under `/api/admin`. Resources include `product-categories`, `products`, `product-images`, `event-categories`, `events`, and `event-images`. Order enquiries and participant registrations are created by public flows and allow administrative status and remarks updates. Read order lines from `GET /api/admin/orders/{id}/items`. Download participants from `GET /api/admin/event-registrations/export` with optional `event_id` and `search` filters. Admin event date inputs use local IST values in `YYYY-MM-DDTHH:mm` format. Public dates are serialized with an offset or UTC designator.

## Existing API

Base: `http://localhost:8000/api`. JSON responses use `{"data":...}`; list endpoints in admin additionally return `meta.current_page`, `meta.last_page`, `meta.total`. Errors use Laravel JSON validation format, 422 for invalid fields, 401 unauthenticated, 403 unauthorized, 419 CSRF/session, 429 throttled, 409 dependent record conflict.

## Public
| Method | Path | Description |
|---|---|---|
| GET | /sports/categories | Published categories and nested sports |
| GET | /sports | Published programmes |
| GET | /sports/{slug} | Programme detail |
| GET | /gallery | Published photos |
| GET | /faqs | Published questions |
| GET | /testimonials | Published testimonials |
| GET | /content/all | Content key/value map |
| GET | /content/{slug} | Single content row |
| GET | /settings | Whitelisted public settings |
| POST | /demo-bookings | Store demo request |
| POST | /contact-enquiries | Store contact enquiry |
| POST | /school-enquiries | Store school enquiry |

Demo body: `{"full_name":"Example","school_name":"Example School","contact_number":"+91 9876543210","email":"example@example.com","sport_id":1,"consent":true}`. Fetch real `sport_id` from categories. Response 201 includes `data.id` and `data.booking_reference`. Contact/school bodies use `message` instead of `sport_id`; school_name is required for school. Same matching enquiry on same day is rejected; rate limit 5 requests/minute/IP. The React client obtains the CSRF cookie before submitting.

## Authentication
Same-site Laravel Sanctum SPA session, not a browser-stored API token. First GET `/sanctum/csrf-cookie` on the backend origin (outside `/api`). Send cookies, `Origin: http://localhost:5173`, `Accept: application/json` and URL-decoded `X-XSRF-TOKEN` header for state-changing requests. Axios automatically sends these in the app.
- POST `/admin/login` with email/password
- GET `/admin/me`
- POST `/admin/logout`

## Admin
All below require authenticated admin role. `GET /admin/dashboard` returns `counts`, `monthly`, `recent`. `POST /admin/uploads` multipart field `file`: JPEG/PNG/WebP max 8 MB or MP4 max 50 MB; returns `data.url`. Uploaded files are public media, not confidential attachments.

Resources under `/admin/`: `demo-bookings`, `contact-enquiries`, `school-enquiries`, `sports/categories`, `sports`, `gallery`, `testimonials`, `faqs`, `content`, `settings`, `activity-logs`.

GET list, GET `/{id}`, POST create, PATCH `/{id}`, DELETE `/{id}`. Enquiries cannot be created through admin, activity logs are read-only. Query filters: `page`, `per_page` (max 100), `search`; enquiry `status`; demo `sport_id` and `date` (`YYYY-MM-DD`). `GET /admin/demo-bookings/export` exports filtered CSV and logs action. CSV formula-like content is neutralized.

Required sports category fields: name, slug, description, display_order, published. Sports add category_id, optional methodology, benefits, age_groups, image_url. Gallery: title, category, image_url, display_order, published. FAQs: question, answer, display_order, published. Testimonials: name, role (optional), quote, published. Content: slug, value. Settings: key, value; supported keys phone, email, address, logo_url, hero_video, instagram, facebook. Demo edit: status, optional preferred_demo_date and admin_remarks. Other enquiry edit: status and admin_remarks. Status values: New, Contacted, Demo Scheduled, Confirmed, Completed, Cancelled.

Deleting a category/sport with dependent rows is rejected. Unpublish instead. Admin mutations are recorded in activity logs.

## Homepage media and site controls

- `GET /api/homepage-media` returns published achievement and partner records in display order. Edit them through the existing `/api/admin/about-sections` resource with kind `achievement` or `partner`. An achievement requires a nonnegative integer in `subtitle`. A partner requires `image_url`.
- `PATCH /api/admin/features` accepts the Boolean fields `shop_enabled` and `school_programmes_enabled`. Both are required. Saved values override the environment defaults and appear in `GET /api/settings`.
- `PATCH /api/admin/password` accepts `current_password`, `password` and `password_confirmation`. Use at least 12 characters and a password different from the current one.
- Set `favicon_url` through the admin settings resource. The value accepts an uploaded image URL or an HTTPS image URL.

Use the Sanctum session cookie, frontend Origin and CSRF token for administrative writes.

## Media library API

All media library routes require a Sanctum administrator session. Writes require the CSRF token.

| Request | Behaviour |
| --- | --- |
| `GET /api/admin/media?search=&page=1` | Search filenames and list the paginated media catalogue. |
| `GET /api/admin/media/{id}` | Read metadata and list the records and settings using the file. |
| `POST /api/admin/uploads` | Upload one multipart `file` and return its media ID, URL, MIME type, byte count, dimensions when detected, and SHA-256 digest. |
| `PATCH /api/admin/media/{id}` | Rename the catalogue entry with JSON `filename`. |
| `POST /api/admin/media/{id}/replacement` | Upload one multipart `file` of the same media type and update all assignments to its new URL. |
| `DELETE /api/admin/media/{id}` | Delete an unassigned file. Assigned files return HTTP 409. |

Public media URLs appear in the existing settings, homepage media, about, gallery, sports, event and shop responses. Local uploads are served under `/storage/`. Public settings also include `hero_poster`, `home_welcome_image`, `home_skating_image`, `home_chess_image`, `school_programmes_image`, `apple_touch_icon` and `fallback_image`. Sports categories accept optional `image_url`.
