const boards = {
  stripe: "Stripe",
  cloudflare: "Cloudflare",
  datadog: "Datadog",
  figma: "Figma",
  mongodb: "MongoDB",
  verkada: "Verkada",
  robinhood: "Robinhood",
  lyft: "Lyft",
};
const feed = new Map(),
  picks = new Map();
let loading = false,
  failed = 0,
  loadedAt = 0;
async function greenhouse(board, path = "") {
  const response = await fetch(
    "https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs" + path,
    { credentials: "omit", signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) throw Error("Posting unavailable");
  return response.json();
}
function plainPosting(html) {
  const decoder = document.createElement("textarea");
  function decode(s) {
    decoder.innerHTML = s.replaceAll("<", "&lt;");
    return decoder.value;
  }
  return decode(
    decode(html)
      .replace(/<\/?(?:p|div|br|li|h\d|tr)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[^\S\n]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}
async function posting(j) {
  if (!j.description) {
    const data = await greenhouse(j.board, "/" + j.id);
    const description = plainPosting(data.content || "");
    if (description.length < 20) throw Error("No description");
    j.description = description;
  }
  return j.description;
}
function discover() {
  document.body.classList.add("searching");
  window.scrollTo(0, 0);
  if (!loading && Date.now() - loadedAt > 300000) refreshJobs();
  else listJobs();
}
async function refreshJobs() {
  loading = true;
  failed = 0;
  feed.clear();
  $("refreshJobs").disabled = true;
  listJobs();
  await Promise.all(
    Object.entries(boards).map(async ([board, company]) => {
      try {
        const { jobs } = await greenhouse(board);
        for (const job of jobs) {
          if (
            !/\b(?:interns?|internships?|co[- ]op)\b/i.test(job.title) ||
            /intern program manager/i.test(job.title) ||
            !Number.isSafeInteger(job.id) ||
            !/^https:\/\//i.test(job.absolute_url)
          )
            continue;
          const key = board + "-" + job.id;
          feed.set(key, {
            key,
            board,
            company,
            id: job.id,
            title: plainPosting(job.title),
            city:
              (job.location?.name === "In-Office" &&
                job.title.match(/ - ([^,]+, [A-Z]{2})$/)?.[1]) ||
              job.location?.name ||
              "Location unspecified",
            url: job.absolute_url,
            updated: Date.parse(job.updated_at) || 0,
          });
        }
      } catch {
        failed++;
      }
      listJobs();
    }),
  );
  for (const key of picks.keys())
    if (!feed.has(key)) picks.delete(key);
    else picks.set(key, feed.get(key));
  loadedAt = Date.now();
  loading = false;
  $("refreshJobs").disabled = false;
  listJobs();
}
function listJobs() {
  const query = $("roleSearch").value.toLowerCase().trim().split(/\s+/);
  const city = $("citySearch").value.trim().toLowerCase();
  const jobs = [...feed.values()]
    .filter(
      (j) =>
        query.every((word) =>
          (j.title + " " + j.company).toLowerCase().includes(word),
        ) &&
        j.city.toLowerCase().includes(city) &&
        (!$("employer").value || j.board === $("employer").value),
    )
    .sort((a, b) => b.updated - a.updated);
  $("jobCount").textContent =
    jobs.length +
    " openings" +
    (loading
      ? " · Checking employer boards…"
      : failed
        ? " · " + failed + " boards unavailable"
        : " · Recently updated first");
  $("openings").innerHTML =
    jobs
      .map(
        (j) => `<article class="opening">
    <div class="row"><b class="badge">${j.company[0]}</b><strong>${j.company}</strong><span class="grow"></span><small>${j.updated ? "Updated " + new Date(j.updated).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : ""}</small></div>
    <h3><button data-view="${j.key}">${esc(j.title)}</button></h3>
    <div class="jobCity">${esc(j.city)}</div>
    <div class="row"><button data-view="${j.key}">Details</button><span class="grow"></span><button data-pick="${j.key}" aria-pressed="${picks.has(j.key)}" ${picks.size === 2 && !picks.has(j.key) ? "disabled" : ""}>${picks.has(j.key) ? "✓ Selected" : "+ Compare"}</button></div></article>`,
      )
      .join("") ||
    (loading
      ? ""
      : failed === Object.keys(boards).length
        ? "Couldn’t reach the job boards. Try refreshing."
        : "No matching openings. Try a broader search.");
  $("tray").hidden = !picks.size;
  $("chosen").innerHTML = [...picks.values()]
    .map(
      (j) =>
        `<button data-pick="${j.key}" title="Remove ${esc(j.title)}">${j.company} · ${esc(j.title)} ×</button>`,
    )
    .join("");
  $("compareJobs").textContent =
    picks.size === 2 ? "Compare both →" : "Compare with my offer";
  $("compareJobs").disabled = loading;
}
function toggleJob(j) {
  if (!j) return;
  if (picks.has(j.key)) picks.delete(j.key);
  else if (picks.size < 2) picks.set(j.key, j);
  $("searchStatus").textContent = "";
  listJobs();
}
async function viewPosting(j) {
  const box = $("listing");
  box.innerHTML = `<div class="row"><strong>${j.company}</strong><span class="grow"></span><button id="closeListing">Close</button></div><h2>${esc(j.title)}</h2><p>${esc(j.city)}</p><div class="row"><a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">Employer posting ↗</a><button class="primary" id="pickListing" ${picks.size === 2 && !picks.has(j.key) ? "disabled" : ""}>${picks.has(j.key) ? "Remove" : "Add to comparison"}</button></div><p id="listingText">Loading description…</p>`;
  $("closeListing").onclick = () => box.close();
  $("pickListing").onclick = () => {
    toggleJob(j);
    box.close();
  };
  box.showModal();
  box.scrollTop = 0;
  const target = $("listingText");
  try {
    target.textContent = await posting(j);
  } catch {
    target.textContent =
      "Description unavailable. Check the employer posting for current details.";
  }
}
async function comparePicks() {
  const jobs = [...picks.values()];
  const status = $("searchStatus");
  status.textContent = "Reading job descriptions…";
  $("compareJobs").disabled = true;
  try {
    const texts = await Promise.all(jobs.map(posting));
    if (
      guided() ||
      !document.body.classList.contains("searching") ||
      jobs.length !== picks.size ||
      jobs.some((j) => !picks.has(j.key))
    )
      return;
    status.textContent = "";
    if (jobs.length === 1) {
      $("jobsBtn").click();
      const j = jobs[0];
      $("stepContent").querySelector("h1").textContent =
        "Compare with your offer";
      $("stepContent").querySelector("p").textContent =
        "Job A is filled in. Paste your offer or upload a PDF under Job B.";
      $("job0").value = j.company + " · " + j.title + "\n" + texts[0];
      $("job0").dataset.original = $("job0").value;
      $("job0").dataset.link = j.url;
      $("city0").value = j.city;
      $("job1").focus();
      return;
    }
    const options = jobs.map((j, i) => ({
      ...quickJob(texts[i], i),
      n: j.company + " · " + j.title,
      d: j.city,
      place: j.city,
      postingUrl: j.url,
    }));
    const next = makeJobs(options, profile ? profileGoal(profile) : "", false);
    next.name =
      jobs.map((j) => j.company).join(" vs ") +
      " · " +
      jobs[0].title.slice(0, 26);
    next.preferred = profile?.preferred || "";
    if (profile?.focus.length)
      next.w = next.p.map((_, i) => (profile.focus.includes(i) ? 60 : 20));
    scorePlaces(next);
    switchMap(db.a.push(next) - 1);
    $("compareBtn").click();
  } catch {
    status.textContent =
      "Couldn’t compare these roles. Check the postings or refresh and try again.";
  } finally {
    $("compareJobs").disabled = false;
  }
}
function initSearch() {
  for (const [key, name] of Object.entries(boards))
    $("employer").add(new Option(name, key));
  for (const id of ["roleSearch", "citySearch", "employer"])
    $(id).oninput = listJobs;
  $("discover").onclick = (e) => {
    const { view, pick } = e.target.dataset;
    if (view) viewPosting(feed.get(view));
    if (pick) toggleJob(feed.get(pick) || picks.get(pick));
  };
  $("compareJobs").onclick = comparePicks;
  $("refreshJobs").onclick = refreshJobs;
  $("myMaps").onclick = () => switchMap(db.i);
  $("offer").onclick = () => $("jobsBtn").click();
  $("findJobs").onclick = discover;
  $("personalize").onclick = () =>
    guide(0, profile ? structuredClone(profile) : undefined);
}
