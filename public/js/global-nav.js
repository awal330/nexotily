/* Nexotily global header — the single source of truth for logo + menu.
   Rendered inside Shadow DOM, so page CSS cannot change it and it cannot
   change the page. Edit MENU_LINKS to change the menu on every page. */
(() => {
  "use strict";

  if (document.querySelector("nexotily-header")) return;

  const MENU_LINKS = [
    { href: "/", label: "🏠 Home" },
    { href: "/#tools", label: "🛠️ All Tools" },
    { href: "/global-job-search.html", label: "💼 Career Portal" },
    { href: "/tools/resume-maker.html", label: "📄 Resume Maker" },
    { href: "/about-us.html", label: "ℹ️ About Us", divider: true },
    { href: "/contact-us.html", label: "✉️ Contact Us" }
  ];

  // Safety net for pages that still carry an old hand-written header.
  document
    .querySelectorAll("header.site-header, header.legal-header, nav.top-nav")
    .forEach(element => element.remove());

  // Zero-specificity defaults: they only override browser defaults, never page CSS.
  const pageStyle = document.createElement("style");
  pageStyle.textContent =
    ":where(body){margin:0}:where(html){scroll-padding-top:84px}";
  document.head.prepend(pageStyle);

  // Cloudflare Pages serves /page.html as /page, so compare without ".html".
  const clean = path => path.replace(/\.html$/, "").replace(/\/index$/, "/");
  const currentPath = clean(location.pathname);

  const links = MENU_LINKS.map(({ href, label, divider }) => {
    const current =
      !href.includes("#") && clean(href) === currentPath
        ? ' aria-current="page"'
        : "";
    return (divider ? '<li class="divider" role="separator"></li>' : "") +
      `<li><a href="${href}"${current}>${label}</a></li>`;
  }).join("");

  const host = document.createElement("nexotily-header");
  host.className = "nexotily-global-nav";

  host.attachShadow({ mode: "open" }).innerHTML = `
    <style>
      :host {
        all: initial !important;
        display: block !important;
        position: sticky !important;
        top: 0 !important;
        z-index: 2147483000 !important;
        flex: 0 0 auto !important;
        width: 100% !important;
      }
      *, *::before, *::after { box-sizing: border-box; }
      nav {
        background: #fff;
        border-bottom: 1px solid #e5ebf5;
        box-shadow: 0 3px 14px rgba(20, 50, 100, .06);
        font: 14px/1.4 Arial, Helvetica, sans-serif;
        text-align: left;
      }
      .inner {
        max-width: 1200px;
        height: 76px;
        margin: 0 auto;
        padding: 0 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .brand { display: flex; align-items: center; border-radius: 8px; }
      .brand img { display: block; width: 175px; height: 54px; object-fit: contain; object-position: left center; }
      .wrap { position: relative; }
      button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        margin: 0;
        padding: 0 18px;
        border: 0;
        border-radius: 9px;
        background: #155eef;
        color: #fff;
        font: 700 14px/1 Arial, Helvetica, sans-serif;
        cursor: pointer;
      }
      button:hover { background: #104dcc; }
      a:focus-visible, button:focus-visible { outline: 3px solid #8db0ff; outline-offset: 2px; }
      ul {
        position: absolute;
        top: calc(100% + 10px);
        right: 0;
        width: 245px;
        max-height: calc(100vh - 90px);
        overflow-y: auto;
        margin: 0;
        padding: 8px;
        list-style: none;
        background: #fff;
        border: 1px solid #e4eaf5;
        border-radius: 12px;
        box-shadow: 0 12px 32px rgba(20, 50, 100, .16);
      }
      ul[hidden] { display: none; }
      ul a {
        display: block;
        padding: 12px;
        border-radius: 8px;
        color: #263b5c;
        font-weight: 600;
        text-decoration: none;
      }
      ul a:hover, ul a[aria-current="page"] { background: #edf3ff; color: #155eef; }
      .divider { height: 1px; margin: 6px 7px; background: #e8edf5; }
      @media (max-width: 600px) {
        .inner { height: 66px; padding: 0 14px; }
        .brand img { width: 145px; height: 46px; }
      }
      @media print { nav { display: none; } }
    </style>
    <nav aria-label="Nexotily main navigation">
      <div class="inner">
        <a class="brand" href="/" aria-label="Nexotily Home">
          <img src="/images/nexotily-logo.png" alt="Nexotily" width="175" height="54">
        </a>
        <div class="wrap">
          <button type="button" aria-expanded="false" aria-controls="menu"><span aria-hidden="true">☰</span> Menu</button>
          <ul id="menu" hidden>${links}</ul>
        </div>
      </div>
    </nav>`;

  document.body.prepend(host);

  const root = host.shadowRoot;
  const button = root.querySelector("button");
  const menu = root.getElementById("menu");

  const setOpen = open => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };

  button.addEventListener("click", () => setOpen(menu.hidden));

  menu.addEventListener("click", event => {
    if (event.target.closest("a")) setOpen(false);
  });

  // Capture phase: still closes if a page script stops propagation.
  document.addEventListener("click", event => {
    if (!event.composedPath().includes(root.querySelector(".wrap"))) setOpen(false);
  }, true);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      setOpen(false);
      button.focus();
    }
  });

  // Close when keyboard focus leaves the menu.
  root.querySelector(".wrap").addEventListener("focusout", event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
    }
  });
})();
