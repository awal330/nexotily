const SOURCES = [
  { name: "Jobicy", url: "https://jobicy.com/api/v2/remote-jobs?count=50" },
  { name: "Arbeitnow", url: "https://www.arbeitnow.com/api/job-board-api" },
  { name: "Remotive", url: "https://remotive.com/api/remote-jobs?limit=50" }
];
export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").toLowerCase();
  const location = (url.searchParams.get("location") || "").toLowerCase();
  const settled = await Promise.allSettled(SOURCES.map(async source => {
    const response = await fetch(source.url, { headers: { "Accept": "application/json" } });
    if (!response.ok) throw new Error(source.name + " returned " + response.status);
    const data = await response.json();
    const list = Array.isArray(data.jobs) ? data.jobs : (Array.isArray(data.data) ? data.data : []);
    return list.map(job => ({
      title: String(job.title || job.position || ""),
      company: String(job.company_name || job.companyName || job.company || ""),
      location: String(job.candidate_required_location || job.location || job.jobLocation || job.jobGeo || "Remote"),
      url: String(job.url || job.job_url || job.jobUrl || ""),
      source: source.name,
      description: String(job.description || job.jobDescription || "")
    }));
  }));
  const seen = new Set();
  const jobs = settled.flatMap(result => result.status === "fulfilled" ? result.value : [])
    .filter(job => job.url && /^https?:\\/\\//i.test(job.url))
    .filter(job => !q || (job.title+" "+job.company+" "+job.description+" "+job.location).toLowerCase().includes(q))
    .filter(job => !location || job.location.toLowerCase().includes(location))
    .filter(job => { if (seen.has(job.url)) return false; seen.add(job.url); return true; })
    .slice(0, 100);
  return Response.json({ jobs, sourcesAvailable: settled.filter(x=>x.status==="fulfilled").length }, {
    headers: { "Cache-Control": "public, max-age=900", "Access-Control-Allow-Origin": "*" }
  });
}
