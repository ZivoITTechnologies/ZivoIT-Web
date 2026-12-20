# ZIVO IT website — production build

Static, self-contained build of the new ZIVO IT home page (Official Odoo Partner).
No third-party scripts, no trackers, no forms: the smallest possible attack surface.

## What's inside
| File | Purpose |
|---|---|
| index.html | The page. SEO title/description, canonical, Open Graph/Twitter cards, CSP, Organization + FAQ structured data (JSON-LD) |
| assets/site.css, assets/site.js | All styles and interactions (globe, testimonials carousel, mobile menu, 3D dashboard). External files so a strict CSP (`script-src 'self'`) works |
| assets/*.webp/svg/jpg/png | ZIVO IT logo, official Odoo logo, Earth texture (NASA Blue Marble, public domain), favicon, social share image |
| robots.txt, sitemap.xml | Search engine crawl rules and sitemap |
| cybersecurity/index.html | The Cybersecurity practice page |
| CNAME, .nojekyll, 404.html | GitHub Pages settings: custom domain, publish as-is, not-found page |

## Deploy
**Current setup: GitHub Pages.** Every commit to `main` is published automatically (see "Hosting" below).

**Option A — other static hosting:** upload this folder to the web root (Nginx, Cloudflare Pages, Netlify or S3+CloudFront) and add HTTPS/HSTS and security headers at the server.

**Option B — inside Odoo Website:** paste the `<main>` markup into a page with the website
builder's HTML editor, add `site.css`/`site.js` as theme assets, copy the meta values into
Website › Promote › Optimize SEO, and the JSON-LD into the page head. Odoo's own scripts need a
looser CSP: run it as `Content-Security-Policy-Report-Only` first.

## Before going live
1. Replace `assets/zivoit-logo.webp` with the full-resolution logo (same filename).
2. Turn on HTTPS and Cloudflare (WAF, DDoS, bot protection), 2FA for all Odoo users, daily off-site backups.
3. Submit sitemap.xml in Google Search Console; claim the Google Business Profile (Hyderabad).
4. Confirm content: illustrative dashboard figures, compliance readiness %, Atlassian certification,
   industries list, written approval for each testimonial.
5. Run Lighthouse (target 90+ for SEO, Accessibility, Best Practices) and a vulnerability scan.

Tested: desktop 1440px and mobile 390px, no horizontal scrolling, no console errors,
keyboard-accessible (skip link, visible focus), respects "reduce motion".

Page flow: Home → Odoo Partnership → Odoo Services → Implementation Process → Customised Odoo Modules → ERP Platforms → Industries → Technology → IT Services → Cybersecurity → Why ZIVO IT → Global Clients → Testimonials → FAQ → Contact.

## Social links (footer)
- LinkedIn → https://www.linkedin.com/company/zivoittechnologies/posts/?viewAsMember=true
- WhatsApp → https://wa.me/919866571616
- Odoo App Store → https://apps.odoo.com/apps/modules/browse?search=zivoit
- Instagram, Facebook, X and YouTube currently point to each site's home page. Replace them with ZIVO IT's own page URLs in index.html (search for "ZIVO IT on Instagram" etc.), and add those URLs to "sameAs" in the JSON-LD block, before going live.

## Pages (updated 20 Dec 2026)
- `index.html`: ERP & Odoo practice (home).
- `cybersecurity/index.html`: Cybersecurity practice (managed security services), served at https://www.zivoit.com/cybersecurity/ . It has its own title, description, canonical URL and Service + Breadcrumb search markup. It's listed in sitemap.xml, and nginx redirects /cybersecurity to /cybersecurity/.
- A "ERP & Odoo | Cybersecurity" switch at the top of both pages moves between the two practices.

## Globe imagery (updated 20 Dec 2026)
The client globe is drawn with WebGL2 using NASA Blue Marble imagery (public domain). The day map, water mask and cloud layer come from the three-globe package (MIT licence, © Vasco Asturiano). Files: assets/earth-4k.jpg (desktop), assets/earth-2k.jpg (phones), assets/earth-water.png, assets/clouds-2k.jpg. Browsers without WebGL2 fall back to the older canvas globe (assets/earth.jpg). The images load only when the globe scrolls into view.


## Hosting: GitHub Pages (from 20 Dec 2026)
- The site is published by GitHub Pages from the `main` branch, root folder. Every commit to `main` goes live within a few minutes.
- `CNAME` sets the custom domain to www.zivoit.com; zivoit.com redirects to it. The domain is registered at Hostinger, and its DNS points to GitHub Pages.
- `.nojekyll` publishes files exactly as they are. `404.html` is the "page not found" page.
- GitHub Pages can't set custom HTTP headers, so security headers come from the `<meta http-equiv="Content-Security-Policy">` tag in each page. The old `server/` nginx configs were removed because Pages doesn't use them.
