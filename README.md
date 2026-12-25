# Nexotily

Blue-and-white utility hub starter for Cloudflare Pages.

## Included
- Responsive homepage with categorized tool cards and a unique icon for every tool.
- 24 core tools, Global Job Search, Resume Maker, and 13 additional tools.
- Working browser-side text utilities (word/character counter, case converter, URL encoder/decoder, JSON formatter, Markdown preview, text summarizer/rewrite helper).
- Cloudflare Pages Functions endpoints:
  - `/api/jobs` aggregates Jobicy, Arbeitnow, and Remotive public feeds.
  - `/api/ai` calls Cloudflare Workers AI through an AI binding.
- Centralized Monetag ad-slot configuration and placeholders.

## Deploy
1. Upload these files to the `awal330/nexotily` GitHub repository.
2. In Cloudflare Pages, connect that repository.
3. Build settings:
   - Framework preset: `None`
   - Build command: leave blank
   - Build output directory: `/`
4. Deploy.
5. In Pages > Settings > Functions > Variables and Secrets / Bindings, add a Workers AI binding named `AI`.
6. For Monetag, add the approved publisher script/zone identifiers in `public/js/config.js` only after Monetag provides them. Ad slots are already placed; ads will not display until valid code/IDs are configured.

## Notes
- Public job feeds can change, rate-limit, or impose attribution/usage conditions. Review each provider's current terms before production use.
- Workers AI availability, model names, quotas, and billing depend on the Cloudflare account. Confirm the currently available model and limits in the dashboard before enabling.
- This is a first deployable foundation, not a claim that every listed advanced tool is fully implemented. Advanced PDF/image/SEO tools need their dedicated client-side libraries and testing before being advertised as production-ready.
