
(() => {
  "use strict";

  if (document.querySelector(".nexotily-global-nav")) return;

  // Remove old navigation headers.
  document.querySelectorAll(
    "header.site-header, #mainNav, .menu-toggle, nav.top-nav"
  ).forEach(element => element.remove());

  const style = document.createElement("style");

  style.textContent = `
    .nexotily-global-nav {
      position: sticky;
      top: 0;
      z-index: 99999;
      width: 100%;
      background: #ffffff;
      border-bottom: 1px solid #e5ebf5;
      box-shadow: 0 3px 14px rgba(20, 50, 100, .06);
      font-family: Arial, Helvetica, sans-serif;
    }

    .nexotily-global-nav,
    .nexotily-global-nav * {
      box-sizing: border-box;
    }

    .nexotily-global-nav .nx-inner {
      max-width: 1200px;
      min-height: 76px;
      margin: 0 auto;
      padding: 10px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }

    .nexotily-global-nav .nx-brand {
      display: flex;
      align-items: center;
      text-decoration: none;
    }

    .nexotily-global-nav .nx-logo {
      display: block;
      width: 175px;
      max-width: 48vw;
      height: 54px;
      object-fit: contain;
    }

    .nexotily-global-nav .nx-menu-wrap {
      position: relative;
    }

    .nexotily-global-nav .nx-menu-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 17px;
      background: #155eef;
      color: #ffffff;
      border: 0;
      border-radius: 9px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }

    .nexotily-global-nav .nx-menu-btn:hover {
      background: #104dcc;
    }

    .nexotily-global-nav .nx-dropdown {
      display: none;
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      width: 245px;
      padding: 8px;
      background: #ffffff;
      border: 1px solid #e4eaf5;
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(20, 50, 100, .16);
    }

    .nexotily-global-nav .nx-dropdown.nx-open {
      display: block;
    }

    .nexotily-global-nav .nx-dropdown a {
      display: block;
      padding: 12px;
      color: #263b5c;
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      border-radius: 8px;
    }

    .nexotily-global-nav .nx-dropdown a:hover {
      background: #edf3ff;
      color: #155eef;
    }

    .nexotily-global-nav .nx-divider {
      height: 1px;
      margin: 6px 7px;
      background: #e8edf5;
    }

    @media (max-width: 600px) {
      .nexotily-global-nav .nx-inner {
        min-height: 65px;
        padding: 8px 14px;
      }

      .nexotily-global-nav .nx-logo {
        width: 145px;
        height: 45px;
      }

      .nexotily-global-nav .nx-dropdown {
        width: min(245px, calc(100vw - 28px));
      }
    }
  `;

  document.head.appendChild(style);

  const nav = document.createElement("nav");
  nav.className = "nexotily-global-nav";
  nav.setAttribute("aria-label", "Nexotily main navigation");

  nav.innerHTML = `
    <div class="nx-inner">

      <a class="nx-brand" href="/" aria-label="Nexotily Home">
        <img
          class="nx-logo"
          src="/images/nexotily-logo.png"
          alt="Nexotily Logo"
        >
      </a>

      <div class="nx-menu-wrap">
        <button
          class="nx-menu-btn"
          type="button"
          aria-expanded="false"
          aria-controls="nxGlobalDropdown"
        >
          ☰ Menu
        </button>

        <div class="nx-dropdown" id="nxGlobalDropdown">
          <a href="/">🏠 Home</a>
          <a href="/#tools">🛠️ All Tools</a>
          <a href="/global-job-search.html">💼 Career Portal</a>
          <a href="/tools/resume-maker.html">📄 Resume Maker</a>

          <div class="nx-divider"></div>

          <a href="/about-us.html">ℹ️ About Us</a>
          <a href="/contact-us.html">✉️ Contact Us</a>
        </div>
      </div>

    </div>
  `;

  document.body.insertBefore(nav, document.body.firstChild);

  const button = nav.querySelector(".nx-menu-btn");
  const dropdown = nav.querySelector(".nx-dropdown");

  function closeMenu() {
    dropdown.classList.remove("nx-open");
    button.setAttribute("aria-expanded", "false");
  }

  button.addEventListener("click", () => {
    const isOpen = dropdown.classList.toggle("nx-open");
    button.setAttribute("aria-expanded", String(isOpen));
  });

  dropdown.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", event => {
    if (!nav.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMenu();
      button.focus();
    }
  });
})();
