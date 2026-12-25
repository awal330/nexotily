
const SOURCES = [
  {
    name: "Jobicy",
    url: "https://jobicy.com/api/jobs?count=100",
    website: "https://jobicy.com"
  },
  {
    name: "Arbeitnow",
    url: "https://www.arbeitnow.com/api/job-board-api",
    website: "https://www.arbeitnow.com"
  }
];

const clean = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
};

function normalize(job, source) {
  const salary =
    job.salary ||
    job.salary_range ||
    job.compensation ||
    (
      job.salaryMin || job.salaryMax
        ? `${job.salaryCurrency || ""} ${job.salaryMin || ""} - ${job.salaryMax || ""} ${job.salaryPeriod || ""}`
        : ""
    );

  const types = Array.isArray(job.jobType)
    ? job.jobType.join(", ")
    : Array.isArray(job.job_type)
      ? job.job_type.join(", ")
      : (
          job.jobType ||
          job.job_type ||
          job.employment_type ||
          job.type ||
          ""
        );

  const description = clean(
    job.jobDescription ||
    job.description ||
    job.jobExcerpt ||
    job.job_desc ||
    ""
  );

  return {
    id: String(job.id || job.slug || job.url || job.job_url || ""),
    title: clean(
      job.jobTitle ||
      job.title ||
      job.position ||
      job.job_title
    ),
    company: clean(
      job.companyName ||
      job.company_name ||
      job.company ||
      job.employer_name
    ),
    location: clean(
      job.jobGeo ||
      job.candidate_required_location ||
      job.location ||
      job.jobLocation ||
      job.country ||
      (job.remote ? "Remote" : "")
    ) || "Location not specified",

    url: job.url || job.job_url || job.jobUrl || job.apply_url || "",
    source: source.name,
    sourceWebsite: source.website,
    companyLogo: job.companyLogo || job.company_logo || "",
    description,
    jobType: clean(types),
    salary: clean(salary),
    postedAt: clean(
      job.pubDate ||
      job.pub_date ||
      job.created_at ||
      job.createdAt ||
      job.date ||
      ""
    ),
    remote: Boolean(
      job.remote ||
      job.jobGeo?.toLowerCase?.().includes("remote") ||
      job.location?.toLowerCase?.().includes("remote")
    )
  };
}

function matchesType(job, type) {
  if (!type) return true;

  const value = job.jobType.toLowerCase();
  const selected = type.toLowerCase();

  if (selected === "remote") return job.remote || job.location.toLowerCase().includes("remote");
  if (selected === "full-time") return value.includes("full");
  if (selected === "part-time") return value.includes("part");
  if (selected === "contract") return value.includes("contract");

  return value.includes(selected);
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  const q = (url.searchParams.get("q") || "").toLowerCase().trim();
  const location = (url.searchParams.get("location") || "").toLowerCase().trim();
  const country = (url.searchParams.get("country") || "").toLowerCase().trim();
  const type = (url.searchParams.get("type") || "").toLowerCase().trim();

  const settled = await Promise.allSettled(
    SOURCES.map(async (source) => {
      const response = await fetch(source.url, {
        headers: { Accept: "application/json" },
        cf: {
          cacheTtl: 900,
          cacheEverything: true
        }
      });

      if (!response.ok) {
        throw new Error(`${source.name}: HTTP ${response.status}`);
      }

      const data = await response.json();

      const list = Array.isArray(data.jobs)
        ? data.jobs
        : Array.isArray(data.data)
          ? data.data
          : [];

      return list
        .map(job => normalize(job, source))
        .filter(job => job.title && job.url);
    })
  );

  const available = settled.filter(
    result => result.status === "fulfilled"
  ).length;

  const failedSources = settled
    .filter(result => result.status === "rejected")
    .map((result, index) => SOURCES[index].name);

  let jobs = settled
    .filter(result => result.status === "fulfilled")
    .flatMap(result => result.value);

  if (q) {
    jobs = jobs.filter(job =>
      `${job.title} ${job.company} ${job.description}`
        .toLowerCase()
        .includes(q)
    );
  }

  if (location) {
    jobs = jobs.filter(job =>
      job.location.toLowerCase().includes(location)
    );
  }

  if (country) {
    jobs = jobs.filter(job =>
      job.location.toLowerCase().includes(country)
    );
  }

  if (type) {
    jobs = jobs.filter(job => matchesType(job, type));
  }

  const seen = new Set();

  jobs = jobs.filter(job => {
    const key = job.url.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  jobs.sort((a, b) =>
    new Date(b.postedAt || 0) - new Date(a.postedAt || 0)
  );

  return Response.json(
    {
      success: available > 0,
      jobs: jobs.slice(0, 100),
      total: jobs.length,
      sourcesAvailable: available,
      sourcesTotal: SOURCES.length,
      failedSources,
      message: available === 0
        ? "Job services are temporarily unavailable."
        : ""
    },
    {
      headers: {
        "Cache-Control": "public, max-age=900",
        "Access-Control-Allow-Origin": "*"
      }
    }
  );
}
