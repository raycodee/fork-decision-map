// Compare like-for-like ratings. Unknown facts never become disadvantages.
const topics = {
  Location: [
    "Preferred city",
    "Outside preferred city",
    "The work location can affect housing costs, travel time and access to your support network.",
    "Which office will I report to and is relocation support available?",
  ],
  Compensation: [
    "Higher pay",
    "Lower pay",
    "Compare guaranteed pay separately from bonuses and equity.",
    "What is the guaranteed base rate, and when does it change?",
  ],
  Flexibility: [
    "More flexibility",
    "Less flexibility",
    "Office requirements can affect commute costs and where you can live.",
    "How many days must I be on site, and who chooses them?",
  ],
  "Career growth": [
    "Stronger growth fit",
    "Weaker growth fit",
    "Regular feedback and training can affect how quickly you build skills.",
    "Who would mentor me, and how often would we meet?",
  ],
  "Work-life balance": [
    "Better schedule fit",
    "Tougher schedule",
    "Weekend shifts or on-call duties can reduce predictable time off.",
    "How often did this team work outside normal hours last month?",
  ],
  Benefits: [
    "Stronger benefits fit",
    "Weaker benefits fit",
    "Premiums, deductibles and eligibility dates can change the value of a package.",
    "Can I see the benefits summary and employee costs?",
  ],
};
function tradeoffs(map, index) {
  const role = map.o[index],
    others = map.o.filter((o) => o !== role);
  const groups = { pros: [], cons: [], check: [] };
  const weights = sharedWeights(map),
    total = weights.reduce((a, b) => a + b, 0);
  map.p.forEach((name, k) => {
    const value = role.r[k],
      peers = others.filter((o) => o.r[k] != null);
    const peer = peers.sort((a, b) => b.r[k] - a.r[k])[0];
    const comparable = value != null && peer && peers.length === others.length;
    const delta = comparable ? value - peer.r[k] : 0;
    const kind = delta > 0 ? "pros" : delta < 0 ? "cons" : "check";
    const topic = Object.hasOwn(topics, name)
      ? topics[name]
      : [
          name,
          name,
          "Consider how this factor affects your day-to-day experience.",
          "How does this work in practice?",
        ];
    let title = delta ? topic[delta > 0 ? 0 : 1] : name;
    let reason =
      value == null
        ? "No verified rating for this role."
        : !comparable
          ? "There is no matching rating for every other role."
          : "The top comparable ratings are equal.";
    if (delta) {
      reason = value + "/10 versus " + peer.r[k] + "/10 for " + peer.n + ".";
      if (name === "Compensation") {
        const a = salary(String(role.evidence?.[k] || "")),
          b = salary(String(peer.evidence?.[k] || ""));
        if (
          a &&
          b &&
          a.unit === b.unit &&
          Math.sign(a.value - b.value) === Math.sign(delta)
        ) {
          title =
            "$" +
            Math.abs(a.value - b.value).toLocaleString("en-US") +
            " " +
            (delta > 0 ? "more" : "less") +
            " / " +
            a.unit;
          reason +=
            " Based on the first comparable amounts listed. Confirm the actual offer.";
        }
      }
    }
    const impact = total ? (delta * weights[k]) / total : 0;
    groups[kind].push({
      k,
      name,
      title,
      reason,
      impact,
      why: topic[2],
      ask: topic[3],
      peer,
      missing: value == null || !comparable,
    });
  });
  for (const items of Object.values(groups))
    items.sort(
      (a, b) =>
        Number(b.missing) - Number(a.missing) ||
        Math.abs(b.impact) - Math.abs(a.impact),
    );
  return groups;
}
const labels = { pros: "Pros", cons: "Cons", check: "To review" };
function branchLabel(kind, items) {
  const headline =
    items[0]?.title ||
    (kind === "pros" ? "No clear advantage" : "No clear downside");
  return (
    '<span class="branchTag">' +
    (kind === "pros" ? "＋" : "−") +
    " " +
    labels[kind] +
    " · " +
    items.length +
    '</span><span class="branchTitle">' +
    esc(headline) +
    '</span><span class="chevron">›</span>'
  );
}
function showInsights(index, selected) {
  const o = m.o[index],
    groups = tradeoffs(m, index),
    b = $("box");
  if (!selected || !groups[selected]?.length)
    selected =
      ["pros", "cons", "check"].find((k) => groups[k].length) || "check";
  const quote = (role, k) =>
    role?.evidence?.[k]
      ? "<blockquote><small>" +
        esc(role.n) +
        "</small>" +
        esc(role.evidence[k]) +
        "</blockquote>"
      : "";
  function detail(item, n) {
    const { title, k, name, why, reason, peer, impact, ask, missing } = item;
    const amount = impact
      ? (impact > 0 ? "+" : "") +
        impact.toFixed(2) +
        " points toward the score difference."
      : "No effect on the score difference.";
    return (
      "<details " +
      (n === 0 ? "open" : "") +
      "><summary>" +
      esc(title) +
      "</summary><p><b>" +
      esc(name) +
      "</b> · " +
      esc(o.sources?.[k] || (o.r[k] == null ? "Unknown" : "Rating")) +
      "</p><p>" +
      esc(reason) +
      " " +
      amount +
      "</p><h4>Why it matters</h4><p>" +
      esc(why) +
      "</p>" +
      (quote(o, k) || quote(peer, k)
        ? "<h4>From the postings</h4>" + quote(o, k) + quote(peer, k)
        : "<p>No posting excerpt available.</p>") +
      "<h4>" +
      (missing ? "What to confirm" : "Ask the recruiter") +
      "</h4><p>" +
      esc(ask) +
      "</p></details>"
    );
  }
  b.innerHTML =
    '<div class="insights"><div class="row"><h2 class="grow">' +
    esc(o.n) +
    '</h2><button class="plain" id="close" aria-label="Close">✕</button></div><p>' +
    esc(o.d) +
    '</p><div class="switches">' +
    Object.keys(labels)
      .map(
        (k) =>
          '<button data-kind="' +
          k +
          '" aria-pressed="' +
          (k === selected) +
          '">' +
          labels[k] +
          " (" +
          groups[k].length +
          ")</button>",
      )
      .join("") +
    '</div><p class="context">' +
    (selected === "check"
      ? "Missing details and equal ratings are listed separately."
      : "Based on estimated ratings compared with the strongest other option for each factor.") +
    "</p>" +
    groups[selected].map(detail).join("") +
    (!groups[selected].length ? "<p>No items in this group.</p>" : "") +
    (o.l.length
      ? "<h4>Notes & possible outcomes</h4>" +
        o.l
          .map(
            (l, j) =>
              '<button class="note" data-note="' +
              j +
              '">' +
              esc(l.n) +
              " <span>✎</span></button>",
          )
          .join("")
      : "") +
    '<div class="row bottom"><button id="manual">Edit ratings</button><button id="addNote">+ Note</button><span class="grow"></span><button class="primary" id="done">Done</button></div></div>';
  $("close").onclick = $("done").onclick = () => b.close();
  b.querySelectorAll("[data-kind]").forEach(
    (button) =>
      (button.onclick = () => {
        if (groups[button.dataset.kind].length)
          showInsights(index, button.dataset.kind);
        else button.disabled = true;
      }),
  );
  b.querySelectorAll("[data-kind]").forEach(
    (button) => (button.disabled = !groups[button.dataset.kind].length),
  );
  b.querySelectorAll("[data-note]").forEach(
    (button) =>
      (button.onclick = () => {
        b.close();
        edit(index + "-" + button.dataset.note);
      }),
  );
  $("manual").onclick = () => {
    b.close();
    edit(String(index));
  };
  $("addNote").onclick = () => {
    b.close();
    edit(String(index), true);
  };
  if (!b.open) b.showModal();
  b.scrollTop = 0;
}
function activateNode(id, add) {
  if (!m.method || id === "root" || add) return edit(id, add);
  const [i, kind] = id.split("-");
  showInsights(+i, kind);
}
