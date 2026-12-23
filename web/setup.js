const account = document.documentElement.dataset.account;
const keyFor = (name) => (account === "local" ? name : name + ":" + account);
const profileKey = keyFor("fork-profile");
let profile = JSON.parse(localStorage.getItem(profileKey) || "null");
const guided = () => document.body.classList.contains("setup");
function leaveSetup() {
  document.body.classList.remove("setup");
  $("welcome").hidden = true;
  $("welcome").innerHTML = "";
  history.replaceState(null, "", location.pathname);
  fit();
}
function freshSetup() {
  guide(0, { name: "", target: "", preferred: "", focus: [], goal: "" });
  $("about").querySelector("p").textContent =
    "Start fresh. Your saved maps stay here, and your profile updates when you finish Priorities.";
  $("preferred").focus({ preventScroll: true });
}
function guide(
  step = 0,
  draft = profile || { name: "", target: "", focus: [], goal: "" },
) {
  const area = $("welcome");
  area.hidden = false;
  document.body.classList.add("setup");
  const signout =
    account === "local" ? "index.html" : "/signout-with-chatgpt?return_to=%2F";
  area.innerHTML =
    '<div class="setupTop"><a href="index.html">⑂　Fork</a><span class="grow"></span><a target="_top" href="' +
    signout +
    '">' +
    (account === "local" ? "Home" : "Sign out") +
    '</a></div><div class="flow"><div class="steps">' +
    ["About you", "Priorities", "Job offers"]
      .map(
        (t, i) =>
          '<span class="' +
          (i <= step ? "done" : "") +
          '">' +
          (i + 1) +
          "　" +
          t +
          "</span>",
      )
      .join("") +
    '</div><div id="stepContent"></div></div>';
  const content = $("stepContent");
  if (step === 2) {
    content.innerHTML =
      '<button id="backSetup" class="plain">← Priorities</button><h1>Add your two jobs</h1><p>Use a few sentences, a complete job post or a PDF for each role.</p><div id="uploadStep"></div>';
    $("backSetup").onclick = () => guide(1, draft);
    openJobs($("uploadStep"), draft);
    window.scrollTo(0, 0);
    return;
  }
  const picks = [
    "Compensation",
    "Flexibility",
    "Career growth",
    "Work-life balance",
    "Benefits",
  ];
  const descriptions = [
    "Pay and bonuses",
    "Remote or hybrid work",
    "Mentoring and learning",
    "Hours and time off",
    "Health and retirement",
  ];
  const heading =
    step === 0
      ? "A little about you"
      : draft.name
        ? esc(draft.name) + ", what matters most?"
        : "What matters most?";
  content.innerHTML =
    '<form id="about"><h1>' +
    heading +
    "</h1>" +
    (step === 0
      ? '<p>Give Fork a little context for your recommendations. All fields are optional.</p><label>First name<input autocomplete="given-name" id="first" maxlength="35" placeholder="Alex"></label><label>What kind of role are you looking for?<input id="target" maxlength="85" placeholder="A first software engineering internship"></label><label>Preferred city (optional)<input id="preferred" maxlength="100" placeholder="Choose a city for location scoring"></label><small>Matching cities score 10 and others score 0. Remote or unknown locations stay unscored.</small>'
      : '<p>Pick your top priorities, or leave them all equal. You can adjust them on the map.</p><div class="picks">' +
        picks
          .map(
            (name, i) =>
              '<button type="button" aria-pressed="' +
              draft.focus.includes(i) +
              '"><b>' +
              name +
              "</b><small>" +
              descriptions[i] +
              "</small></button>",
          )
          .join("") +
        '</div><label>Anything else? <small>Optional</small><input id="extra" maxlength="130" placeholder="I want to learn from a senior engineer"></label>') +
    '<div class="row actions"><button type="button" id="backSetup">Back</button><span class="grow"></span><button class="primary">Continue　→</button></div><small>Profile and maps are saved in this browser.</small></form>';
  if (step === 0) {
    $("first").value = draft.name;
    $("target").value = draft.target;
    $("preferred").value = draft.preferred || "";
    cityInput($("preferred"), false);
    const preview = document.createElement("p");
    preview.setAttribute("role", "status");
    $("preferred").parentElement.after(preview);
    const update = () => {
      const city = lookupCity($("preferred").value);
      preview.textContent = city ? "✓ " + cityLabel(city) : "";
      preview.hidden = !city;
    };
    $("preferred").addEventListener("input", update);
    update();
  } else {
    $("extra").value = draft.goal;
    area.querySelectorAll(".picks button").forEach(
      (b, i) =>
        (b.onclick = () => {
          const picked = b.getAttribute("aria-pressed") !== "true";
          b.setAttribute("aria-pressed", String(picked));
          draft.focus = picked
            ? [...draft.focus, i]
            : draft.focus.filter((k) => k !== i);
        }),
    );
  }
  $("backSetup").onclick = () => {
    if (step) {
      draft.goal = $("extra").value.trim();
      guide(0, draft);
    } else if (profile) {
      leaveSetup();
    } else location.href = "index.html";
  };
  $("about").onsubmit = (e) => {
    e.preventDefault();
    if (step === 0) {
      draft.name = $("first").value.trim();
      draft.target = $("target").value.trim();
      draft.preferred = asPlace($("preferred").value);
      guide(1, draft);
    } else {
      draft.goal = $("extra").value.trim();
      profile = structuredClone(draft);
      localStorage.setItem(profileKey, JSON.stringify(profile));
      guide(2, draft);
    }
  };
  window.scrollTo(0, 0);
}
function profileGoal(draft) {
  return [
    draft.target,
    draft.focus.map((i) => factors[i][0]).join(", "),
    draft.goal,
  ]
    .filter(Boolean)
    .join(". ");
}
