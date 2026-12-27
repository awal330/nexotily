
(() => {
  "use strict";

  if (document.querySelector(".nexotily-global-nav")) return;

  const style = document.createElement("style");

  style.textContent = `
    .nexotily-global-nav {
      position: relative;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      max-width: 1200px;
      margin: 14px auto 22px;
      padding: 13px 18px;
      background: #fff;
      border: 1px solid #e4eaf5;
      border-radius: 13px;
      box-shadow: 0 4px 15px rgba(20,50,100,.06);
      font-family: Arial, Helvetica, sans-serif;
    }

    .nexotily-global-nav * {
      box-sizing: border-box;
    }

    .nexotily-global-nav .nx-brand {
      color: #155eef;
      font-size: 21px;
      font-weight: 800;
      text-decoration: none;
      letter-spacing: -.5px;
    }

    .nexotily-global-nav .nx-menu-wrap {
      position: relative;
    }

    .nexotily-global-nav .nx-menu-btn {
      background: #155eef;
      color: #fff;
      border: 0;
      border-radius: 9px;
      padding: 11px 16px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }

    .nexotily-global-nav .nx-dropdown {
      display: none;
      position: absolute;
      right: 0;
      top: calc(100% + 9px);
      width: 235px;
      padding: 7px;
      background: #fff;
      border: 1px solid #e4eaf5;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(20,50,100,.15);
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
      margin: 5px 7px;
      background: #e8edf5;
    }

    @media(max-width:600px) {
      .nexotily-global-nav {
        margin: 10px 12px 18px;
        padding: 12px;
      }

      .nexotily-global-nav .nx-brand {
        font-size: 18px;
      }

      .nexotily-global-nav .nx-dropdown {
        width: 220px;
      }
    }
  `;

  document.head.appendChild(style);

  const nav = document.createElement("nav");
  nav.className = "nexotily-global-nav";
  nav.setAttribute("aria-label", "Nexotily main navigation");

  nav.innerHTML = `
    <a class="nx-brand" href="/">NEXOTILY</a>

    <div class="nx-menu-wrap">
      <button class="nx-menu-btn"
        type="button"
        aria-expanded="false"
        aria-controls="nxGlobalDropdown">
        ☰ Menu
      </button>

      <div class="nx-dropdown" id="nxGlobalDropdown">
        <a href="/">🏠 Home</a>
        <a href="/#toolGroups">🛠️ All Tools</a>
        <a href="/global-job-search.html">💼 Career Portal</a>
        <a href="/tools/resume-maker.html">📄 Resume Maker</a>
        <div class="nx-divider"></div>
        <a href="/about.html">ℹ️ About Us</a>
        <a href="/contact.html">✉️ Contact Us</a>
      </div>
    </div>
  `;

  document.body.insertBefore(nav, document.body.firstChild);

  const button = nav.querySelector(".nx-menu-btn");
  const dropdown = nav.querySelector(".nx-dropdown");

  button.addEventListener("click", () => {
    const open = dropdown.classList.toggle("nx-open");
    button.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", event => {
    if (!nav.contains(event.target)) {
      dropdown.classList.remove("nx-open");
      button.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      dropdown.classList.remove("nx-open");
      button.setAttribute("aria-expanded", "false");
      button.focus();
    }
  });
})();
