const $ = (id) => document.getElementById(id),
  esc = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const paths = {
  branch:
    "M6 4v13a3 3 0 1 0 3 3 M6 15c0-7 12-1 12-10 M15 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M3 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  chart: "M4 20V9h5v11z M15 20V4h5v16z",
  share: "M12 15V3m-5 5 5-5 5 5 M4 13v7h16v-7",
  undo: "M9 5 3 11l6 6 M3 11h11q7 0 7 8",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  sliders: "M3 6h5m4 0h9M3 18h10m4 0h4M8 3v6h4V3zM13 15v6h4v-6z",
  office: "M4 21V3h11v18M15 10h5v11M2 21h20M8 7h3M8 11h3M8 15h3",
  rocket:
    "M8 15 5 12Q10 2 21 3q1 10-9 16l-4-4M5 12H2l4-5 4-1M12 19v3l5-4 1-5M6 18l-3 3M15 8l1 1",
  home: "M2 11 12 3l10 8M5 10v11h14V10M10 21v-7h4v7",
};
function icon(k) {
  return (
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
for (let [id, k] of Object.entries({
  brand: "branch",
  map: "branch",
  compareBtn: "chart",
  undo: "undo",
  fit: "fit",
  panelToggle: "sliders",
  share: "share",
}))
  $(id).insertAdjacentHTML("afterbegin", icon(k));
$("brand").style = "color:white;padding:8px;border-radius:11px;display:flex";
const colors = [
  ["var(--blue)", "var(--blue-bg)"],
  ["var(--indigo)", "var(--indigo-bg)"],
  ["var(--violet)", "var(--violet-bg)"],
  ["var(--orchid)", "var(--orchid-bg)"],
];
const sample = {
  name: "Career crossroads",
  q: "Which job should I take?",
  p: ["Compensation", "Work-life balance", "Career growth", "Job security"],
  w: [30, 25, 25, 20],
  o: [
    {
      n: "Join a startup",
      d: "Product designer · $115k",
      r: [7, 6, 10, 5],
      l: ["Fast track to leadership", "Equity may lose value"],
    },
    {
      n: "Take the corporate role",
      d: "Senior designer · $140k",
      r: [10, 8, 7, 9],
      l: ["Stable income and benefits", "Slower promotion cycle"],
    },
    {
      n: "Stay at my job",
      d: "Current role · $98k",
      r: [6, 9, 5, 8],
      l: ["Keep a flexible schedule", "Limited room to grow"],
    },
  ],
};
let db = JSON.parse(localStorage.getItem(keyFor("fork1")) || "null") || {
    a: [sample],
    i: 0,
  },
  m = db.a[db.i],
  historyStack = [],
  z = 1,
  x = 0,
  y = 0,
  W,
  H;
function save() {
  try {
    localStorage.setItem(keyFor("fork1"), JSON.stringify(db));
  } catch {
    $("saved").textContent = "Storage full";
  }
}
function mark() {
  historyStack.push(JSON.stringify(m));
  if (historyStack.length > 60) historyStack.shift();
  $("undo").disabled = false;
}
function score(o, map = m) {
  const weights = sharedWeights(map);
  let t = weights.reduce((a, b) => a + b, 0);
  return t
    ? (o.r.reduce((a, b, i) => a + b * weights[i], 0) / t).toFixed(1)
    : "—";
}
function transform() {
  $("world").style.transform =
    "translate(" + x + "px," + y + "px) scale(" + z + ")";
  $("zoom").textContent = Math.round(z * 100) + "%";
}
function fit() {
  let c = $("canvas");
  if (!c.clientWidth) return;
  z = Math.max(
    0.1,
    Math.min(1.18, (c.clientWidth - 44) / W, (c.clientHeight - 100) / H),
  );
  x = (c.clientWidth - W * z) / 2;
  y = (c.clientHeight - H * z) / 2 - 13;
  transform();
}
function draw() {
  let cards = "",
    lines = "",
    top = 0;
  const heights = m.o.map((o) =>
    m.method ? 216 : Math.max(188, o.l.length * 82 + 24),
  );
  H = Math.max(
    180,
    heights.reduce((a, b) => a + b, 0),
  );
  W = m.method
    ? 850
    : m.o.some((o) => o.l.length)
      ? 790
      : m.o.length
        ? 535
        : 211;
  function node(obj, id, kind, left, cy, w, h, body, i = 0) {
    let [c, b] = colors[i % 4],
      a = left + (obj.dx || 0),
      v = cy + (obj.dy || 0);
    cards +=
      '<button data-id="' +
      id +
      '" class="node ' +
      kind +
      '" style="left:' +
      a +
      "px;top:" +
      (v - h / 2) +
      "px;--c:" +
      c +
      ";--bg:" +
      b +
      '">' +
      body +
      "</button>";
    return [a, v, w];
  }
  function link([a, b, w], [u, v], c) {
    let k = a + w,
      f = (k + u) / 2;
    lines +=
      '<path d="M' +
      k +
      " " +
      b +
      " C" +
      f +
      " " +
      b +
      " " +
      f +
      " " +
      v +
      " " +
      u +
      " " +
      v +
      '" stroke="' +
      c +
      '" fill="none" stroke-width="2" opacity=".62"/>';
  }
  let root = node(
    m,
    "root",
    "root",
    0,
    H / 2,
    211,
    148,
    '<span class="row" style="font-size:11px;color:#becafc;letter-spacing:1.6px">' +
      icon("branch") +
      " DECISION</span><strong>" +
      esc(m.q) +
      "</strong>",
  );
  m.o.forEach((o, i) => {
    let cy = top + heights[i] / 2,
      c = colors[i % 4][0];
    let a = node(
      o,
      i,
      "option",
      311,
      cy,
      224,
      138,
      '<div class="row"><span class="badge">' +
        icon(["rocket", "office", "home"][i % 3]) +
        '</span><span class="grow"></span><span class="score">' +
        score(o) +
        " <small>/ 10</small></span></div><strong>" +
        esc(o.n) +
        "</strong><small>" +
        (o.place
          ? esc(o.place)
          : m.method
            ? "Explore trade-offs  →"
            : esc(o.d || "Click to rate")) +
        (m.method
          ? "</small>"
          : '</small><span title="Add outcome" class="add">+</span>'),
      i,
    );
    link(root, a, c);
    if (m.method) {
      const groups = tradeoffs(m, i);
      o.branches ||= { pros: {}, cons: {} };
      for (const kind of ["pros", "cons"]) {
        const pro = kind === "pros";
        link(
          a,
          node(
            o.branches[kind],
            i + "-" + kind,
            "leaf insight " + kind,
            600,
            cy + (pro ? -47 : 47),
            250,
            80,
            branchLabel(kind, groups[kind]),
            i,
          ),
          pro ? "var(--positive)" : "var(--negative)",
        );
      }
    } else
      o.l.forEach((l, j) => {
        if (typeof l === "string") l = o.l[j] = { n: l };
        link(
          a,
          node(
            l,
            i + "-" + j,
            "leaf",
            600,
            cy + (j - (o.l.length - 1) / 2) * 82,
            190,
            68,
            esc(l.n),
            i,
          ),
          c,
        );
      });
    top += heights[i];
  });
  $("world").innerHTML =
    '<svg id="lines" width="1" height="1">' + lines + "</svg>" + cards;
  $("compare").innerHTML =
    "<h2>" +
    esc(m.q) +
    "</h2>" +
    jobSummary() +
    "<table>" +
    [
      ["Option", ...m.o.map((o) => o.n)],
      ["Weighted score", ...m.o.map((o) => score(o) + " / 10")],
      ...m.p.map((p, i) => [
        p + " · " + m.w[i],
        ...m.o.map((o) => o.r[i] ?? "Unknown"),
      ]),
      ["Job location", ...m.o.map((o) => o.place || "Not specified")],
      ["Outcomes", ...m.o.map((o) => o.l.map((l) => l.n).join(" • "))],
    ]
      .map(
        (r, j) =>
          "<tr>" +
          r
            .map(
              (v, k) =>
                "<td>" +
                (j < 2 ? "<b>" + esc(v) + "</b>" : esc(v)) +
                (k && typeof v === "number"
                  ? '<i style="width:' +
                    v * 10 +
                    "%;background:" +
                    colors[(k - 1) % 4][0] +
                    '"></i>'
                  : "") +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    (m.o.some((o) => o.postingUrl)
      ? "<tr><td>Original posting</td>" +
        m.o
          .map((o) =>
            /^https:\/\//i.test(o.postingUrl)
              ? '<td><a style="color:var(--accent)" target="_blank" rel="noopener noreferrer" href="' +
                esc(o.postingUrl) +
                '">View role ↗</a></td>'
              : "<td>—</td>",
          )
          .join("") +
        "</tr>"
      : "") +
    "</table>" +
    evidenceTable();
  if ($("askJobs")) $("askJobs").onclick = chatJobs;
  save();
}
function render(reset = false) {
  $("maps").innerHTML = db.a
    .map((a, i) => '<option value="' + i + '">' + esc(a.name) + "</option>")
    .join("");
  $("maps").value = db.i;
  $("undo").disabled = !historyStack.length;
  $("panel").innerHTML =
    '<div class="row">' +
    icon("sliders") +
    '<h2>Priorities</h2><span class="grow"></span><button class="plain" id="editP" style="color:var(--accent)">Edit</button></div><p>Adjust how much each factor matters to you.</p><br>' +
    m.p
      .map(
        (p, i) =>
          '<div class="row"><b class="grow">' +
          esc(p) +
          '</b><b style="color:var(--accent)" id="w' +
          i +
          '">' +
          m.w[i] +
          '</b></div><input aria-label="' +
          esc(p) +
          '" type="range" value="' +
          m.w[i] +
          '">',
      )
      .join("") +
    '<hr><h2>Option ranking</h2><div id="rank"></div><hr><small>Click a card to edit it. Drag to rearrange. Use + on an option to add an outcome.</small><br><br><button id="reset">Reset layout</button>';
  if (m.method) {
    const panel = $("panel");
    const controls = panel.innerHTML.split("<hr>")[0];
    panel.innerHTML =
      '<h2>Job comparison</h2><div id="rank"></div><hr><p>Open a pro or con for evidence. Select a job to see missing details and notes.</p><button class="primary" id="askMap">Ask about these jobs</button><details><summary>Adjust priorities</summary><br>' +
      controls +
      '</details><button id="reset">Reset layout</button>';
    $("askMap").onclick = chatJobs;
  }
  $("panel")
    .querySelectorAll("input")
    .forEach((el, i) => {
      let changed = false;
      el.oninput = () => {
        if (!changed) mark();
        changed = true;
        m.w[i] = +el.value;
        $("w" + i).textContent = el.value;
        draw();
        rank();
      };
      el.onchange = () => (changed = false);
    });
  $("editP").onclick = priorities;
  $("reset").onclick = () => {
    mark();
    for (const o of m.o) delete o.branches;
    for (let a of [m, ...m.o, ...m.o.flatMap((o) => o.l)]) a.dx = a.dy = 0;
    render(true);
  };
  draw();
  rank();
  if (reset) fit();
}
function rank() {
  $("rank").innerHTML = sharedWeights(m).some(Boolean)
    ? m.o
        .map((o, i) => ({ o, i }))
        .sort((a, b) => score(b.o) - score(a.o))
        .map(
          ({ o, i }) =>
            '<div style="margin-top:19px"><div class="row"><span class="grow">' +
            esc(o.n) +
            "</span><b>" +
            score(o) +
            '</b></div><div style="background:var(--subtle);border-radius:9px"><i style="width:' +
            score(o) * 10 +
            "%;background:" +
            colors[i % 4][0] +
            '"></i></div></div>',
        )
        .join("")
    : "<p>No shared weighted ratings yet.</p>";
  if (m.method)
    $("rank").insertAdjacentHTML(
      "afterbegin",
      "<p>" + esc(explain(m)) + "</p>",
    );
}
function field(label, v = "", type = "text") {
  return (
    "<label>" +
    esc(label) +
    '<input required maxlength="100" ' +
    (type === "number"
      ? 'type="number" min="0" max="10"'
      : 'pattern=".*\\S.*"') +
    ' value="' +
    esc(v) +
    '"></label>'
  );
}
function modal(title, html, fn, del, action = "Save") {
  let b = $("box");
  b.innerHTML =
    '<form><div class="row"><h2 class="grow">' +
    title +
    '</h2><button type="button" class="plain" id="close">✕</button></div>' +
    html +
    '<br><div class="row">' +
    (del ? '<button type="button" id="delete">Delete</button>' : "") +
    '<span class="grow"></span><button class="primary">' +
    action +
    "</button></div></form>";
  $("close").onclick = () => b.close();
  b.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    let v = [...b.querySelectorAll("input:not([type=file])")].map((a) =>
      a.value.trim(),
    );
    b.close();
    fn(v);
  };
  if (del)
    $("delete").onclick = () => {
      mark();
      del();
      b.close();
      render(true);
    };
  b.showModal();
}
function edit(id, add = false) {
  if (id === "root")
    return modal(
      "Edit decision",
      field("Map name", m.name) + field("Decision", m.q),
      ([n, q]) => {
        mark();
        m.name = n;
        m.q = q;
        render();
      },
    );
  let [i, j] = id.split("-"),
    o = m.o[i];
  if (add || j !== undefined) {
    let l = o.l[j];
    return modal(
      add ? "Add outcome" : "Edit outcome",
      field("Possible outcome", l?.n),
      ([n]) => {
        mark();
        if (add) o.l.push({ n });
        else l.n = n;
        render(add);
      },
      l ? () => o.l.splice(j, 1) : null,
    );
  }
  modal(
    o ? "Edit option" : "Add option",
    field("Option", o?.n) +
      field("Details", o?.d).replace("required", "") +
      "<p>Rate each priority from 0 to 10. Higher is better. Leave unknown ratings blank.</p>" +
      m.p
        .map((p, k) =>
          field(p, o ? (o.r[k] ?? "") : 5, "number").replace("required", ""),
        )
        .join(""),
    ([n, d, ...r]) => {
      mark();
      let a = { n, d, r: r.map((v) => (v === "" ? null : Number(v))) };
      if (o) {
        if (Array.isArray(o.sources))
          o.sources = a.r.map((v, i) =>
            v === o.r[i] ? o.sources[i] : "Manual",
          );
        Object.assign(o, a);
      } else m.o.push({ ...a, l: [] });
      render(!o);
    },
    o ? () => m.o.splice(i, 1) : null,
  );
}
function priorities() {
  modal(
    "Edit priorities",
    "<p>Clear a name to remove it and its ratings.</p>" +
      m.p.map((p, i) => field("Priority " + (i + 1), p)).join("") +
      field("Add priority"),
    (v) => {
      let ids = v.map((_, i) => i).filter((i) => v[i]);
      if (!ids.length) return;
      mark();
      m.p = ids.map((i) => v[i]);
      m.w = ids.map((i) => m.w[i] ?? 20);
      m.o.forEach((o) => {
        o.r = ids.map((i) => o.r[i] ?? null);
        if (Array.isArray(o.sources))
          o.sources = ids.map((i) => o.sources[i] || "");
        if (Array.isArray(o.evidence))
          o.evidence = ids.map((i) => o.evidence[i] || "");
      });
      render();
    },
  );
  $("box")
    .querySelectorAll("input")
    .forEach((a) => (a.required = false));
}
function switchMap(i) {
  document.body.classList.remove("searching");
  window.scrollTo(0, 0);
  db.i = i;
  m = db.a[i];
  historyStack = [];
  render(true);
  $("map").click();
}
$("maps").onchange = (e) => switchMap(+e.target.value);
$("newMap").onclick = () =>
  modal(
    "New map",
    field("Map name") + field("What are you deciding?"),
    ([name, q]) =>
      switchMap(
        db.a.push({ name, q, p: [...sample.p], w: [...sample.w], o: [] }) - 1,
      ),
    null,
    "Create",
  );
$("addOption").onclick = () => edit("new");
$("undo").onclick = () => {
  db.a[db.i] = m = JSON.parse(historyStack.pop());
  render(true);
};
$("panelToggle").onclick = () => $("panel").classList.toggle("open");
$("share").onclick = () => {
  modal(
    "Share a copy",
    '<p>Send a map file to a collaborator. They can import it, adjust ratings and return a copy. Changes stay separate.</p><button type="button" id="download">Download map</button><hr><label>Import a copy<input type="file" accept=".json" id="file"></label><p id="error"></p>',
    () => {},
    null,
    "Done",
  );
  $("download").onclick = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(m)], { type: "application/json" }),
    );
    a.download = "fork-map.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("file").onchange = async (e) => {
    try {
      let f = e.target.files[0];
      if (f.size > 500000) throw Error();
      let a = JSON.parse(await f.text()),
        str = (s) => typeof s === "string" && s.length <= 200,
        valid = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
      if (
        !str(a.name) ||
        !str(a.q) ||
        !Array.isArray(a.p) ||
        !a.p.length ||
        a.p.length > 100 ||
        !a.p.every(str) ||
        !Array.isArray(a.w) ||
        !Array.isArray(a.o) ||
        a.w.length !== a.p.length ||
        !a.w.every((w) => valid(w, 100)) ||
        a.o.length > 100 ||
        !a.o.every(
          (o) =>
            str(o.n) &&
            str(o.d) &&
            Array.isArray(o.r) &&
            Array.isArray(o.l) &&
            o.r.length === a.p.length &&
            o.r.every((r) => r === null || valid(r, 10)) &&
            o.l.length <= 100 &&
            o.l.every((l) => str(l.n)),
        )
      )
        throw Error();
      for (const o of a.o) delete o.branches;
      for (let b of [a, ...a.o, ...a.o.flatMap((o) => o.l)]) b.dx = b.dy = 0;
      a.name = a.name.slice(0, 90) + " (copy)";
      $("box").close();
      switchMap(db.a.push(a) - 1);
    } catch {
      $("error").textContent = "Choose a valid Fork map file.";
    }
  };
};
for (let id of ["map", "compareBtn", "locations"])
  $(id).onclick = () => {
    let c = id === "compareBtn";
    const geo = id === "locations";
    $("atlas").hidden = !geo;
    $("panel").hidden = geo;
    $("locations").classList.toggle("on", geo);
    for (const item of ["undo", "panelToggle", "addOption"])
      $(item).hidden = geo;
    $("canvas").hidden = c || geo;
    $("compare").hidden = !c;
    $("map").classList.toggle("on", !c && !geo);
    $("compareBtn").classList.toggle("on", c);
    $("panel").classList.remove("open");
    if (geo) showAtlas();
    else if (!c) fit();
  };
