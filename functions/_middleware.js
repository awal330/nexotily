// Adds the global header (and the share box on tool pages) to every HTML page,
// including pages created in the future. Streams the response with HTMLRewriter.
// Pages that still have an old header in their HTML get it removed here, so
// every page shows only the header from public/js/global-nav.js.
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
    path.startsWith("/tools/") || /^\/global-job-search(\.html)?$/.test(path);

  let hasNav = false;
  let hasShare = false;

  const rewritten = new HTMLRewriter()
    .on('script[src="/js/global-nav.js"]', { element() { hasNav = true; } })
    // Pages with their own share button must not get a second share box.
    .on('script[src="/js/tool-share.js"], #shareBtn', { element() { hasShare = true; } })
    // Drop old hand-written headers before the browser ever sees them.
    .on("header.site-header, header.legal-header", { element(el) { el.remove(); } })
    // Hide (not remove) this one: the Video Compressor's script still looks for it.
    .on("nav.top-nav", { element(el) { el.setAttribute("style", "display:none"); } })
    .on("body", {
      element(body) {
        body.onEndTag(end => {
          if (!hasNav) {
            end.before('<script src="/js/global-nav.js" defer></script>', { html: true });
          }
          if (wantsShare && !hasShare) {
            end.before('<script src="/js/tool-share.js" defer></script>', { html: true });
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
