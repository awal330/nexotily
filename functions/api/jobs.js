const SOURCES = [
  { name: 'Jobicy', url: 'https://jobicy.com/api/v2/remote-jobs?count=50' },
  { name: 'Arbeitnow', url: 'https://www.arbeitnow.com/api/job-board-api' },
  { name: 'Remotive', url: 'https://remotive.com/api/remote-jobs?limit=50' }
];
const text = value => typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
function normalize(job, source) {
  return {
    title: text(job.title || job.position || job.job_title),
    company: text(job.company_name || job.companyName || job.company || job.employer_name),
    location: text(job.candidate_required_location || job.location || job.jobLocation || job.jobGeo || job.country || (job.remote ? 'Remote' : '')) || 'Location not specified',
    url: job.url || job.job_url || job.jobUrl || job.apply_url || '',
    source,
    description: text(job.description || job.jobDescription || job.job_desc || ''),
    jobType: text(Array.isArray(job.job_type) ? job.job_type.join(', ') : (job.job_type || job.jobType || job.employment_type || job.type || '')),
    salary: text(job.salary || job.salary_range || job.compensation || ''),
    postedAt: text(job.pub_date || job.created_at || job.createdAt || job.date || '')
  };
}
export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').toLowerCase().trim();
  const location = (url.searchParams.get('location') || '').toLowerCase().trim();
  const settled = await Promise.allSettled(SOURCES.map(async source => {
    const response = await fetch(source.url, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 900, cacheEverything: true } });
    if (!response.ok) throw new Error(`${source.name} returned ${response.status}`);
    const data = await response.json();
    const list = Array.isArray(data.jobs) ? data.jobs : Array.isArray(data.data) ? data.data : [];
    return list.map(job => normalize(job, source.name));
  }));
  const jobs = settled.flatMap(result => result.status === 'fulfilled' ? result.value : [])
    .filter(job => job.url && (!q || `${job.title} ${job.company} ${job.description}`.toLowerCase().includes(q)))
    .filter(job => !location || job.location.toLowerCase().includes(location))
    .filter((job, index, list) => list.findIndex(other => other.url === job.url) === index)
    .slice(0, 100);
  return Response.json({ jobs, sourcesAvailable: settled.filter(x => x.status === 'fulfilled').length }, {
    headers: { 'Cache-Control': 'public, max-age=900', 'Access-Control-Allow-Origin': '*' }
  });
}
