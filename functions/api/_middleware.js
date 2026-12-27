
export async function onRequest(context) {
  const response = await context.next();

  const contentType = response.headers.get("content-type") || "";

  // Process only successful HTML responses.
  if (!response.ok || !contentType.includes("text/html")) {
    return response;
  }

  const url = new URL(context.request.url);
  const pathname = url.pathname;

  const isToolPage = pathname.startsWith("/tools/");
  const isCareerPortal =
    pathname === "/global-job-search.html" ||
    pathname === "/global-job-search";

  let html = await response.text();
  let changed = false;

  // Add Global Navigation to every HTML page.
  const globalNavAlreadyIncluded =
    /<script\b[^>]*src=["']\/js\/global-nav\.js["']/i.test(html);

  if (!globalNavAlreadyIncluded) {
    const globalNavScript =
      '<script src="/js/global-nav.js" defer></script>';

    if (/<\/body>/i.test(html)) {
      html = html.replace(
        /<\/body>/i,
        `${globalNavScript}\n</body>`
      );
    } else {
      html += globalNavScript;
    }

    changed = true;
  }

  // Preserve the existing Share System on tool pages and Career Portal.
  if (isToolPage || isCareerPortal) {
    const shareAlreadyIncluded =
      /<script\b[^>]*src=["']\/js\/tool-share\.js["']/i.test(html);

    if (!shareAlreadyIncluded) {
      const shareScript =
        '<script src="/js/tool-share.js" defer></script>';

      if (/<\/body>/i.test(html)) {
        html = html.replace(
          /<\/body>/i,
          `${shareScript}\n</body>`
        );
      } else {
        html += shareScript;
      }

      changed = true;
    }
  }

  // Return the original response if nothing changed.
  if (!changed) {
    return response;
  }

  const headers = new Headers(response.headers);

  headers.delete("content-length");
  headers.delete("content-encoding");

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
