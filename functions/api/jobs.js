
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
  },
  {
    name: "Remotive",
    url: "https://remotive.com/api/remote-jobs?limit=100",
    website: "https://remotive.com"
  }
];

const MAX_RESULTS = 100;
const CACHE_TTL = 900;

function clean(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return "";
  }

  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) =>
      String.fromCodePoint(Number(n))
    )
    .replace(/\s+/g, " ")
    .trim();
}

function firstValue(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return "";
}

function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function normalize(job, source) {
  const rawType = firstValue(
    job.jobType,
    job.job_type,
    job.employment_type,
    job.job_type_name,
    job.type
  );

  const jobType = Array.isArray(rawType)
    ? rawType.map(clean).filter(Boolean).join(", ")
    : clean(rawType);

  const rawDescription = firstValue(
    job.jobDescription,
    job.description,
    job.jobExcerpt,
    job.job_desc,
    job.content
  );

  const salary = clean(firstValue(
    job.salary,
    job.salary_range,
    job.compensation,
    job.salaryRange,
    (
      job.salaryMin || job.salaryMax
        ? `${job.salaryCurrency || ""} ${job.salaryMin || ""} - ${job.salaryMax || ""} ${job.salaryPeriod || ""}`
        : ""
    )
  ));

  const rawLocation = clean(firstValue(
    job.jobGeo,
    job.candidate_required_location,
    job.location,
    job.jobLocation,
    job.country,
    job.job_location
  ));

  const remote = Boolean(
    job.remote ||
    job.is_remote ||
    /remote|worldwide|anywhere/i.test(
      `${rawLocation} ${jobType} ${clean(rawDescription)}`
    )
  );

  const location = rawLocation ||
    (remote ? "Remote" : "Location not specified");

  const postedAt = clean(firstValue(
    job.pubDate,
    job.pub_date,
    job.created_at,
    job.createdAt,
    job.date,
    job.publication_date,
    job.publicationDate
  ));

  return {
    id: clean(firstValue(
      job.id,
      job.slug,
      job.url,
      job.job_url,
      job.jobUrl
    )),
    title: clean(firstValue(
      job.jobTitle,
      job.title,
      job.position,
      job.job_title
    )),
    company: clean(firstValue(
      job.companyName,
      job.company_name,
      job.company,
      job.employer_name,
      job.organization
    )),
    location,
    country: clean(firstValue(
      job.country,
      job.job_country,
      job.country_name
    )),
    url: safeUrl(firstValue(
      job.url,
      job.job_url,
      job.jobUrl,
      job.apply_url,
      job.application_url
    )),
    source: source.name,
    sourceWebsite: source.website,
    companyLogo: safeUrl(firstValue(
      job.companyLogo,
      job.company_logo,
      job.companyLogoUrl,
      job.logo
    )),
    description: clean(rawDescription),
    jobType,
    salary,
    postedAt,
    remote
  };
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const COUNTRY_ALIASES = {
  "united states": ["united states", "usa", "u.s.a", "us"],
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
  "pakistan": ["pakistan"],
  "worldwide": ["worldwide", "anywhere", "global"]
};

function matchesCountry(job, selectedCountry) {
  if (!selectedCountry || selectedCountry === "all") {
    return true;
  }

  const selected = normalizeText(selectedCountry);
  const aliases = COUNTRY_ALIASES[selected] || [selected];

  const searchable = normalizeText(
    `${job.location} ${job.country} ${job.description}`
  );

  if (selected === "worldwide") {
    return job.remote ||
      aliases.some(alias => searchable.includes(alias));
  }

  // Whole words only. "us" is also an ordinary word, so never look for it in descriptions.
  const place = ` ${normalizeText(`${job.location} ${job.country}`)} `;

  return aliases.some(alias => {
    const term = ` ${normalizeText(alias)} `;
    return place.includes(term) ||
      (alias !== "us" && ` ${searchable} `.includes(term));
  });
}

function matchesType(job, selectedType) {
  if (!selectedType || selectedType === "all") {
    return true;
  }

  const type = normalizeText(job.jobType);
  const location = normalizeText(job.location);
  const selected = normalizeText(selectedType);

  if (selected === "remote") {
    return job.remote ||
      /remote|worldwide|anywhere/.test(location);
  }

  if (selected === "hybrid") {
    return /hybrid/.test(`${type} ${location}`);
  }

  if (selected === "on-site" || selected === "onsite") {
    return /on site|onsite|office based/.test(`${type} ${location}`);
  }

  if (selected === "full-time") {
    return /full time|fulltime|permanent/.test(type);
  }

  if (selected === "part-time") {
    return /part time|parttime/.test(type);
  }

  if (selected === "contract") {
    return /contract|freelance|temporary|internship/.test(type);
  }

  return type.includes(selected);
}

function extractJobs(data, source) {
  let list = [];

  if (Array.isArray(data)) {
    list = data;
  } else if (Array.isArray(data?.jobs)) {
    list = data.jobs;
  } else if (Array.isArray(data?.data)) {
    list = data.data;
  }

  return list
    .map(job => normalize(job, source))
    .filter(job => job.title && job.url);
}

async function fetchSource(source) {
  const response = await fetch(source.url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Nexotily-Global-Job-Search/1.0"
    },
    cf: {
      cacheTtl: CACHE_TTL,
      cacheEverything: true
    }
  });

  if (!response.ok) {
    throw new Error(`${source.name} returned HTTP ${response.status}`);
  }

  const data = await response.json();
  return extractJobs(data, source);
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  const q = normalizeText(url.searchParams.get("q"));
  const location = normalizeText(url.searchParams.get("location"));
  const country = url.searchParams.get("country") || "all";
  const type = url.searchParams.get("type") || "all";
  const company = normalizeText(url.searchParams.get("company"));

  const settled = await Promise.allSettled(
    SOURCES.map(source => fetchSource(source))
  );

  const jobs = [];
  const successfulSources = [];
  const failedSources = [];

  settled.forEach((result, index) => {
    const source = SOURCES[index];

    if (result.status === "fulfilled") {
      successfulSources.push(source.name);
      jobs.push(...result.value);
    } else {
      failedSources.push({
        name: source.name,
        error: String(result.reason?.message || "Source unavailable")
      });
    }
  });

  if (successfulSources.length === 0) {
    return Response.json(
      {
        success: false,
        jobs: [],
        total: 0,
        sourcesAvailable: 0,
        sourcesTotal: SOURCES.length,
        successfulSources: [],
        failedSources,
        message: "All job sources are temporarily unavailable. Please try again later."
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }

  let filtered = jobs;

  if (q) {
    filtered = filtered.filter(job =>
      normalizeText(
        `${job.title} ${job.company} ${job.description}`
      ).includes(q)
    );
  }

  if (company) {
    filtered = filtered.filter(job =>
      normalizeText(job.company).includes(company)
    );
  }

  if (location) {
    filtered = filtered.filter(job =>
      normalizeText(job.location).includes(location)
    );
  }

  if (country !== "all") {
    filtered = filtered.filter(job =>
      matchesCountry(job, country)
    );
  }

  if (type !== "all") {
    filtered = filtered.filter(job =>
      matchesType(job, type)
    );
  }

  const seen = new Set();

  filtered = filtered.filter(job => {
    const key = normalizeText(job.url);

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });

  filtered.sort((a, b) => {
    const dateA = Date.parse(a.postedAt) || 0;
    const dateB = Date.parse(b.postedAt) || 0;
    return dateB - dateA;
  });

  const total = filtered.length;

  return Response.json(
    {
      success: true,
      jobs: filtered.slice(0, MAX_RESULTS),
      total,
      sourcesAvailable: successfulSources.length,
      sourcesTotal: SOURCES.length,
      successfulSources,
      failedSources,
      message: failedSources.length
        ? "Some job sources are temporarily unavailable. Results from available sources are shown."
        : ""
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=900",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff"
      }
    }
  );
}
