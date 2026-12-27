
export async function onRequest(context) {
  const response = await context.next();

  const contentType = response.headers.get("content-type") || "";

  // Process only successful HTML responses.
  if (!response.ok || !contentType.includes("text/html")) {
    return response;
  }

  const pathname = new URL(context.request.url).pathname;

  const isToolPage = pathname.startsWith("/tools/");

  const isCareerPortal =
    pathname === "/global-job-search.html" ||
    pathname === "/global-job-search";

  let html = await response.text();

  // Inject Global Navigation into every HTML page.
  const hasGlobalNav = /<script\b[^>]*src=["']\/js\/global-nav\.js["']/i.test(html);

  if (!hasGlobalNav) {
    const navScript =
      '<script src="/js/global-nav.js" defer></script>';

    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `${navScript}\n</body>`);
    } else {
      html += navScript;
    }
  }

  // Preserve the existing Share System.
  if (isToolPage || isCareerPortal) {
    const hasShareScript =
      /<script\b[^>]*src=["']\/js\/tool-share\.js["']/i.test(html);

    if (!hasShareScript) {
      const shareScript =
        '<script src="/js/tool-share.js" defer></script>';

      if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, `${shareScript}\n</body>`);
      } else {
        html += shareScript;
      }
    }
  }

  // Rebuild the response because response.text() consumes its body.
  const headers = new Headers(response.headers);

  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  headers.delete("content-md5");

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
