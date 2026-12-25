(() => {
  const form = document.getElementById('resumeForm');
  if (!form) return;
  const $ = (s, root=document) => root.querySelector(s);
  const esc = value => String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const experienceList = $('#experienceList');
  const educationList = $('#educationList');
  let experienceCount = 0, educationCount = 0;
  const entryTemplate = (kind, n) => kind === 'experience'
    ? `<div class="repeat-entry"><button class="remove-entry" type="button" aria-label="Remove position">Remove</button><div class="entry-heading">POSITION ${n}</div><div class="form-grid"><label class="resume-field">Job title<input data-key="role" maxlength="100" placeholder="e.g. Project Manager"></label><label class="resume-field">Company<input data-key="company" maxlength="100" placeholder="Company name"></label><label class="resume-field">Start date<input data-key="start" maxlength="40" placeholder="Jan 2022"></label><label class="resume-field">End date<input data-key="end" maxlength="40" placeholder="Present"></label><label class="resume-field full">Key responsibilities & achievements<textarea data-key="details" rows="3" maxlength="900" placeholder="Describe your contributions and results. Use a new line for each point."></textarea></label></div></div>`
    : `<div class="repeat-entry"><button class="remove-entry" type="button" aria-label="Remove education">Remove</button><div class="entry-heading">EDUCATION ${n}</div><div class="form-grid"><label class="resume-field">Qualification<input data-key="degree" maxlength="120" placeholder="e.g. Bachelor's degree"></label><label class="resume-field">Institution<input data-key="school" maxlength="120" placeholder="School or university"></label><label class="resume-field">Year / dates<input data-key="period" maxlength="50" placeholder="2018–2022"></label><label class="resume-field">Additional detail<input data-key="detail" maxlength="160" placeholder="Optional subject or result"></label></div></div>`;
  function addEntry(kind) {
    const host = kind === 'experience' ? experienceList : educationList;
    const n = kind === 'experience' ? ++experienceCount : ++educationCount;
    host.insertAdjacentHTML('beforeend', entryTemplate(kind,n));
    host.lastElementChild.querySelector('.remove-entry').addEventListener('click', e => { e.currentTarget.closest('.repeat-entry').remove(); updatePreview(); });
  }
  function readEntries(host) { return [...host.querySelectorAll('.repeat-entry')].map(card => Object.fromEntries([...card.querySelectorAll('[data-key]')].map(el => [el.dataset.key,el.value.trim()]))); }
  function section(title, content) { return content ? `<section class="paper-section"><h3>${title}</h3>${content}</section>` : ''; }
  function updatePreview() {
    const d = Object.fromEntries(new FormData(form).entries());
    const experiences = readEntries(experienceList).filter(x => Object.values(x).some(Boolean));
    const education = readEntries(educationList).filter(x => Object.values(x).some(Boolean));
    const contact = [d.email,d.phone,d.location,d.website].filter(Boolean).map(esc).join(' &nbsp;·&nbsp; ');
    const expHtml = experiences.map(x => `<div class="paper-item"><strong>${esc(x.role || 'Position')}${x.company ? ' · '+esc(x.company) : ''}</strong><small>${esc([x.start,x.end].filter(Boolean).join(' – '))}</small>${x.details ? `<p>${esc(x.details)}</p>` : ''}</div>`).join('');
    const eduHtml = education.map(x => `<div class="paper-item"><strong>${esc(x.degree || 'Qualification')}${x.school ? ' · '+esc(x.school) : ''}</strong><small>${esc(x.period)}</small>${x.detail ? `<p>${esc(x.detail)}</p>` : ''}</div>`).join('');
    const skills = (d.skills || '').split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
    const skillsHtml = skills.length ? `<p>${skills.map(esc).join(' &nbsp;·&nbsp; ')}</p>` : '';
    const extras = d.extras ? `<p>${esc(d.extras)}</p>` : '';
    const html = `<header class="paper-header"><h2>${esc(d.name || 'Your Name')}</h2>${d.title ? `<div class="paper-title">${esc(d.title)}</div>` : ''}${contact ? `<div class="paper-contact">${contact}</div>` : ''}</header>${section('Professional Summary',d.summary ? `<p>${esc(d.summary)}</p>` : '')}${section('Work Experience',expHtml)}${section('Education',eduHtml)}${section('Key Skills',skillsHtml)}${section('Certifications & Achievements',extras)}`;
    $('#resumePreview').innerHTML = html;
  }
  $('#addExperience').addEventListener('click',()=>addEntry('experience'));
  $('#addEducation').addEventListener('click',()=>addEntry('education'));
  $('#updatePreview').addEventListener('click',()=>{ if (!form.reportValidity()) return; updatePreview(); $('#resumePreview').scrollIntoView({behavior:'smooth',block:'start'}); });
  $('#downloadPdf').addEventListener('click',()=>{ if (!form.reportValidity()) return; updatePreview(); window.print(); });
  form.addEventListener('input',updatePreview);
  form.addEventListener('reset',()=>setTimeout(()=>{experienceList.innerHTML='';educationList.innerHTML='';experienceCount=0;educationCount=0;addEntry('experience');addEntry('education');updatePreview();},0));
  addEntry('experience'); addEntry('education');
  updatePreview();
})();
