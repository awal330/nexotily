
export async function onRequest(context) {
  const response = await context.next();
  const url = new URL(context.request.url);

  // Only target individual tool pages and Career Portal.
  const isToolPage = url.pathname.startsWith("/tools/");
  const isCareerPortal = url.pathname === "/global-job-search.html";

  if (!isToolPage && !isCareerPortal) {
    return response;
  }

  // Only process successful HTML responses.
  const contentType = response.headers.get("content-type") || "";

  if (
    !response.ok ||
    !contentType.includes("text/html")
  ) {
    return response;
  }

  let html = await response.text();

  // Avoid loading the Share Script more than once.
  const alreadyIncluded =
    /<script\b[^>]*src=["']\/js\/tool-share\.js["']/i.test(html);

  if (alreadyIncluded) {
    return response;
  }

  const shareScript =
    '<script src="/js/tool-share.js" defer></script>';

  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${shareScript}\n</body>`);
  } else {
    html += shareScript;
  }

  const headers = new Headers(response.headers);

  // The HTML body has changed, so remove stale encoding/length headers.
  headers.delete("content-length");
  headers.delete("content-encoding");

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
