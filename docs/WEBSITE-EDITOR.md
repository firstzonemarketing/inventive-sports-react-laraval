# Managing the public website

Sign in and open **Website editor** in the admin sidebar. Choose an area, edit it, then select **Publish changes**. Changes are saved per area. Discard cancels unsaved edits. Restore defaults stages the original configuration for that area and requires publishing. A conflict means another change was published after editing started. Copy your unsaved text before reloading.

## Where to edit

| Content | Admin location |
| --- | --- |
| Header menu and sports dropdown label | Website editor → Navigation |
| Sports dropdown entries and order | Sports categories and Sports programmes |
| Footer columns, credit and policies | Website editor → Footer, Footer Bottom, Footer Links and Legal Links |
| Button and logo destinations | Website editor → Destinations |
| Page sections and their order | Website editor → Section order. Home contains the overall layout. Homepage Story contains the inner sections. Programme Page is shared by the specialist sports pages. |
| One page only | Website editor → Page. Enter its public path, such as /sports/chess. Add a section above or below Original page, or hide that page to use custom sections alone. |
| Headings, buttons, gallery filters and labels | Search for the visible text in Website editor, then choose the matching area |
| Long copy, SEO titles and descriptions, programme text | Website content. Preserve existing keys, line breaks and pipe separators used for stages and questions. |
| Phone, social links, address, logo, favicon, hero video and poster | Settings |
| Specific programme and homepage photos | Website editor → Pictures. Use automatic image restores the gallery or programme selection. |
| Homepage counters and partners | About page content → achievement or partner |
| About page profiles, facilities and timeline | About page content |
| Shop and school visibility | Site controls |
| Products, events, images and categories | Shop Management and Events Management |
| Testimonials and questions | Testimonials and FAQs. To place the FAQ collection, choose Add published FAQs in a layout. |

## Media

Upload images and MP4 files once in Media library. Use **Add to Gallery** to open a prefilled gallery form. Enter the title and category, leave Programme only blank for the general gallery, check Published, then save. Choose from Media library also works in forms with an upload field. Replacing a file updates all tracked assignments. An assigned file must be unlinked before deletion.

## Ordering and visibility

Move up and Move down change the order of layout entries. Remove deletes an entry on publication. The original built-in sections can be restored. For collection forms, lower display order numbers come first. Product price, newest and name sorts override recommended ordering. Disabled shop and school routes stay unavailable. Keep navigation labels short and check the resulting layout on desktop and mobile.

Hiding an element is a display control. Never enter confidential information or upload private media. Disabling a form section also removes the destination of buttons pointing to that form. Check those links when changing page layouts.

Public tabs check editor updates every 15 seconds and most existing data every 30 seconds while active. A reload requests current data. Browser background throttling and server caching can delay updates. Static offline previews and prebuilt HTML metadata shells are separate from the connected React site.

## Deployment

Run Laravel migrations before deploying the updated frontend and backend together. Build with npm run build in frontend. The connected site needs the configured Laravel API and public media storage. The original React templates supply defaults for unedited areas. Sections, menus, images and copy edited here are stored in site_sections. Application routes, form schemas, animation logic and component styling remain in code.
