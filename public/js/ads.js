/* Nexotily central ad manager. Settings live in /js/config.js.
   - Creates any missing slot, so new pages need no ad markup.
   - Fills only slots that have a real value in config; empty slots stay hidden.
   - Never loads the same script twice or creates the same slot twice.
   The In-Page Push tag (zone 12585850) is added by functions/_middleware.js. */
(() => {
  "use strict";

  if (window.__nexotilyAds) return;
  window.__nexotilyAds = true;

  // Redirect-only pages get no ads.
  if (document.querySelector('meta[http-equiv="refresh" i]')) return;

  const config = (window.NEXOTILY_CONFIG && window.NEXOTILY_CONFIG.monetag) || {};
  const path = location.pathname.replace(/\.html$/, "");
  const isHome = path === "/" || path === "/index";
  const isTool = path.startsWith("/tools/") || path === "/global-job-search";

  const isHttps = value => typeof value === "string" && value.startsWith("https://");

  // Page-wide Monetag zones that place themselves (e.g. Vignette Banner).
  (config.autoZones || []).forEach(item => {
    if (!item || !item.zone || !isHttps(item.src)) return;
    const loaded = Array.from(document.scripts).some(
      s => s.dataset.zone === String(item.zone)
    );
    if (loaded) return;
    const script = document.createElement("script");
    script.dataset.zone = String(item.zone);
    script.src = item.src;
    script.async = true;
    document.head.appendChild(script);
  });

  const find = name => document.querySelector(`[data-ad-slot="${name}"]`);

  // Returns the existing slot, or creates one at the given position.
  const ensure = (name, existing, insert) => {
    let slot = find(name) || existing;
    if (!slot) {
      slot = document.createElement("div");
      slot.className = "ad-slot";
      if (!insert(slot)) return;
    }
    slot.dataset.adSlot = name;
  };

  const footer = document.querySelector("body > footer");
  const main = document.querySelector("main");
  const unnamed = Array.from(document.querySelectorAll(".ad-slot:not([data-ad-slot])"));

  ensure("header", null, slot => {
    const nav = document.querySelector("nexotily-header");
    if (nav) nav.after(slot);
    else document.body.prepend(slot);
    return true;
  });

  if (isHome) {
    const grid = document.getElementById("toolGroups");
    ensure("home-top", null, slot => grid && (grid.before(slot), true));
    ensure("home-bottom", null, slot => grid && (grid.after(slot), true));
  }

  if (isTool) {
    ensure("tool-top", find("career-top") || unnamed[0], slot =>
      main && (main.before(slot), true));
    ensure("tool-bottom", find("career-bottom") || unnamed[1], slot =>
      main && (main.after(slot), true));
  }

  ensure("footer", null, slot => {
    if (footer) footer.before(slot);
    else document.body.appendChild(slot);
    return true;
  });

  // Fill slots. A slot without a valid value is left empty and stays hidden.
  const slots = config.slots || {};

  document.querySelectorAll("[data-ad-slot]").forEach(slot => {
    const ad = slots[slot.dataset.adSlot];
    slot.textContent = "";
    slot.classList.remove("ad-filled");
    if (!config.enabled || !ad || !isHttps(ad.url)) return;

    const link = document.createElement("a");
    link.href = ad.url;
    link.target = "_blank";
    link.rel = "sponsored nofollow noopener";

    const label = document.createElement("small");
    label.textContent = "Sponsored";

    const text = document.createElement("strong");
    text.textContent = ad.text || "View offer →";

    link.append(label, text);
    slot.appendChild(link);
    slot.classList.add("ad-filled");
  });
})();
