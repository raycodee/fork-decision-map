// The same spherical projection positions the land, great-circle routes and HTML pins.
function mountGlobe(view, layer, groups, entries, preferred) {
  const canvas = layer.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const projection = geo.geoOrthographic().clipAngle(90).precision(0.45);
  const path = geo.geoPath(projection, ctx),
    grid = geo.geoGraticule10();
  const coords = (c) => [c[4], c[3]];
  const home = preferred || groups.keys().next().value;
  let center = home ? coords(home) : [-22, 27],
    zoom = 1,
    selected = null,
    flight,
    frame;
  let width, height, radius;
  const star = preferred ? document.createElement("button") : null;
  if (star) {
    star.className = "pin favorite";
    star.innerHTML = "★<span>" + esc(preferred[0]) + " · Preferred</span>";
    star.setAttribute("aria-label", "Preferred city: " + cityLabel(preferred));
    star.onclick = () => fly(preferred);
    layer.append(star);
    if (groups.has(preferred)) groups.get(preferred).pin.classList.add("match");
  }
  function pin(button, city) {
    const loc = coords(city),
      [x, y] = projection(loc);
    button.hidden =
      geo.geoDistance(center, loc) > Math.PI / 2 ||
      x < 0 ||
      x > width ||
      y < 0 ||
      y > height;
    if (button.hidden) return;
    button.style.left = x + "px";
    button.style.top = y + "px";
    button.classList.toggle("flip", y < 47);
  }
  function render() {
    if (!width || !height) return;
    const cx = width / 2,
      cy = height / 2,
      r = radius * zoom;
    projection.translate([cx, cy]).scale(r).rotate([-center[0], -center[1]]);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const sea = ctx.createRadialGradient(
      cx - r * 0.36,
      cy - r * 0.45,
      0,
      cx,
      cy,
      r,
    );
    sea.addColorStop(0, "#284f88");
    sea.addColorStop(0.84, "#122a58");
    sea.addColorStop(1, "#264b85");
    ctx.shadowColor = "#537dff99";
    ctx.shadowBlur = 28;
    ctx.fillStyle = sea;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();
    ctx.beginPath();
    path(globeLand);
    const land = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    land.addColorStop(0, "#7fcae3");
    land.addColorStop(0.58, "#6085cd");
    land.addColorStop(1, "#7154ad");
    ctx.fillStyle = land;
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "#173668bb";
    ctx.stroke();
    ctx.beginPath();
    path(grid);
    ctx.strokeStyle = "#c1daff28";
    ctx.lineWidth = 0.65;
    ctx.stroke();
    const shade = ctx.createRadialGradient(
      cx - r * 0.32,
      cy - r * 0.35,
      r * 0.27,
      cx,
      cy,
      r,
    );
    shade.addColorStop(0, "#96cfff08");
    shade.addColorStop(0.74, "#03112640");
    shade.addColorStop(0.96, "#02092594");
    shade.addColorStop(1, "#7ecaff55");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    if (selected?.city) {
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#98ffec";
      ctx.shadowColor = "#54deff";
      ctx.shadowBlur = 6;
      for (const e of entries)
        if (e.map === selected.map && e.city && e.city !== selected.city) {
          ctx.beginPath();
          path({
            type: "LineString",
            coordinates: [coords(selected.city), coords(e.city)],
          });
          ctx.stroke();
        }
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#91ccffac";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (const [city, items] of groups) pin(items.pin, city);
    if (star) {
      pin(star, preferred);
      if (groups.has(preferred)) star.hidden = true;
    }
  }
  function redraw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  }
  function size() {
    width = view.clientWidth;
    height = view.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = Math.max(1, Math.min(width - 36, height - 68) * 0.5);
    redraw();
  }
  function fly(city, target = Math.max(1, Math.min(zoom, 2))) {
    cancelAnimationFrame(flight);
    const dest = city ? coords(city) : [-22, 27],
      move = geo.geoInterpolate(center, dest),
      start = performance.now(),
      from = zoom;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick(now) {
      const t = reduced ? 1 : Math.min(1, (now - start) / 650),
        ease = t * t * (3 - 2 * t);
      center = move(ease);
      zoom = from + (target - from) * ease;
      render();
      if (t < 1) flight = requestAnimationFrame(tick);
    }
    flight = requestAnimationFrame(tick);
  }
  function scale(f) {
    cancelAnimationFrame(flight);
    zoom = Math.min(12, Math.max(0.75, zoom * f));
    redraw();
  }
  $("geoFit").onclick = () => fly(home, 1);
  $("geoPlus").onclick = () => scale(1.4);
  $("geoMinus").onclick = () => scale(1 / 1.4);
  view.onwheel = (e) => {
    e.preventDefault();
    scale(Math.exp(-Math.sign(e.deltaY) * 0.1));
  };
  function rotate(dx, dy) {
    cancelAnimationFrame(flight);
    center = [
      ((center[0] - dx + 540) % 360) - 180,
      Math.max(-89, Math.min(89, center[1] + dy)),
    ];
    redraw();
  }
  view.onkeydown = (e) => {
    if (e.target !== view) return;
    const offset = {
      ArrowLeft: [-12, 0],
      ArrowRight: [12, 0],
      ArrowUp: [0, -12],
      ArrowDown: [0, 12],
    }[e.key];
    if (offset) {
      e.preventDefault();
      rotate(...offset);
    }
    if (e.key === "+" || e.key === "=") scale(1.3);
    if (e.key === "-") scale(1 / 1.3);
  };
  const pointers = new Map();
  view.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    cancelAnimationFrame(flight);
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  view.onpointermove = (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(
        (p) => p.pointerId !== e.pointerId,
      );
      const distance = (p) =>
        Math.max(
          1,
          Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY),
        );
      scale(distance(e) / distance(last));
      return;
    }
    const speed = 62 / (radius * zoom);
    rotate(
      (e.clientX - last.clientX) * speed,
      (e.clientY - last.clientY) * speed,
    );
  };
  view.onlostpointercapture =
    view.onpointerup =
    view.onpointercancel =
      (e) => pointers.delete(e.pointerId);
  const observer = new ResizeObserver(size);
  observer.observe(view);
  size();
  return {
    fly,
    highlight(entry) {
      selected = entry;
      redraw();
    },
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(flight);
    },
  };
}
