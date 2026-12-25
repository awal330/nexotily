(() => {
  const form = document.getElementById('jobSearchForm');
  if (!form) return;
  const $ = s => document.querySelector(s);
  const results = $('#jobResults'), status = $('#jobStatus'), count = $('#resultsCount');
  const loadMore = $('#loadMoreJobs');
  let allJobs = [], visibleCount = 10, activeWork = 'all', activeCountry = 'all';
  const esc = v => String(v || '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s||'').toLowerCase();
  const typeOf = j => norm(j.jobType || j.job_type || j.type || '');
  const isRemote = j => /remote|anywhere|worldwide/i.test([j.location,j.jobType,j.description].join(' '));
  function matches(job) {
    const loc = norm(job.location);
    const countryMap = {'United States':['united states','usa','us '],'United Kingdom':['united kingdom','uk','england','scotland','wales'],'Canada':['canada'],'Germany':['germany'],'Australia':['australia'],'India':['india'],'Worldwide':['worldwide','anywhere','remote']};
    const countryOk = activeCountry === 'all' || (countryMap[activeCountry] || [norm(activeCountry)]).some(k=>loc.includes(norm(k)));
    const t = typeOf(job);
    const workOk = activeWork === 'all' || (activeWork === 'remote' ? isRemote(job) : t.includes(activeWork));
    return countryOk && workOk;
  }
  function render() {
    const filtered = allJobs.filter(matches);
    const shown = filtered.slice(0,visibleCount);
    count.textContent = `${filtered.length} ${filtered.length===1?'listing':'listings'}`;
    loadMore.hidden = filtered.length <= visibleCount;
    if (!shown.length) { results.innerHTML = `<div class="jobs-empty-state"><div class="empty-illustration">⌕</div><h3>No matching listings found</h3><p>Try a different keyword, location or filter.</p></div>`; return; }
    results.innerHTML = shown.map(job => {
      const company = job.company || 'Company not listed';
      const mark = esc((company.match(/[A-Za-z0-9]/)||['J'])[0].toUpperCase());
      const meta = [job.location,job.jobType,job.salary].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
      const description = String(job.description||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,170);
      const posted = job.postedAt ? esc(job.postedAt) : '';
      return `<article class="job-result-card"><div class="job-card-top"><span class="company-mark">${mark}</span><span class="job-source">${esc(job.source||'Public listing')}</span></div><h3>${esc(job.title||'Untitled position')}</h3><div class="job-company">${esc(company)}</div><div class="job-meta">${meta}</div>${description?`<p class="job-desc">${esc(description)}${description.length>=170?'…':''}</p>`:''}<div class="job-card-footer"><small>${posted}</small><a href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">View original listing ↗</a></div></article>`;
    }).join('');
  }
  async function search() {
    const q = $('#jobQuery').value.trim(), location = $('#jobLocation').value.trim();
    const button = $('#jobSearchBtn'); button.disabled = true; button.textContent = 'Searching…';
    status.textContent = 'Checking connected public job sources…'; count.textContent = 'Searching';
    results.innerHTML = `<div class="jobs-empty-state"><div class="empty-illustration">⌕</div><h3>Finding relevant opportunities</h3><p>Please wait while available sources respond.</p></div>`;
    visibleCount = 10;
    try {
      const params = new URLSearchParams(); if(q)params.set('q',q);if(location)params.set('location',location);
      const response = await fetch('/api/jobs?'+params.toString(),{headers:{'Accept':'application/json'}});
      const data = await response.json();
      if(!response.ok) throw new Error(data.error || 'Job search is temporarily unavailable.');
      allJobs = Array.isArray(data.jobs) ? data.jobs : [];
      status.textContent = `${allJobs.length} matching public listings received from ${data.sourcesAvailable ?? 'available'} source(s).`;
      render();
      if(!allJobs.length) status.textContent = 'No listings matched this search. Try a broader keyword or location.';
    } catch(err) {
      allJobs=[];render();status.textContent = 'Could not load job listings right now. Please try again later.';count.textContent='Unavailable';
    } finally { button.disabled=false;button.innerHTML='Search jobs <span>→</span>'; }
  }
  form.addEventListener('submit',e=>{e.preventDefault();search();});
  document.querySelectorAll('[data-query]').forEach(btn=>btn.addEventListener('click',()=>{$('#jobQuery').value=btn.dataset.query;search();}));
  document.querySelectorAll('[data-work]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-work]').forEach(b=>b.classList.toggle('active',b===btn));activeWork=btn.dataset.work;visibleCount=10;render();}));
  $('#countryFilter').addEventListener('change',e=>{activeCountry=e.target.value;visibleCount=10;render();});
  loadMore.addEventListener('click',()=>{visibleCount+=10;render();});
})();
