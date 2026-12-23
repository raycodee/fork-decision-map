// City lookups are local. Store readable names instead of dataset indexes.
function normPlace(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
const cityLabel = (c) =>
  c[0] + ", " + (c[2] === "US" ? c[1] + ", USA" : countryNames[c[2]]);
const byCity = new Map(),
  byLabel = new Map();
for (const row of cityRows) {
  const name = normPlace(row[0]);
  if (!byCity.has(name)) byCity.set(name, []);
  byCity.get(name).push(row);
  if (!byLabel.has(normPlace(cityLabel(row))))
    byLabel.set(normPlace(cityLabel(row)), row);
}
function lookupCity(raw) {
  const key = normPlace(raw);
  if (byLabel.has(key)) return byLabel.get(key);
  const [name, region] = key.split(/,\s*/);
  const aliases = Object.assign(Object.create(null), {
    "new york city": "new york",
    nyc: "new york",
    sf: "san francisco",
    "london uk": "london",
    bangalore: "bengaluru",
  });
  const list = byCity.get(aliases[name] || name) || byCity.get(name) || [];
  if (!region) return list[0];
  return list.find((c) =>
    [
      c[1],
      c[2],
      c[2] === "US" ? stateNames[c[1]] : "",
      countryNames[c[2]],
      c[2] === "GB" ? "UK" : "",
    ].some((v) => normPlace(v) === region),
  );
}
function suggestLocation(text) {
  const candidates = text.split(/\n|[|•;]/).slice(0, 18);
  const tagged = candidates.find((t) =>
    /^(?:job |work )?location\s*[:–-]/i.test(t.trim()),
  );
  const fragment = (tagged || candidates.slice(0, 3).join(" | ")).slice(0, 380);
  if (
    /\b(fully remote|remote.only|remote.first|work from anywhere)\b/i.test(
      fragment,
    ) &&
    !/hybrid/i.test(fragment)
  )
    return "Remote";
  const matches = [];
  const words = fragment.match(/[\p{L}.'’-]+,?/gu) || [];
  for (let i = 0; i < words.length; i++) {
    for (let size = Math.min(4, words.length - i); size > 0; size--) {
      const phrase = words
        .slice(i, i + size)
        .join(" ")
        .replace(/[.,]$/, "");
      if (phrase.split(",").length > 2) continue;
      const city = lookupCity(phrase);
      if (
        !city ||
        (!tagged && phrase.length < 3) ||
        (!tagged &&
          /^(reading|nice|mobile|remote|intern|office|sales|enterprise|opportunity|orange|engineer|developer|global|job|management|design|commerce|research|university|college|work|marketing|it|us|new|business|tech|lead|product|software|staff|data|north|south|west|east|central|international)$/i.test(
            phrase,
          ))
      )
        continue;
      if (!tagged && !phrase.includes(",") && !/^[A-ZÀ-Ž]/.test(phrase))
        continue;
      matches.push(cityLabel(city));
      i += size - 1;
      break;
    }
  }
  const unique = [...new Set(matches)];
  return unique.length === 1
    ? unique[0]
    : !unique.length &&
        /\bremote\b/i.test(fragment) &&
        !/hybrid|no remote/i.test(fragment)
      ? "Remote"
      : "";
}
function cityInput(input, remote = true) {
  const list = document.createElement("datalist");
  list.id = input.id + "List";
  input.after(list);
  input.setAttribute("list", list.id);
  input.autocomplete = "off";
  function refresh() {
    const q = normPlace(input.value);
    const labels = remote && "remote".startsWith(q) ? ["Remote"] : [];
    if (q)
      for (const [key, c] of byLabel) {
        if (key.startsWith(q)) labels.push(cityLabel(c));
        if (labels.length >= 10) break;
      }
    list.replaceChildren(...labels.map((label) => new Option(label, label)));
  }
  if (!remote) {
    const verify = () =>
      input.setCustomValidity(
        input.value.trim() && !lookupCity(input.value)
          ? "Choose a suggested city or leave this blank."
          : "",
      );
    input.addEventListener("input", verify);
    verify();
  }
  input.addEventListener("input", refresh);
  refresh();
}
function asPlace(value) {
  const city = lookupCity(value);
  return city
    ? cityLabel(city)
    : normPlace(value) === "remote"
      ? "Remote"
      : String(value || "")
          .trim()
          .slice(0, 100);
}
function scorePlaces(map) {
  const target = lookupCity(map.preferred);
  if (!target) return;
  let k = map.p.indexOf("Location");
  if (k < 0) {
    k = map.p.length;
    map.p.push("Location");
    map.w.push(60);
  }
  for (const o of map.o) {
    const city = lookupCity(o.place);
    o.r[k] = city ? (city === target ? 10 : 0) : null;
    o.sources ||= [];
    o.evidence ||= [];
    o.sources[k] = "Preferred city match";
    o.evidence[k] =
      (o.place || "Not specified") + " · Preferred city: " + cityLabel(target);
  }
}
function setupCities(fields) {
  const cities = fields.map((field, i) => {
    const el = $("city" + i);
    cityInput(el);
    el.oninput = () => (el.dataset.edited = el.value ? "yes" : "");
    const detect = () => {
      if (!el.dataset.edited) el.value = suggestLocation(field.value);
    };
    field.addEventListener("input", detect);
    return el;
  });
  return cities;
}
const photoCache = new Map();
async function cityPhoto(city, area) {
  const title = city[0] === "New York" ? "New York City" : city[0];
  const titleUS =
    city[2] === "US"
      ? city[0] + ", " + stateNames[city[1]]
      : city[0] + ", " + countryNames[city[2]];
  const key = cityLabel(city);
  if (!photoCache.has(key))
    photoCache.set(
      key,
      (async () => {
        for (const name of new Set([title, titleUS])) {
          try {
            const res = await fetch(
              "https://en.wikipedia.org/api/rest_v1/page/summary/" +
                encodeURIComponent(name.replaceAll(" ", "_")),
              {
                referrerPolicy: "no-referrer",
                credentials: "omit",
                signal: AbortSignal.timeout(5500),
              },
            );
            if (!res.ok) continue;
            const page = await res.json(),
              xy = page.coordinates;
            if (
              !xy ||
              Math.abs(xy.lat - city[3]) > 0.55 ||
              Math.abs(xy.lon - city[4]) > 0.55
            )
              continue;
            const url = new URL(page.thumbnail.source);
            if (
              url.protocol !== "https:" ||
              !["upload.wikimedia.org", "thumb.wikimedia.org"].includes(
                url.hostname,
              ) ||
              /\.svg|flag_of|coat_of_arms|locator_map/i.test(url.href)
            )
              continue;
            return {
              src: url.href,
              link:
                "https://en.wikipedia.org/wiki/" +
                encodeURIComponent(page.titles.canonical),
              file:
                "https://commons.wikimedia.org/wiki/File:" +
                new URL(page.originalimage.source).pathname
                  .split("/")
                  .pop()
                  .replace(/^\d+px-/, ""),
            };
          } catch {}
        }
      })(),
    );
  const photo = await photoCache.get(key);
  if (!area.isConnected) return;
  if (!photo) {
    area.textContent = "No verified city image available.";
    return;
  }
  area.innerHTML =
    '<a target="_blank" rel="noreferrer" href="' +
    esc(photo.file) +
    '"><img referrerpolicy="no-referrer" alt="' +
    esc(key) +
    '" src="' +
    esc(photo.src) +
    '">Photo credits & license ↗</a>';
  area.querySelector("img").onerror = () =>
    (area.textContent = "City image unavailable.");
}
function changePlace(entry) {
  const { map, o } = entry;
  modal(
    "Job location",
    field("City or Remote", o.place || "")
      .replace("required", "")
      .replace("<input", '<input id="fixCity"') +
      "<p>Choose a suggested city to pin it. Remote and unrecognized places stay in the list.</p>",
    ([value]) => {
      if (map === m) mark();
      o.place = asPlace(value);
      scorePlaces(map);
      save();
      render();
      showAtlas(entry);
    },
  );
  cityInput($("fixCity"));
}
function showAtlas(initial) {
  const root = $("atlas");
  const entries = db.a
    .flatMap((map, mi) =>
      map.o.map((o, oi) => ({ o, map, mi, oi, city: lookupCity(o.place) })),
    )
    .filter((e) => e.map === m || e.map.method || e.o.place);
  entries.sort((a, b) => Number(b.map === m) - Number(a.map === m));
  const groups = new Map();
  for (const e of entries)
    if (e.city) {
      if (!groups.has(e.city)) groups.set(e.city, []);
      groups.get(e.city).push(e);
    }
  showAtlas.globe?.destroy();
  const preferred = lookupCity(m.preferred || profile?.preferred);
  root.innerHTML = `<div class="geoMain">
    <div class="row"><h2 class="grow">Job globe</h2><small>${groups.size} ${groups.size === 1 ? "city" : "cities"} · ${entries.length} roles</small></div>
    <div id="geoViewport" tabindex="0" aria-label="Job globe. Rotate with arrow keys and zoom with plus or minus.">
      <div id="geoLayer"><canvas aria-hidden="true"></canvas></div>
      <button id="preferredPin" title="Find preferred city">★ ${preferred ? esc(preferred[0]) : "Set preferred city"}</button>
      <div class="geoControls"><button id="geoMinus" aria-label="Zoom out">−</button><button id="geoFit">Recenter</button><button id="geoPlus" aria-label="Zoom in">+</button></div>
      <div class="globeHint">Drag to spin · Scroll or pinch to zoom</div>
    </div>
    <small>Choose a job to fly there. <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>) · Natural Earth</small>
  </div><div class="geoSide"><div id="geoDetail"></div><div class="row"><h3 class="grow">Saved jobs</h3><button id="prefEdit">Preferred city</button></div><input type="search" id="geoSearch" placeholder="Find a city or job" aria-label="Find a city or job"><div id="geoList"></div><p id="noJobs" hidden>No matching jobs.</p></div>`;
  const vp = $("geoViewport"),
    layer = $("geoLayer"),
    list = $("geoList");
  let globe;
  function select(entry) {
    globe.highlight(entry);
    const { o, map, mi, city } = entry;
    for (const e of entries) e.btn.classList.toggle("chosen", e === entry);
    for (const [c, items] of groups)
      items.pin.classList.toggle("chosen", c === city);
    $("geoDetail").innerHTML =
      "<small>" +
      esc(map.name) +
      "</small><h2>" +
      esc(o.n) +
      "</h2><p>" +
      esc(o.place || "Location missing") +
      " · " +
      score(o, map) +
      "/10</p><small>" +
      esc(o.evidence?.[0] || o.d || "") +
      '</small><div id="photo"></div><div class="row"><button id="fix">Edit location</button><button id="visit" class="primary">Open map →</button></div><div id="nearby"></div>';
    $("fix").onclick = () => changePlace(entry);
    $("visit").onclick = () => switchMap(mi);
    if (city) {
      const photo = $("photo");
      const load = () => {
        photo.textContent = "Loading city photo…";
        cityPhoto(city, photo);
      };
      if (localStorage.getItem(keyFor("placeImages")) === "yes") load();
      else {
        photo.innerHTML =
          "<button>Show city photos</button><small>Uses Wikipedia for pictures. Only city names are shared, not job text.</small>";
        photo.querySelector("button").onclick = () => {
          localStorage.setItem(keyFor("placeImages"), "yes");
          showAtlas(entry);
        };
      }
      const items = groups.get(city);
      if (items.length > 1)
        for (const item of items)
          if (item !== entry) {
            const b = document.createElement("button");
            b.textContent = "Also here · " + item.o.n;
            b.onclick = () => select(item);
            $("nearby").append(b);
          }
    }
  }
  for (const e of entries) {
    const b = (e.btn = document.createElement("button"));
    b.innerHTML =
      "<b>" +
      esc(e.o.n) +
      "</b><small>" +
      esc(e.o.place || "Set location") +
      " · " +
      esc(e.map.name) +
      "</small>";
    b.onclick = () => {
      select(e);
      if (e.city) globe.fly(e.city, 1.35);
      else changePlace(e);
      $("atlas").scrollTop = 0;
      root.querySelector(".geoSide").scrollTop = 0;
    };
    list.append(b);
  }
  for (const [city, items] of groups) {
    const pin = (items.pin = document.createElement("button"));
    pin.className = "pin";

    pin.setAttribute(
      "aria-label",
      cityLabel(city) + " · " + items.map((e) => e.o.n).join(", "),
    );
    pin.innerHTML =
      (items.length > 1 ? items.length : "") +
      "<span>" +
      esc(city[0]) +
      "</span>";
    pin.onmouseenter = pin.onfocus = () => select(items[0]);
    pin.onclick = () => {
      select(items[0]);
      globe.fly(city);
    };

    layer.append(pin);
  }
  globe = showAtlas.globe = mountGlobe(vp, layer, groups, entries, preferred);
  $("preferredPin").onclick = () => {
    if (!preferred) return $("prefEdit").click();
    if (groups.has(preferred)) select(groups.get(preferred)[0]);
    globe.fly(preferred, 1.25);
  };
  $("geoSearch").oninput = (e) => {
    const query = normPlace(e.target.value);
    for (const item of entries)
      item.btn.hidden = !normPlace(item.btn.textContent).includes(query);
    $("noJobs").hidden = entries.some((item) => !item.btn.hidden);
  };
  $("prefEdit").onclick = () => {
    modal(
      "Preferred city",
      field("City for this comparison", m.preferred || "")
        .replace("required", "")
        .replace("<input", '<input id="prefCity"') +
        "<p>An exact match scores 10, another city scores 0. Remote and unknown locations are excluded. Clear to remove this preference.</p>",
      ([value]) => {
        mark();
        m.preferred = asPlace(value);
        if (lookupCity(value)) scorePlaces(m);
        else {
          const k = m.p.indexOf("Location");
          if (
            k >= 0 &&
            m.o.some((o) => o.sources?.[k] === "Preferred city match")
          ) {
            m.p.splice(k, 1);
            m.w.splice(k, 1);
            for (const o of m.o) {
              o.r.splice(k, 1);
              o.evidence?.splice(k, 1);
              o.sources?.splice(k, 1);
            }
          }
        }
        render();
        showAtlas();
      },
    );
    cityInput($("prefCity"), false);
  };
  const first =
    entries.find((e) => e.o === initial?.o) ||
    entries.find((e) => preferred && e.city === preferred) ||
    entries.find((e) => e.city) ||
    entries[0];
  if (first) {
    select(first);
    if (first.city && first.city !== preferred) globe.fly(first.city, 1);
  } else $("geoDetail").textContent = "Add a job to see its location here.";
  if (localStorage.getItem(keyFor("placeImages")) === "yes") {
    const b = document.createElement("button");
    b.textContent = "Turn off photos";
    b.onclick = () => {
      localStorage.removeItem(keyFor("placeImages"));
      showAtlas();
    };
    list.after(b);
  }
}
