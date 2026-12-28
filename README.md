# Nexotily

Responsive blue-and-white online utility hub for Cloudflare Pages.

## Included
- 39 tool pages with individual browser interfaces.
- Local text, URL, JSON, Markdown, image, video, resume and document utilities.
- Job search endpoint aggregating public feeds from Jobicy, Arbeitnow and Remotive.
- AI writing endpoint using Cloudflare Workers AI binding `AI`.
- Contact form endpoint using Resend; sends submissions to `freelancerawal22@gmail.com`.
- Central Monetag ad system: In-Page Push via `functions/_middleware.js`; page slots via `public/js/ads.js`, configured in `public/js/config.js`. New pages get slots automatically.

## Cloudflare Pages deployment
- Framework preset: None
- Build command: leave blank (or `exit 0`)
- Build output directory: `public`
- Root directory: repository root
- Keep `/functions` at repository root (not inside `public`).

## Required Cloudflare configuration
1. Add Workers AI binding named `AI` to enable AI writing tools. Confirm an available model in your Cloudflare account; the current function uses `@cf/meta/llama-3.1-8b-instruct`.
2. Add secret `RESEND_API_KEY` with your Resend API key.
3. Add variable `CONTACT_FROM` with a sender address on a domain verified in Resend, e.g. `Nexotily <contact@your-verified-domain>`. Do not use an unverified sender.
4. Contact messages are delivered to `freelancerawal22@gmail.com`; test delivery after DNS/domain verification.
5. Add Monetag code only after receiving the actual publisher script and zone IDs. No ad ID is fabricated in this repository.

## Important feature notes
- AI tools require the `AI` binding and an available Workers AI model.
- Job feeds are third-party services and may rate-limit or change their response formats. Results should be rechecked at the original listing.
- PDF/image features load browser libraries from public CDNs; those features need network access to the library hosts.
- Background Remover currently performs basic color-key transparency, not AI subject segmentation.
- Text Extractor supports TXT, PDF text layers and DOCX; scanned PDFs need OCR and are not OCR-processed here.
- PDF Splitter exports selected pages; PDF-to-Image exports pages as PNG files.
- HTML/CSS/JS minifiers are lightweight browser-side whitespace minifiers, not compiler-grade optimizers.
- Sitemap Generator creates a single-URL starter sitemap, not a crawler-generated full-site sitemap.

## Verification status
JavaScript syntax checks and tool-page presence checks are part of the build handoff. Live API, email delivery, third-party feed availability, CDN library loading and Monetag delivery must be verified after deployment using the account configuration above. Do not advertise those external integrations as live until they pass their live tests.
