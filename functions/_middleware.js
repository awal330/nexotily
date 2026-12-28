
// Adds the global navigation, tool share box,
// and Monetag In-Page Push script to HTML pages.

const MONETAG_SCRIPT =
  '<script data-zone="12585850" src="https://nap5k.com/tag.min.js" async></script>';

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
