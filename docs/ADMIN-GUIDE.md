# Inventive Sports admin guide

Open the website at http://localhost:5173/admin and sign in with your administrator account.

## Edit public content

- In **Website Content**, find a record by its slug. Edit its value and save. Use `hero_title`, `hero_description`, `hero_eyebrow`, `hero_programmes_cta` and `hero_demo_cta` for the homepage hero text and button labels. Add an entry if its slug does not exist.
- In **About Management → About page content**, filter by section. Use **achievement** for a counter and enter its numeric count in the subtitle field. Use **partner** for an institution and upload its logo. Set **Published** and use **Display order** to arrange entries.
- In **Settings**, use the keys `logo_url`, `favicon_url` and `hero_video` to replace the corresponding media. Use JPG, PNG or WebP for images and MP4 for videos. The upload API accepts images up to 8 MiB and videos up to 50 MiB, subject to the web server and PHP upload limits.
- In **Gallery media**, add or edit an entry, choose a category and upload an image or MP4. Set **Published** to make it visible.
- In **Site controls**, enable or disable Shop and School Programmes, or change your own administrator password. Save each form separately.

## Manage enquiries and events

- In **Demo bookings**, use search and the status, sport or date filters. Open a record to update its status or add internal remarks. **Export CSV** uses the current filters.
- Use **Contact enquiries** and **School enquiries** to review submissions.
- In **Events Management**, edit the event, publish it and open registration when ready. Use the event ID filter in **Event registrations** to review and export participants.
- With Shop enabled, use **Shop Management** to maintain categories, products and images and review order enquiries.

Clear **Published** to hide a record while retaining it for future editing. Use **Delete** for records you intend to remove permanently.

## Database and media backups

Use the local XAMPP database tool or run this from the XAMPP shell with a database account authorized to read the schema. Choose a private backup directory.

```text
mysqldump --single-transaction -u YOUR_DB_USER -p --result-file=inventive_sports-backup.sql inventive_sports
```

Back up `backend/storage/app/public` alongside the SQL dump. Keep backups outside the web root and verify restoration in an isolated environment.

## Website media

Open **Media library** to upload an image or MP4, search by filename, preview files, and see their assignments. **Replace file** updates every assignment to that file. To replace a file for just one page or record, upload the new file in that record's editor. Delete a file after removing its assignments.

- **Settings** includes the company logo, favicon, Apple touch icon, homepage hero video and poster, three homepage photos, the School Programmes photo and the fallback image.
- Use **About page content** for About photos, leadership, coaches and partner logos. Use **Gallery media** for gallery images and videos.
- Use **Sports categories** for category covers and **Sports programmes** for programme photos.
- Use **Events**, **Event images**, **Products** and **Product images** to edit market and event media.
- To reuse an upload, open it in the library and copy its file URL into the record's media URL field. Use an image for image fields and an MP4 for video fields.

A saved media change updates the open public views when their data refreshes, up to approximately 30 seconds in a foreground tab. If you use XAMPP and need the full 50 MiB video limit, set PHP's `upload_max_filesize` to at least `50M` and `post_max_size` to a larger value such as `55M`, then restart the PHP server.
## Programme pages

Edit the description, methodology, benefits and cover image under Sports programmes. The eight redesigned pages use Website content keys beginning with `programme_` followed by the programme slug and a field name. Search for `programme_football_`, for example.

- `headline`, `intro`, `title`, `activity` and `beyond` control the hero, overview heading, interactive heading and closing message.
- Enter one skill per line under `objectives`. For cricket, separate each training area from its description with a colon and space.
- Under `journey`, enter one stage per line using `Label|Instruction`. Keep the theatre cues in matching order.
- Edit the sample session under `practice`. The three FAQ keys are `faq`, `question` and `demo`. Use `Question|Answer` for each.
- Under `cues`, keep the existing order of the sports demonstrations. Each line contains `Stroke or play|Explanation`. Dance uses one movement per count. Music uses a single instruction. Theatre uses a prompt per stage and a separate `scene` field with `Scene title|Line`.

In Gallery, select a programme to show an image only on that page. A blank selection sends the item to the general gallery. The skating page also includes published skating photos from the general gallery. Use published images and display order to manage the programme galleries. Football, badminton and cricket use the first programme photo in the hero. Music uses the second when available. Skating prefers a speed skating photo. The remaining pages use the Sports programmes image.

When replacing an illustrative photograph, update its photographer, HTTPS source and licence together. Keep source and licence details with the photograph. The imported credits are recorded in `backend/database/data/programme-photos.json`. The football, basketball and dance imports were resized proportionally. The HTML preview uses a saved snapshot and disables booking submissions.

For Football and Basketball, display order 0 in Gallery sets the football hero and basketball overview respectively. Use positive display orders for gallery-only images. Keep the football turf and basketball cover in Sports programmes. Clear previous credits when changing a photograph and enter any required new credits.
