
// Adds the global navigation, tool share box,
// Monetag In-Page Push script and the central ad manager to HTML pages.

const MONETAG_SCRIPT =
  '<script data-zone="12585850" src="https://nap5k.com/tag.min.js" async></script>';

// Empty ad slots take no space. /js/ads.js marks filled slots with .ad-filled.
const AD_STYLE =
  '<style>.ad-slot:not(.ad-filled):not(.ad-loading){display:none!important}' +
  '.ad-slot.ad-box{display:block;width:min(1100px,calc(100% - 32px));min-height:0;' +
  'margin:28px auto;padding:0;border:0;background:none;text-align:center;text-transform:none;clear:both}' +
  '.ad-slot.ad-loading{height:0;margin:0 auto;overflow:hidden}' +
  '.ad-box>small{display:block;margin-bottom:6px;color:#98a2b3;font-size:10px;letter-spacing:1px}' +
  '.ad-frame{margin:0 auto;overflow:hidden}' +
  '.ad-frame iframe{display:block;border:0;transform-origin:0 0}' +
  '.ad-slot.ad-filled{width:min(1100px,calc(100% - 32px));margin:18px auto;min-height:0}' +
  '.ad-slot.ad-filled a{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;' +
  'align-items:center;width:100%;padding:16px;font-size:14px;color:#155eef;text-transform:none}' +
  '.ad-slot.ad-filled small{color:#667085;font-size:11px}</style>';

export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";

  if (
    context.request.method !== "GET" ||
    !response.ok ||
    !contentType.includes("text/html")
  ) {
    return response;
  }

  const path = new URL(context.request.url).pathname;
  const wantsShare =
    path.startsWith("/tools/") ||
    /^\/global-job-search(\.html)?$/.test(path);

  let hasNav = false;
  let hasShare = false;
  let hasMonetag = false;
  let hasConfig = false;
  let hasAds = false;

  const rewritten = new HTMLRewriter()
    .on('script[src="/js/global-nav.js"]', {
      element() {
        hasNav = true;
      }
    })
    .on('script[src="/js/tool-share.js"], #shareBtn', {
      element() {
        hasShare = true;
      }
    })
    .on('script[src="https://nap5k.com/tag.min.js"]', {
      element() {
        hasMonetag = true;
      }
    })
    .on('script[src="/js/config.js"]', {
      element() {
        hasConfig = true;
      }
    })
    .on('script[src="/js/ads.js"]', {
      element() {
        hasAds = true;
      }
    })
    .on("header.site-header, header.legal-header", {
      element(el) {
        el.remove();
      }
    })
    .on("nav.top-nav", {
      element(el) {
        el.setAttribute("style", "display:none");
      }
    })
    .on("head", {
      element(head) {
        if (!hasMonetag) {
          head.append(MONETAG_SCRIPT, { html: true });
        }
        head.append(AD_STYLE, { html: true });
      }
    })
    .on("body", {
      element(body) {
        body.onEndTag(end => {
          if (!hasNav) {
            end.before(
              '<script src="/js/global-nav.js" defer></script>',
              { html: true }
            );
          }

          // Loaded after global-nav.js so the header slot sits below the logo.
          if (!hasAds) {
            if (!hasConfig) {
              end.before('<script src="/js/config.js" defer></script>', {
                html: true
              });
            }
            end.before('<script src="/js/ads.js" defer></script>', {
              html: true
            });
          }

          if (wantsShare && !hasShare) {
            end.before(
              '<script src="/js/tool-share.js" defer></script>',
              { html: true }
            );
          }
        });
      }
    })
    .transform(response);

  const headers = new Headers(rewritten.headers);
  headers.delete("content-length");
  headers.delete("etag");

  return new Response(rewritten.body, {
    status: rewritten.status,
    statusText: rewritten.statusText,
    headers
  });
}
