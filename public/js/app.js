(() => {
 const groups = window.NEXOTILY_TOOL_GROUPS || [];
 const root = document.getElementById('toolGroups');
 if (!root) return;
 const all = groups.flatMap(g => g.tools);
 const render = (query='') => {
   root.innerHTML = '';
   let count = 0;
   groups.forEach(group => {
     const matches = group.tools.filter(t => (t.name+' '+t.desc).toLowerCase().includes(query.toLowerCase()));
     if (!matches.length) return;
     count += matches.length;
     const section = document.createElement('section'); section.className='tool-group';
     const h = document.createElement('h3'); h.textContent=group.name; section.append(h);
     const grid = document.createElement('div'); grid.className='tool-grid';
     matches.forEach(t => {
       const a=document.createElement('a'); a.className='tool-card';
       a.href = t.slug==='resume-maker' ? '/tools/resume-maker.html' : t.slug==='job-search' ? '#jobs' : '/tools/'+t.slug+'.html';
       const icon=document.createElement('span'); icon.className='tool-icon'; icon.textContent=t.icon;
       const copy=document.createElement('span'); const b=document.createElement('b'); b.textContent=t.name; const small=document.createElement('small'); small.textContent=t.desc;
       copy.append(b,small); a.append(icon,copy); grid.append(a);
     });
     section.append(grid); root.append(section);
   });
   document.getElementById('toolCount').textContent = count+' tools';
 };
 render();
 document.getElementById('toolSearch')?.addEventListener('input',e=>render(e.target.value));
 document.getElementById('menuToggle')?.addEventListener('click',()=>document.getElementById('mainNav').classList.toggle('open'));
 document.getElementById('year').textContent = new Date().getFullYear();

 const jobBtn=document.getElementById('jobSearchBtn');
 jobBtn?.addEventListener('click', async()=>{
   const q=document.getElementById('jobQuery').value.trim(), loc=document.getElementById('jobLocation').value.trim();
   const status=document.getElementById('jobStatus'), results=document.getElementById('jobResults');
   status.textContent='Searching job sources…'; results.innerHTML='';
   try {
     const params=new URLSearchParams({q,location:loc});
     const response=await fetch('/api/jobs?'+params);
     const data=await response.json();
     if(!response.ok) throw new Error(data.error||'Job search failed');
     status.textContent=`${data.jobs.length} listings found. Listings are provided by external sources.`;
     if(!data.jobs.length){results.innerHTML='<div class="empty">No matching listings found. Try another keyword or location.</div>';return;}
     data.jobs.forEach(job=>{
       const card=document.createElement('article');card.className='job-card';
       const h=document.createElement('h3');h.textContent=job.title||'Untitled role';
       const p=document.createElement('p');p.textContent=[job.company,job.location,job.source].filter(Boolean).join(' · ');
       const a=document.createElement('a');a.href=job.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='View listing →';
       card.append(h,p,a);results.append(card);
     });
   } catch(err){status.textContent='Could not load jobs right now: '+err.message;}
 });
})();
