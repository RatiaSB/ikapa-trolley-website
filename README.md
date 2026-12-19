# Ikapa Trolley Services website
Static site: HTML5, CSS3, vanilla JS. Open `index.html` or upload the folder to any web host.

## Add these images before launch (folder `images/`)
No photos or logo were supplied and the build environment could not download from Unsplash/Pexels, so the site shows a branded green panel wherever an image is missing. Add:
- `logo.png` – the ORIGINAL company logo (not recreated here)
- `hero.jpg` (supermarket trolleys, 1920x1080), `maintenance.jpg` (technician inspecting a trolley), `recovery.jpg` (collecting trolleys), `trolley-bays.jpg` (organised bays), `spray-painting.jpg`, `shopping-centre.jpg` (4:3 crops, ~1200px wide, compressed under 250 KB)
Search unsplash.com / pexels.com (free licence) for "shopping trolleys", "trolley bay", "spray painting metal", "shopping centre exterior". Check each licence and keep a note of the photographer.

## Maintaining
- Phone, email, WhatsApp, nav, footer and service list: top of `js/script.js`.
- Colours: CSS variables at top of `css/style.css`.
- Pages: edit the HTML files directly.

## Notes
- Forms only prepare a WhatsApp/email message; nothing is sent until the visitor sends it. A server-side form handler would be needed for direct submission.
- No prices, testimonials, clients, awards or statistics are included because none were supplied.