function scale(f) {
  let c = $("canvas"),
    u = c.clientWidth / 2,
    v = c.clientHeight / 2,
    n = Math.min(2.5, Math.max(0.1, z * f));
  x = u + ((x - u) * n) / z;
  y = v + ((y - v) * n) / z;
  z = n;
  transform();
}
$("plus").onclick = () => scale(1.2);
$("minus").onclick = () => scale(1 / 1.2);
$("fit").onclick = fit;
let canvas = $("canvas");
canvas.onwheel = (e) => {
  if (innerWidth <= 600) return;
  e.preventDefault();
  scale(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.001));
};
canvas.onpointerdown = (e) => {
  if (innerWidth <= 600 || e.target.closest("footer") || !e.isPrimary) return;
  let el = e.target.closest(".node"),
    id = el?.dataset.id,
    [i, j] = id?.split("-") || [],
    obj =
      id === "root"
        ? m
        : j !== undefined
          ? m.method
            ? m.o[i].branches[j]
            : m.o[i].l[j]
          : m.o[i],
    sx = obj?.dx || 0,
    sy = obj?.dy || 0,
    X = x,
    Y = y,
    moved = false,
    add = e.target.matches(".add");
  canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (a) => {
    let dx = a.clientX - e.clientX,
      dy = a.clientY - e.clientY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (obj && !moved) mark();
    moved = true;
    if (obj) {
      obj.dx = sx + dx / z;
      obj.dy = sy + dy / z;
      draw();
    } else {
      x = X + dx;
      y = Y + dy;
      transform();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (a) => {
    canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null;
    if (id && !moved && a.type === "pointerup") activateNode(id, add);
  };
};
canvas.onclick = (e) => {
  let id = e.target.closest(".node")?.dataset.id;
  if (id && (innerWidth <= 600 || e.detail === 0))
    activateNode(id, e.target.matches(".add"));
};
window.onresize = fit;
render(true);

const themeButton = $("theme");
function syncTheme() {
  applyTheme();
  const dark = document.documentElement.dataset.theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.title = dark ? "Switch to light mode" : "Switch to dark mode";
}
themeButton.onclick = () => {
  const dark = document.documentElement.dataset.theme === "dark";
  localStorage.setItem("fork-theme", dark ? "light" : "dark");
  syncTheme();
};
systemTheme.addEventListener("change", syncTheme);
syncTheme();
$("jobsBtn").onclick = () =>
  guide(
    2,
    structuredClone(profile || { name: "", target: "", goal: "", focus: [] }),
  );
$("profile").onclick = () => {
  const b = $("box");
  b.innerHTML =
    "<h2>" +
    esc(profile?.name || "Your profile") +
    "</h2><p>" +
    esc(profile ? profileGoal(profile) : "Set your priorities") +
    '</p><button id="editProfile">Edit profile</button><br><button id="restartSetup">Start over</button><p>Set up your profile again. Your saved maps stay here.</p><div class="row"><button id="profileClose">Close</button><span class="grow"></span><a style="color:var(--accent)" target="_top" href="' +
    (account === "local"
      ? "index.html"
      : "/signout-with-chatgpt?return_to=%2F") +
    '">' +
    (account === "local" ? "Home" : "Sign out") +
    "</a></div>";
  $("editProfile").onclick = () => {
    b.close();
    guide(0, profile ? structuredClone(profile) : undefined);
  };
  $("restartSetup").onclick = () => {
    b.close();
    freshSetup();
  };
  $("profileClose").onclick = () => b.close();
  b.showModal();
};
initSearch();
if (new URLSearchParams(location.search).has("reset")) freshSetup();
else discover();
