
(() => {
  "use strict";

  const form = document.getElementById("jobSearchForm");
  if (!form) return;

  const $ = id => document.getElementById(id);

  const queryInput = $("jobQuery");
  const locationInput = $("jobLocation");
  const companyInput = $("companySearch");
  const countryFilter = $("countryFilter");
  const workStyleFilter = $("workStyleFilter");
  const employmentFilter = $("employmentFilter");
  const searchButton = $("jobSearchBtn");
  const results = $("jobResults");
  const status = $("jobStatus");
  const count = $("resultsCount");
  const loadMore = $("loadMoreJobs");
  const clearFilters = $("clearJobFilters");

  const PAGE_SIZE = 10;

  let allJobs = [];
  let visibleCount = PAGE_SIZE;
  let searchController = null;
  let searchVersion = 0;
  let hasSearched = false;

  const normalize = value =>
    String(value || "")
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);

  function safeUrl(value) {
    try {
      const url = new URL(String(value || ""), location.origin);
      return ["https:", "http:"].includes(url.protocol)
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function cleanDescription(value) {
    const element = document.createElement("div");
    element.innerHTML = String(value || "");

    return (element.textContent || element.innerText || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getFilteredJobs() {
    const country = countryFilter.value;
    const workStyle = workStyleFilter.value;
    const employment = employmentFilter.value;

    return allJobs.filter(job => {
      const location = normalize(job.location);
      const countryName = normalize(job.country);
      const type = normalize(job.jobType);
      const description = normalize(job.description);

      if (country !== "all") {
        const selected = normalize(country);

        if (selected === "worldwide") {
          if (!job.remote && !/worldwide|anywhere|global/.test(location)) {
            return false;
          }
        } else {
          const aliases = {
            "united states": ["united states", "usa", "u s", "u s a", "us"],
            "united kingdom": ["united kingdom", "uk", "great britain", "england", "scotland", "wales"],
            "canada": ["canada"],
            "bangladesh": ["bangladesh"],
            "india": ["india"],
            "germany": ["germany"],
            "australia": ["australia"],
            "france": ["france"],
            "netherlands": ["netherlands", "holland"],
            "singapore": ["singapore"],
            "united arab emirates": ["united arab emirates", "uae", "dubai"],
            "pakistan": ["pakistan"]
          };

          const terms = aliases[selected] || [selected];

          if (!terms.some(term =>
            ` ${location} `.includes(` ${term} `) || ` ${countryName} `.includes(` ${term} `)
          )) {
            return false;
          }
        }
      }

      if (workStyle === "remote") {
        if (!job.remote && !/remote|worldwide|anywhere/.test(location)) {
          return false;
        }
      }

      if (workStyle === "hybrid") {
        if (!/hybrid/.test(`${location} ${type} ${description}`)) {
          return false;
        }
      }

      if (workStyle === "on-site") {
        if (!/on site|onsite|office based/.test(`${location} ${type} ${description}`)) {
          return false;
        }
      }

      if (employment === "full-time" &&
          !/full time|fulltime|permanent/.test(type)) {
        return false;
      }

      if (employment === "part-time" &&
          !/part time|parttime/.test(type)) {
        return false;
      }

      if (employment === "contract" &&
          !/contract|freelance|temporary|internship/.test(type)) {
        return false;
      }

      return true;
    });
  }

  function formatDate(value) {
    if (!value) return "Date not specified";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return escapeHTML(value);
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function makeJobCard(job, index) {
    const title = escapeHTML(job.title || "Untitled position");
    const company = escapeHTML(job.company || "Company not listed");
    const location = escapeHTML(job.location || "Location not specified");
    const source = escapeHTML(job.source || "Public listing");
    const type = escapeHTML(job.jobType || "Employment type not specified");
    const salary = escapeHTML(job.salary || "");
    const description = cleanDescription(job.description);
    const shortDescription = description.slice(0, 190);

    const logoUrl = safeUrl(job.companyLogo);
    const applyUrl = safeUrl(job.url);

    const initial = escapeHTML(
      (job.company || "N").trim().charAt(0).toUpperCase()
    );

    const logo = logoUrl
      ? `<img src="${escapeHTML(logoUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.textContent='${initial}'">`
      : initial;

    const meta = [
      `<span>⌖ ${location}</span>`,
      `<span>${type}</span>`,
      job.remote ? `<span class="portal-remote">Remote</span>` : "",
      salary ? `<span>${salary}</span>` : ""
    ].filter(Boolean).join("");

    const descriptionHTML = shortDescription
      ? `<p class="portal-job-description">${escapeHTML(shortDescription)}${description.length > 190 ? "…" : ""}</p>`
      : "";

    const posted = formatDate(job.postedAt);

    const applyButton = applyUrl
      ? `<a class="portal-apply-button" href="${escapeHTML(applyUrl)}" target="_blank" rel="noopener noreferrer">Apply Now ↗</a>`
      : `<span class="portal-job-posted">Application link unavailable</span>`;

    return `
      <article class="portal-job-card" data-job-index="${index}">
        <div class="portal-job-card-top">
          <span class="portal-company-logo">${logo}</span>
          <span class="portal-job-source">${source}</span>
        </div>

        <h3>${title}</h3>
        <div class="portal-job-company">${company}</div>

        <div class="portal-job-meta">${meta}</div>

        ${descriptionHTML}

        <div class="portal-job-card-footer">
          <small class="portal-job-posted">Posted: ${posted}</small>

          <div class="portal-job-actions">
            ${applyButton}
            <button
              type="button"
              class="portal-share-button"
              data-share-index="${index}"
              aria-label="Share ${title}"
            >↗ Share</button>
          </div>
        </div>
      </article>
    `;
  }

  function render() {
    const filtered = getFilteredJobs();
    const shown = filtered.slice(0, visibleCount);

    count.textContent =
      `${filtered.length} ${filtered.length === 1 ? "job" : "jobs"} found`;

    loadMore.hidden = filtered.length <= visibleCount;

    if (!shown.length) {
      results.innerHTML = `
        <div class="portal-empty-state">
          <div class="portal-empty-icon">⌕</div>
          <h3>No matching jobs found</h3>
          <p>Try changing your keyword, location or filters to discover more opportunities.</p>
        </div>
      `;
      return;
    }

    results.innerHTML = shown
      .map((job, index) => makeJobCard(job, index))
      .join("");
  }

  async function searchJobs() {
    if (searchController) {
      searchController.abort();
    }

    searchController = new AbortController();
    const controller = searchController;
    const currentVersion = ++searchVersion;

    const query = queryInput.value.trim();
    const locationValue = locationInput.value.trim();
    const company = companyInput.value.trim();

    const params = new URLSearchParams();

    if (query) params.set("q", query);
    if (locationValue) params.set("location", locationValue);
    if (company) params.set("company", company);

    params.set("country", "all");
    params.set("type", "all");

    searchButton.disabled = true;
    searchButton.textContent = "Searching...";

    status.textContent = "Checking connected job sources...";
    count.textContent = "Searching";
    loadMore.hidden = true;

    results.innerHTML = `
      <div class="portal-empty-state">
        <div class="portal-empty-icon">⌕</div>
        <h3>Finding opportunities</h3>
        <p>Connecting to available public job sources. Please wait...</p>
      </div>
    `;

    try {
      const response = await fetch(
        "/api/jobs?" + params.toString(),
        {
          method: "GET",
          headers: {
            Accept: "application/json"
          },
          signal: controller.signal,
          cache: "no-store"
        }
      );

      const data = await response.json();

      if (currentVersion !== searchVersion) return;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "The job service is temporarily unavailable."
        );
      }

      allJobs = Array.isArray(data.jobs) ? data.jobs : [];
      visibleCount = PAGE_SIZE;
      hasSearched = true;

      status.textContent =
        `${data.total ?? allJobs.length} listings received. ` +
        `${data.sourcesAvailable ?? 0} of ${data.sourcesTotal ?? 3} sources available.`;

      if (Array.isArray(data.failedSources) && data.failedSources.length) {
        status.textContent += " Some sources are temporarily unavailable.";
      }

      render();

      if (!allJobs.length) {
        status.textContent =
          "No listings found. Try a different search or location.";
      }

    } catch (error) {
      if (error.name === "AbortError") return;
      if (currentVersion !== searchVersion) return;

      allJobs = [];
      hasSearched = false;

      results.innerHTML = `
        <div class="portal-empty-state">
          <div class="portal-empty-icon">!</div>
          <h3>Unable to load job listings</h3>
          <p>${escapeHTML(error.message || "Please try again later.")}</p>
        </div>
      `;

      status.textContent =
        "The job search service could not complete your request.";

      count.textContent = "Unavailable";

    } finally {
      if (currentVersion === searchVersion) {
        searchButton.disabled = false;
        searchButton.innerHTML = 'Search Jobs <span>→</span>';
        searchController = null;
      }
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    searchJobs();
  });

  document.querySelectorAll("[data-query]").forEach(button => {
    button.addEventListener("click", () => {
      queryInput.value = button.dataset.query || "";
      searchJobs();
    });
  });

  [countryFilter, workStyleFilter, employmentFilter].forEach(filter => {
    filter.addEventListener("change", () => {
      if (!hasSearched) return;
      visibleCount = PAGE_SIZE;
      render();
    });
  });

  clearFilters.addEventListener("click", () => {
    countryFilter.value = "all";
    workStyleFilter.value = "all";
    employmentFilter.value = "all";

    if (hasSearched) {
      visibleCount = PAGE_SIZE;
      render();
    }
  });

  loadMore.addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    render();
  });

  results.addEventListener("click", async event => {
    const button = event.target.closest("[data-share-index]");
    if (!button) return;

    const index = Number(button.dataset.shareIndex);
    const job = getFilteredJobs()[index];

    if (!job) return;

    const shareUrl = safeUrl(job.url);
    const shareTitle = job.title || "Job opportunity";
    const shareText =
      `${shareTitle} at ${job.company || "Company not listed"} — ${job.location || "Location not specified"}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl || location.href
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          `${shareText}\n${shareUrl || location.href}`
        );

        const original = button.textContent;
        button.textContent = "Copied!";
        setTimeout(() => {
          button.textContent = original;
        }, 1800);
      } else {
        window.prompt(
          "Copy this job information:",
          `${shareText}\n${shareUrl || location.href}`
        );
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        status.textContent = "Could not share this job. Please try again.";
      }
    }
  });

})();
