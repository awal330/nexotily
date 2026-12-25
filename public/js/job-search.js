
(() => {
  const form = document.getElementById('jobSearchForm');
  if (!form) return;

  const $ = s => document.querySelector(s);
  const results = $('#jobResults');
  const status = $('#jobStatus');
  const count = $('#resultsCount');
  const loadMore = $('#loadMoreJobs');
  const countryFilter = $('#countryFilter');
  const searchButton = $('#jobSearchBtn');

  let allJobs = [];
  let visibleCount = 10;
  let activeWork = 'all';
  let activeCountry = 'all';

  const norm = value => String(value || '').toLowerCase().trim();

  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);

  const getType = job => norm(
    job.jobType || job.job_type || job.type || ''
  ).replace(/[_–—]/g, '-');

  const getLocation = job => norm(job.location);

  const isRemote = job =>
    job.remote === true ||
    /remote|anywhere|worldwide/i.test(
      [job.location, job.jobType, job.description].join(' ')
    );

  const countryMap = {
    'United States': ['united states', 'usa', 'u.s.', 'us '],
    'United Kingdom': ['united kingdom', 'uk', 'england', 'scotland', 'wales'],
    'Canada': ['canada'],
    'Germany': ['germany'],
    'Australia': ['australia'],
    'India': ['india'],
    'Worldwide': ['worldwide', 'anywhere']
  };

  function matches(job) {
    const location = getLocation(job);
    const type = getType(job);

    let countryOK = activeCountry === 'all';

    if (!countryOK) {
      const terms = countryMap[activeCountry] || [norm(activeCountry)];
      countryOK = terms.some(term => location.includes(term));
    }

    let workOK = true;

    if (activeWork === 'remote') {
      workOK = isRemote(job);
    } else if (activeWork === 'full-time') {
      workOK = /full[\s-]?time|permanent/i.test(type);
    } else if (activeWork === 'part-time') {
      workOK = /part[\s-]?time/i.test(type);
    } else if (activeWork === 'contract') {
      workOK = /contract|freelance|temporary/i.test(type);
    }

    return countryOK && workOK;
  }

  function render() {
    const filtered = allJobs.filter(matches);
    const shown = filtered.slice(0, visibleCount);

    count.textContent =
      `${filtered.length} ${filtered.length === 1 ? 'listing' : 'listings'}`;

    loadMore.hidden = filtered.length <= visibleCount;

    if (!shown.length) {
      results.innerHTML = `
        <div class="jobs-empty-state">
          <div class="empty-illustration">⌕</div>
          <h3>No matching listings found</h3>
          <p>Try another keyword, country or work-style filter.</p>
        </div>`;
      return;
    }

    results.innerHTML = shown.map(job => {
      const company = job.company || 'Company not listed';
      const mark = esc((company.match(/[A-Za-z0-9]/) || ['J'])[0].toUpperCase());

      const meta = [
        job.location,
        job.jobType || job.job_type,
        job.salary
      ].filter(Boolean).map(value => `<span>${esc(value)}</span>`).join('');

      const description = String(job.description || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 170);

      const posted = esc(job.postedAt || job.posted_at || '');

      let applyUrl = '';
      try {
        const parsed = new URL(job.url || job.applyUrl || '');
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          applyUrl = esc(parsed.href);
        }
      } catch (_) {}

      return `
        <article class="job-result-card">
          <div class="job-card-top">
            <span class="company-mark">${mark}</span>
            <span class="job-source">${esc(job.source || 'Public listing')}</span>
          </div>
          <h3>${esc(job.title || 'Untitled position')}</h3>
          <div class="job-company">${esc(company)}</div>
          <div class="job-meta">${meta}</div>
          ${description ? `<p class="job-desc">${esc(description)}${description.length >= 170 ? '…' : ''}</p>` : ''}
          <div class="job-card-footer">
            <small>${posted}</small>
            ${applyUrl
              ? `<a href="${applyUrl}" target="_blank" rel="noopener noreferrer">Apply Now ↗</a>`
              : '<span>Application link unavailable</span>'}
          </div>
        </article>`;
    }).join('');
  }

  async function search() {
    const query = $('#jobQuery').value.trim();
    const location = $('#jobLocation').value.trim();

    searchButton.disabled = true;
    searchButton.textContent = 'Searching…';

    status.textContent = 'Checking connected public job sources…';
    count.textContent = 'Searching';

    results.innerHTML = `
      <div class="jobs-empty-state">
        <div class="empty-illustration">⌕</div>
        <h3>Finding relevant opportunities</h3>
        <p>Please wait while available sources respond.</p>
      </div>`;

    visibleCount = 10;

    try {
      const params = new URLSearchParams();

      if (query) params.set('q', query);
      if (location) params.set('location', location);

      const response = await fetch('/api/jobs?' + params.toString(), {
        headers: { Accept: 'application/json' }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Job search is unavailable.');
      }

      allJobs = Array.isArray(data.jobs) ? data.jobs : [];

      status.textContent =
        `${allJobs.length} public listings received from ${data.sourcesAvailable ?? 'available'} source(s).`;

      render();

      if (!allJobs.length) {
        status.textContent =
          'No listings found. Try a broader keyword or location.';
      }

    } catch (error) {
      allJobs = [];
      render();
      status.textContent =
        'Could not load job listings. Please try again later.';
      count.textContent = 'Unavailable';

    } finally {
      searchButton.disabled = false;
      searchButton.innerHTML = 'Search jobs <span>→</span>';
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    search();
  });

  document.querySelectorAll('[data-query]').forEach(button => {
    button.addEventListener('click', () => {
      $('#jobQuery').value = button.dataset.query;
      search();
    });
  });

  document.querySelectorAll('[data-work]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-work]').forEach(item => {
        item.classList.toggle('active', item === button);
      });

      activeWork = button.dataset.work;
      visibleCount = 10;
      render();
    });
  });

  countryFilter.addEventListener('change', event => {
    activeCountry = event.target.value;
    visibleCount = 10;
    render();
  });

  loadMore.addEventListener('click', () => {
    visibleCount += 10;
    render();
  });
})();
