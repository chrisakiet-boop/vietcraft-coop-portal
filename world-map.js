// Zero-dependency Apple Maps / Stripe Atlas style interactive SVG World Map
// Decodes local Natural Earth 110m TopoJSON (./assets/world-110m.json)
// Highlights Vietnam (ISO 704) with embedded heritage red-gold star flag + Hoàng Sa & Trường Sa
// Includes a zoomed Vietnam Sovereignty & Export Hub Inset Card and animated Air/Sea route arcs.

const SVG_NS = "http://www.w3.org/2000/svg";
const MAP_W = 1000;
const MAP_H = 500;
const LAT_MAX = 82;
const LAT_MIN = -58;

// ISO 3166-1 numeric IDs in Natural Earth world-110m.json
const VIETNAM_ISO = "704";
const ANTARCTICA_ISO = "010";

const EXPORT_ISO_TO_CODE = Object.freeze({
  "276": "DE",
  "250": "FR",
  "528": "NL",
  "826": "GB",
  "840": "US",
  "124": "CA",
  "392": "JP",
  "410": "KR",
  "702": "SG",
  "036": "AU",
  "784": "AE",
  "076": "BR",
});

const CODE_TO_ISO = Object.freeze(
  Object.fromEntries(Object.entries(EXPORT_ISO_TO_CODE).map(([iso, code]) => [code, iso]))
);

// Real geographic [lon, lat] coordinates for Vietnam & 12 export destination markets
const VIETNAM_ORIGIN_COORD = Object.freeze([106.7, 16.0]);

const COUNTRY_COORDS = Object.freeze({
  DE: [10.4, 51.1],
  FR: [2.2, 46.2],
  NL: [5.3, 52.1],
  GB: [-1.5, 52.8],
  US: [-98.5, 39.8],
  CA: [-106.3, 56.1],
  JP: [138.2, 36.2],
  KR: [127.8, 36.5],
  SG: [103.8, 1.35],
  AU: [133.7, -25.2],
  AE: [55.3, 25.2],
  BR: [-51.9, -14.2],
});

// Fine label offset tweaks to prevent overlap in dense Europe / East Asia clusters
const LABEL_OFFSETS = Object.freeze({
  NL: { dx: 0, dy: -22 },
  GB: { dx: -22, dy: -16 },
  DE: { dx: 20, dy: -14 },
  FR: { dx: -14, dy: 16 },
  KR: { dx: -16, dy: -16 },
  JP: { dx: 22, dy: -10 },
  SG: { dx: 0, dy: 18 },
});

// Vietnam Inset Card geometry & geographic bounds (East Sea + S-curve)
const INSET = Object.freeze({
  x: 14,
  y: 286,
  w: 196,
  h: 198,
  headerH: 24,
  lonMin: 101.0,
  lonMax: 118.0,
  latMax: 24.0,
  latMin: 7.0,
});

// Sovereignty archipelagos (real East Sea coordinates + subtle island cluster offsets in degrees)
const HOANG_SA = Object.freeze({
  lon: 112.0,
  lat: 16.5,
  name: "Hoàng Sa",
  insetName: "Hoàng Sa Archipelago",
  islands: [
    [111.55, 16.55],
    [112.33, 16.84],
    [112.27, 16.67],
    [111.72, 16.45],
    [112.73, 16.65],
  ],
});

const TRUONG_SA = Object.freeze({
  lon: 114.2,
  lat: 9.8,
  name: "Trường Sa",
  insetName: "Trường Sa Archipelago",
  islands: [
    [111.92, 8.64],
    [114.22, 10.37],
    [114.36, 11.43],
    [115.83, 10.73],
    [113.84, 9.55],
    [114.70, 9.90],
  ],
});

// Equirectangular projection cropped to 82°N .. -58°S on 1000x500 canvas
function projectWorld(lon, lat) {
  const clampedLat = Math.max(LAT_MIN, Math.min(LAT_MAX, lat));
  const x = ((lon + 180) / 360) * MAP_W;
  const y = ((LAT_MAX - clampedLat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return [x, y];
}

// Projection inside the Vietnam Sovereignty Inset Card
function projectInset(lon, lat) {
  const padX = 6;
  const padY = 6;
  const innerW = INSET.w - padX * 2;
  const innerH = INSET.h - INSET.headerH - padY * 2;
  const x = INSET.x + padX + ((lon - INSET.lonMin) / (INSET.lonMax - INSET.lonMin)) * innerW;
  const y = INSET.y + INSET.headerH + padY + ((INSET.latMax - lat) / (INSET.latMax - INSET.latMin)) * innerH;
  return [x, y];
}

// Pure-JS TopoJSON decoder (handles transform, arcs, negative reversed indices, Polygon & MultiPolygon)
function decodeTopoJsonCountries(topo) {
  const { scale = [1, 1], translate = [0, 0] } = topo.transform || {};
  const decodedArcs = topo.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });

  const buildRing = (arcIndices) => {
    const ring = [];
    for (const rawIdx of arcIndices) {
      const rev = rawIdx < 0;
      const pts = decodedArcs[rev ? ~rawIdx : rawIdx];
      const ordered = rev ? pts.slice().reverse() : pts;
      for (let i = ring.length > 0 ? 1 : 0; i < ordered.length; i++) {
        ring.push(ordered[i]);
      }
    }
    return ring;
  };

  const geoms = topo.objects?.countries?.geometries || [];
  const features = [];
  for (const g of geoms) {
    const id = String(g.id ?? "").padStart(3, "0");
    if (id === ANTARCTICA_ISO) continue;
    let polygons = [];
    if (g.type === "Polygon") {
      polygons = [g.arcs.map(buildRing)];
    } else if (g.type === "MultiPolygon") {
      polygons = g.arcs.map((poly) => poly.map(buildRing));
    }
    features.push({
      id,
      name: g.properties?.name || id,
      polygons,
    });
  }
  return features;
}

// Convert decoded polygons into crisp SVG path string, splitting cleanly at antimeridian jumps
function polygonsToPathD(polygons, projector) {
  const parts = [];
  for (const poly of polygons) {
    for (const ring of poly) {
      if (!ring.length) continue;
      let prevLon = null;
      let segmentOpen = false;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        const [px, py] = projector(lon, lat);
        const rx = px.toFixed(2);
        const ry = py.toFixed(2);
        if (prevLon === null || Math.abs(lon - prevLon) > 180) {
          parts.push(`M${rx},${ry}`);
          segmentOpen = true;
        } else {
          parts.push(`L${rx},${ry}`);
        }
        prevLon = lon;
      }
      if (segmentOpen) {
        parts.push("Z");
      }
    }
  }
  return parts.join("");
}

// Build a crisp 5-pointed star SVG points string centered at (cx, cy)
function buildStarPoints(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(" ");
}

function getTariffTierClass(rate) {
  if (rate <= 0) return "fta0";
  if (rate <= 0.05) return "mid";
  return "high";
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export class ExportWorldMap {
  constructor(containerSelector, { countries = [], onSelectCountry = null, topoUrl = "./assets/world-110m.json", labels = {} } = {}) {
    this.containerSelector = containerSelector;
    this.countries = countries;
    this.onSelectCountry = onSelectCountry;
    this.topoUrl = topoUrl;
    this.labels = labels;

    this.features = [];
    this.svg = null;
    this.countryPathByCode = new Map();
    this.routeLayer = null;
    this.nodesLayer = null;
    this.ready = false;

    this.state = {
      selectedCountry: "DE",
      shippingMode: "sea",
      activeContinent: "all",
    };
  }

  async init(initialState = {}) {
    Object.assign(this.state, initialState);
    const container = typeof this.containerSelector === "string"
      ? document.querySelector(this.containerSelector)
      : this.containerSelector;
    if (!container) return;

    this.container = container;
    this.container.innerHTML = `<div class="world-map-loading">Loading Natural Earth cartography…</div>`;

    try {
      const resp = await fetch(this.topoUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${this.topoUrl}`);
      const topo = await resp.json();
      this.features = decodeTopoJsonCountries(topo);
      this.buildSvg();
      this.ready = true;
      this.updateLabels(this.labels);
      this.update(this.state);
    } catch (err) {
      this.container.innerHTML = `<div class="world-map-loading">Map failed to load: ${err.message}</div>`;
    }
  }

  buildSvg() {
    const svg = createSvgEl("svg", {
      id: "world-map-svg",
      class: "world-map-svg",
      viewBox: `0 0 ${MAP_W} ${MAP_H}`,
      role: "img",
      "aria-label": "Interactive Natural Earth World Map with Vietnam heritage flag, Hoàng Sa & Trường Sa archipelagos, and 12 global export routes",
    });

    const vnFeature = this.features.find((f) => f.id === VIETNAM_ISO);
    const vnWorldPathD = vnFeature ? polygonsToPathD(vnFeature.polygons, projectWorld) : "";
    const vnInsetPathD = vnFeature ? polygonsToPathD(vnFeature.polygons, projectInset) : "";

    // 1. Defs: Ocean gradients, Vietnam Flag gradients, Glow filters, ClipPaths
    const defs = createSvgEl("defs");
    defs.innerHTML = `
      <linearGradient id="atlasOceanGrad" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#eaf3fb"/>
        <stop offset="55%" stop-color="#e2eef9"/>
        <stop offset="100%" stop-color="#dceaf7"/>
      </linearGradient>

      <linearGradient id="insetSeaGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e3f0fb"/>
        <stop offset="100%" stop-color="#d2e6f7"/>
      </linearGradient>

      <linearGradient id="vnFlagRedGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#DA251D"/>
        <stop offset="55%" stop-color="#C81E1A"/>
        <stop offset="100%" stop-color="#B91C1C"/>
      </linearGradient>

      <linearGradient id="vnFlagSheen" x1="0" y1="0" x2="1" y2="0.8">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.14"/>
      </linearGradient>

      <linearGradient id="routeAirGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#DA251D"/>
        <stop offset="48%" stop-color="#D4A037"/>
        <stop offset="100%" stop-color="#007AFF"/>
      </linearGradient>

      <linearGradient id="routeSeaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#D4A037"/>
        <stop offset="50%" stop-color="#0F766E"/>
        <stop offset="100%" stop-color="#007AFF"/>
      </linearGradient>

      <filter id="vnGoldGlow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="1" stdDeviation="2.4" flood-color="#D4A037" flood-opacity="0.72"/>
      </filter>

      <filter id="insetShadow" x="-12%" y="-12%" width="128%" height="130%">
        <feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#0f172a" flood-opacity="0.14"/>
      </filter>

      <filter id="routeGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.2"/>
      </filter>

      <clipPath id="vn-main-clip">
        <path d="${vnWorldPathD}"/>
      </clipPath>

      <clipPath id="vn-inset-clip">
        <path d="${vnInsetPathD}"/>
      </clipPath>

      <clipPath id="inset-box-clip">
        <rect x="${INSET.x}" y="${INSET.y + INSET.headerH}" width="${INSET.w}" height="${INSET.h - INSET.headerH}" rx="0"/>
      </clipPath>

      <clipPath id="inset-outer-clip">
        <rect x="${INSET.x}" y="${INSET.y}" width="${INSET.w}" height="${INSET.h}" rx="14"/>
      </clipPath>
    `;
    svg.appendChild(defs);

    // 2. Ocean Background
    svg.appendChild(createSvgEl("rect", {
      width: MAP_W,
      height: MAP_H,
      rx: 16,
      fill: "url(#atlasOceanGrad)",
    }));

    // 3. Subtle Apple Maps / Stripe Atlas Graticule (every 30° lon, 20° lat)
    const gratGroup = createSvgEl("g", {
      class: "map-graticule",
      stroke: "rgba(15, 23, 42, 0.055)",
      "stroke-width": 0.7,
      fill: "none",
    });
    for (let lon = -150; lon <= 150; lon += 30) {
      const [x] = projectWorld(lon, 0);
      gratGroup.appendChild(createSvgEl("line", { x1: x.toFixed(1), y1: 0, x2: x.toFixed(1), y2: MAP_H }));
    }
    for (let lat = -40; lat <= 60; lat += 20) {
      const [, y] = projectWorld(0, lat);
      const attrs = { x1: 0, y1: y.toFixed(1), x2: MAP_W, y2: y.toFixed(1) };
      if (lat === 0) {
        attrs["stroke-dasharray"] = "4 4";
        attrs.stroke = "rgba(15, 23, 42, 0.095)";
      }
      gratGroup.appendChild(createSvgEl("line", attrs));
    }
    svg.appendChild(gratGroup);

    // 4. All 177 Real Countries (minus Antarctica)
    const countriesGroup = createSvgEl("g", { class: "map-countries-layer" });
    this.countryPathByCode.clear();

    for (const feature of this.features) {
      if (feature.id === VIETNAM_ISO) continue; // Rendered separately on top with heritage flag
      const d = polygonsToPathD(feature.polygons, projectWorld);
      if (!d) continue;

      const exportCode = EXPORT_ISO_TO_CODE[feature.id];
      const pathEl = createSvgEl("path", {
        d,
        class: exportCode ? "map-country export-market" : "map-country",
      });

      if (exportCode) {
        const meta = this.countries.find((c) => c.code === exportCode);
        pathEl.dataset.countryCode = exportCode;
        pathEl.setAttribute("role", "button");
        pathEl.setAttribute("tabindex", "0");
        pathEl.setAttribute("aria-label", meta ? `${meta.name} (${exportCode})` : feature.name);

        const titleEl = createSvgEl("title");
        titleEl.textContent = meta
          ? `${meta.flag} ${meta.name} — ${meta.tradeAgreement}`
          : feature.name;
        pathEl.appendChild(titleEl);

        const activate = () => this.onSelectCountry && this.onSelectCountry(exportCode);
        pathEl.addEventListener("click", activate);
        pathEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activate();
          }
        });
        this.countryPathByCode.set(exportCode, pathEl);
      }

      countriesGroup.appendChild(pathEl);
    }
    svg.appendChild(countriesGroup);

    // 5. VIETNAM HERO LAYER (Embedded Red-Gold Star Flag inside real 704 S-curve + Glowing Dong Son Gold Border)
    const vnLayer = createSvgEl("g", { class: "map-vietnam-hero" });
    if (vnWorldPathD) {
      const [vnCx, vnCy] = projectWorld(106.2, 16.2);
      const vnFlagGroup = createSvgEl("g", { "clip-path": "url(#vn-main-clip)" });
      // Fill bounding rect covering Vietnam with heritage flag red
      vnFlagGroup.appendChild(createSvgEl("rect", {
        x: (vnCx - 28).toFixed(1),
        y: (vnCy - 45).toFixed(1),
        width: 56,
        height: 90,
        fill: "url(#vnFlagRedGrad)",
        opacity: "0.94",
      }));
      vnFlagGroup.appendChild(createSvgEl("rect", {
        x: (vnCx - 28).toFixed(1),
        y: (vnCy - 45).toFixed(1),
        width: 56,
        height: 90,
        fill: "url(#vnFlagSheen)",
      }));
      // Embedded subtle 5-pointed gold star centered inside Vietnam's S-curve
      vnFlagGroup.appendChild(createSvgEl("polygon", {
        points: buildStarPoints(vnCx - 1.2, vnCy + 1.5, 6.4, 2.55),
        fill: "#FFCD00",
        opacity: "0.92",
      }));
      vnLayer.appendChild(vnFlagGroup);

      // Glowing Dong Son gold territory outline
      const vnOutline = createSvgEl("path", {
        d: vnWorldPathD,
        fill: "none",
        stroke: "#D4A037",
        "stroke-width": 1.6,
        "stroke-linejoin": "round",
        filter: "url(#vnGoldGlow)",
      });
      const vnTitle = createSvgEl("title");
      vnTitle.textContent = "🇻🇳 Vietnam — Origin Export Hub (Hải Phòng · Cát Lái · Nội Bài · Hoàng Sa · Trường Sa)";
      vnOutline.appendChild(vnTitle);
      vnLayer.appendChild(vnOutline);
    }

    // 5b. Hoàng Sa & Trường Sa on Main World Map (real East Sea coordinates)
    this.appendArchipelagoMarker(vnLayer, HOANG_SA, projectWorld, { labelDx: 7, labelDy: 2.5, compact: true });
    this.appendArchipelagoMarker(vnLayer, TRUONG_SA, projectWorld, { labelDx: 7, labelDy: 3, compact: true });

    svg.appendChild(vnLayer);

    // 6. Subtle Ocean / Region Labels
    const watermarkGroup = createSvgEl("g", {
      class: "map-region-watermarks",
      "font-size": 9.2,
      "font-weight": 700,
      fill: "rgba(30, 58, 95, 0.28)",
      "letter-spacing": "0.14em",
      "pointer-events": "none",
    });
    const watermarks = [
      { text: "NORTH ATLANTIC", lon: -42, lat: 34 },
      { text: "INDIAN OCEAN", lon: 76, lat: -22 },
      { text: "PACIFIC OCEAN", lon: -146, lat: 18 },
    ];
    for (const w of watermarks) {
      const [wx, wy] = projectWorld(w.lon, w.lat);
      const t = createSvgEl("text", { x: wx.toFixed(1), y: wy.toFixed(1), "text-anchor": "middle" });
      t.textContent = w.text;
      watermarkGroup.appendChild(t);
    }
    svg.appendChild(watermarkGroup);

    // 7. Dynamic Route Arc Layer
    this.routeLayer = createSvgEl("g", { id: "map-route-layer" });
    svg.appendChild(this.routeLayer);

    // 8. Vietnam Origin Beacon Pulse (Main Map)
    const [origX, origY] = projectWorld(VIETNAM_ORIGIN_COORD[0], VIETNAM_ORIGIN_COORD[1]);
    const originBeacon = createSvgEl("g", {
      class: "map-origin-node",
      transform: `translate(${origX.toFixed(2)}, ${origY.toFixed(2)})`,
      "pointer-events": "none",
    });
    originBeacon.innerHTML = `
      <circle r="13" class="origin-pulse"/>
      <circle r="4.2" fill="#DA251D" stroke="#FFCD00" stroke-width="1.5"/>
    `;
    svg.appendChild(originBeacon);

    // 9. Interactive 12 Export Country Nodes Layer
    this.nodesLayer = createSvgEl("g", { id: "map-nodes-layer" });
    svg.appendChild(this.nodesLayer);

    // 10. VIETNAM SOVEREIGNTY & EXPORT HUB INSET CARD (Bottom-Left)
    svg.appendChild(this.buildVietnamInsetCard(vnInsetPathD));

    this.svg = svg;
    this.container.innerHTML = "";
    this.container.appendChild(svg);
  }

  appendArchipelagoMarker(parent, arch, projector, { labelDx = 7, labelDy = 3, compact = true } = {}) {
    const [cx, cy] = projector(arch.lon, arch.lat);
    const g = createSvgEl("g", { class: "vn-archipelago" });

    // Subtle sovereignty perimeter ring
    g.appendChild(createSvgEl("circle", {
      cx: cx.toFixed(2),
      cy: cy.toFixed(2),
      r: compact ? 5.2 : 11,
      fill: "rgba(218, 37, 29, 0.08)",
      stroke: "#D4A037",
      "stroke-width": compact ? 0.75 : 1.0,
      "stroke-dasharray": compact ? "2 1.5" : "2.5 2",
    }));

    // Individual island dots at real archipelago coordinates
    for (const [ilon, ilat] of arch.islands) {
      const [ix, iy] = projector(ilon, ilat);
      g.appendChild(createSvgEl("circle", {
        cx: ix.toFixed(2),
        cy: iy.toFixed(2),
        r: compact ? 1.05 : 1.75,
        fill: "#DA251D",
        stroke: "#FFCD00",
        "stroke-width": compact ? 0.45 : 0.7,
      }));
    }

    // Center sovereignty pin
    g.appendChild(createSvgEl("circle", {
      cx: cx.toFixed(2),
      cy: cy.toFixed(2),
      r: compact ? 1.5 : 2.2,
      fill: "#FFCD00",
      stroke: "#B91C1C",
      "stroke-width": 0.6,
    }));

    // Crisp text label with white halo for effortless legibility
    const label = createSvgEl("text", {
      x: (cx + labelDx).toFixed(2),
      y: (cy + labelDy).toFixed(2),
      class: compact ? "vn-arch-label-world" : "vn-arch-label-inset",
      ...(compact ? {} : { "data-map-i18n": arch === HOANG_SA ? "hoangSaInset" : "truongSaInset" }),
    });
    label.textContent = compact ? arch.name : arch.insetName;
    g.appendChild(label);

    parent.appendChild(g);
  }

  updateLabels(labels = {}) {
    this.labels = { ...this.labels, ...labels };
    if (!this.svg) return;
    for (const [key, value] of Object.entries(this.labels)) {
      const el = this.svg.querySelector(`[data-map-i18n="${key}"]`);
      if (el && value) el.textContent = value;
    }
  }

  buildVietnamInsetCard(vnInsetPathD) {
    const g = createSvgEl("g", {
      class: "vn-inset-card",
      filter: "url(#insetShadow)",
    });

    // Outer frosted glass card container
    g.appendChild(createSvgEl("rect", {
      x: INSET.x,
      y: INSET.y,
      width: INSET.w,
      height: INSET.h,
      rx: 14,
      fill: "rgba(255, 255, 255, 0.94)",
      stroke: "rgba(15, 23, 42, 0.14)",
      "stroke-width": 1,
    }));

    // Inner clipped group for header + map canvas
    const inner = createSvgEl("g", { "clip-path": "url(#inset-outer-clip)" });

    // Header bar
    inner.appendChild(createSvgEl("rect", {
      x: INSET.x,
      y: INSET.y,
      width: INSET.w,
      height: INSET.headerH,
      fill: "rgba(255, 255, 255, 0.96)",
    }));
    inner.appendChild(createSvgEl("line", {
      x1: INSET.x,
      y1: INSET.y + INSET.headerH,
      x2: INSET.x + INSET.w,
      y2: INSET.y + INSET.headerH,
      stroke: "rgba(15, 23, 42, 0.08)",
      "stroke-width": 1,
    }));

    // Mini Vietnam flag icon in inset header
    const fx = INSET.x + 10;
    const fy = INSET.y + 7;
    inner.appendChild(createSvgEl("rect", {
      x: fx,
      y: fy,
      width: 15,
      height: 10,
      rx: 2,
      fill: "#DA251D",
    }));
    inner.appendChild(createSvgEl("polygon", {
      points: buildStarPoints(fx + 7.5, fy + 5.2, 3.2, 1.3),
      fill: "#FFCD00",
    }));

    const headerTitle = createSvgEl("text", {
      x: INSET.x + 30,
      y: INSET.y + 15.5,
      fill: "#0f172a",
      "font-size": 8.4,
      "font-weight": 800,
      "letter-spacing": "0.03em",
      "data-map-i18n": "insetHeader",
    });
    headerTitle.textContent = "VIETNAM · SOVEREIGNTY & PORTS";
    inner.appendChild(headerTitle);

    // Map sea area inside inset
    const mapArea = createSvgEl("g", { "clip-path": "url(#inset-box-clip)" });
    mapArea.appendChild(createSvgEl("rect", {
      x: INSET.x,
      y: INSET.y + INSET.headerH,
      width: INSET.w,
      height: INSET.h - INSET.headerH,
      fill: "url(#insetSeaGrad)",
    }));

    // Subtle inset graticule
    for (let lon = 104; lon <= 116; lon += 4) {
      const [gx] = projectInset(lon, 15);
      mapArea.appendChild(createSvgEl("line", {
        x1: gx.toFixed(1),
        y1: INSET.y + INSET.headerH,
        x2: gx.toFixed(1),
        y2: INSET.y + INSET.h,
        stroke: "rgba(15, 23, 42, 0.055)",
        "stroke-width": 0.6,
      }));
    }
    for (let lat = 10; lat <= 22; lat += 4) {
      const [, gy] = projectInset(108, lat);
      mapArea.appendChild(createSvgEl("line", {
        x1: INSET.x,
        y1: gy.toFixed(1),
        x2: INSET.x + INSET.w,
        y2: gy.toFixed(1),
        stroke: "rgba(15, 23, 42, 0.055)",
        "stroke-width": 0.6,
      }));
    }

    // Faint regional neighbors for realistic East Sea cartographic context
    const neighborIds = new Set(["156", "418", "116", "764", "608", "458", "158"]);
    for (const f of this.features) {
      if (!neighborIds.has(f.id)) continue;
      const nd = polygonsToPathD(f.polygons, projectInset);
      if (!nd) continue;
      mapArea.appendChild(createSvgEl("path", {
        d: nd,
        fill: "#edf2f7",
        stroke: "#cbd5e1",
        "stroke-width": 0.55,
      }));
    }

    // "EAST SEA" sea label
    const [bdX, bdY] = projectInset(112.9, 13.6);
    const bdText = createSvgEl("text", {
      x: bdX.toFixed(1),
      y: bdY.toFixed(1),
      "text-anchor": "middle",
      fill: "rgba(15, 65, 115, 0.36)",
      "font-size": 7.4,
      "font-weight": 700,
      "letter-spacing": "0.14em",
      "data-map-i18n": "eastSea",
    });
    bdText.textContent = "EAST SEA";
    mapArea.appendChild(bdText);

    // Zoomed Vietnam S-shape with embedded Red Flag & Gold Star inside territory border
    if (vnInsetPathD) {
      const [starX, starY] = projectInset(106.05, 16.0);
      const vnInsetFlag = createSvgEl("g", { "clip-path": "url(#vn-inset-clip)" });
      vnInsetFlag.appendChild(createSvgEl("rect", {
        x: INSET.x,
        y: INSET.y + INSET.headerH,
        width: INSET.w,
        height: INSET.h - INSET.headerH,
        fill: "url(#vnFlagRedGrad)",
        opacity: "0.93",
      }));
      vnInsetFlag.appendChild(createSvgEl("rect", {
        x: INSET.x,
        y: INSET.y + INSET.headerH,
        width: INSET.w,
        height: INSET.h - INSET.headerH,
        fill: "url(#vnFlagSheen)",
      }));
      // Prominent heritage 5-pointed gold star embedded cleanly inside Vietnam's territory
      vnInsetFlag.appendChild(createSvgEl("polygon", {
        points: buildStarPoints(starX, starY, 17, 6.8),
        fill: "#FFCD00",
        opacity: "0.88",
      }));
      mapArea.appendChild(vnInsetFlag);

      // Glowing Dong Son gold border around Vietnam in inset
      mapArea.appendChild(createSvgEl("path", {
        d: vnInsetPathD,
        fill: "none",
        stroke: "#D4A037",
        "stroke-width": 1.65,
        "stroke-linejoin": "round",
        filter: "url(#vnGoldGlow)",
      }));
    }

    // Export Gateways: Hà Nội / Hải Phòng (HAN) & TP.HCM / Cát Lái (SGN)
    const gateways = [
      { lon: 106.25, lat: 20.95, label: "Hà Nội / Hải Phòng (HAN)", dx: 6, dy: -4, anchor: "start" },
      { lon: 106.7, lat: 10.78, label: "TP.HCM / Cát Lái (SGN)", dx: -5, dy: 12, anchor: "middle" },
    ];
    for (const gw of gateways) {
      const [gx, gy] = projectInset(gw.lon, gw.lat);
      mapArea.appendChild(createSvgEl("circle", {
        cx: gx.toFixed(1),
        cy: gy.toFixed(1),
        r: 3.1,
        fill: "#ffffff",
        stroke: "#B91C1C",
        "stroke-width": 1.5,
      }));
      const gt = createSvgEl("text", {
        x: (gx + gw.dx).toFixed(1),
        y: (gy + gw.dy).toFixed(1),
        "text-anchor": gw.anchor,
        class: "vn-inset-city-label",
      });
      gt.textContent = gw.label;
      mapArea.appendChild(gt);
    }

    // Hoàng Sa & Trường Sa in Inset Card (clear, unmistakable labels)
    this.appendArchipelagoMarker(mapArea, HOANG_SA, projectInset, { labelDx: -6, labelDy: -13, compact: false });
    this.appendArchipelagoMarker(mapArea, TRUONG_SA, projectInset, { labelDx: -12, labelDy: 18, compact: false });

    inner.appendChild(mapArea);
    g.appendChild(inner);
    return g;
  }

  update({ selectedCountry, shippingMode, activeContinent } = {}) {
    if (selectedCountry) this.state.selectedCountry = selectedCountry;
    if (shippingMode) this.state.shippingMode = shippingMode;
    if (activeContinent !== undefined) this.state.activeContinent = activeContinent;
    if (!this.ready) return;

    const selected = this.countries.find((c) => c.code === this.state.selectedCountry) || this.countries[0];
    if (!selected) return;

    // 1. Sync country polygon highlight classes
    for (const [code, pathEl] of this.countryPathByCode.entries()) {
      const meta = this.countries.find((c) => c.code === code);
      const isSelected = code === selected.code;
      const isDimmed = this.state.activeContinent !== "all" && meta && meta.continent !== this.state.activeContinent;
      pathEl.classList.toggle("selected", isSelected);
      pathEl.classList.toggle("dimmed", Boolean(isDimmed));
    }

    // 2. Render Animated Route Arc from Vietnam to Selected Destination
    this.renderRouteArc(selected);

    // 3. Render 12 Interactive Coordinate Nodes
    this.renderCountryNodes(selected);
  }

  renderRouteArc(selected) {
    if (!this.routeLayer) return;
    const destCoord = COUNTRY_COORDS[selected.code];
    if (!destCoord) return;

    const [ox, oy] = projectWorld(VIETNAM_ORIGIN_COORD[0], VIETNAM_ORIGIN_COORD[1]);
    const [dx, dy] = projectWorld(destCoord[0], destCoord[1]);

    const midX = (ox + dx) / 2;
    const dist = Math.hypot(dx - ox, dy - oy);
    const arcLift = Math.min(130, Math.max(38, dist * 0.27));
    const ctrlY = Math.max(18, Math.min(oy, dy) - arcLift);
    const pathD = `M ${ox.toFixed(2)} ${oy.toFixed(2)} Q ${midX.toFixed(2)} ${ctrlY.toFixed(2)} ${dx.toFixed(2)} ${dy.toFixed(2)}`;

    const isAir = this.state.shippingMode === "air";
    const gradId = isAir ? "routeAirGrad" : "routeSeaGrad";
    const modeTag = isAir
      ? `✈ Air Express · ${selected.airDays}`
      : `🚢 Sea LCL · ${selected.seaDays}`;
    const pillColor = isAir ? "#B91C1C" : "#0F766E";
    const pillStroke = isAir ? "rgba(185, 28, 28, 0.28)" : "rgba(15, 118, 110, 0.3)";
    const animDur = isAir ? "2.6s" : "4.4s";

    // Quadratic Bezier midpoint at t=0.5
    const labelX = 0.25 * ox + 0.5 * midX + 0.25 * dx;
    const labelY = 0.25 * oy + 0.5 * ctrlY + 0.25 * dy;
    const badgeW = Math.max(124, modeTag.length * 6.3 + 20);
    const clampedLabelX = Math.max(badgeW / 2 + 10, Math.min(MAP_W - badgeW / 2 - 10, labelX));
    const clampedLabelY = Math.max(18, Math.min(MAP_H - 34, labelY - 12));

    this.routeLayer.innerHTML = `
      <path d="${pathD}" class="map-route-halo" fill="none" stroke="url(#${gradId})" stroke-width="6.5" stroke-linecap="round" opacity="0.22"/>
      <path id="active-export-arc" d="${pathD}" class="map-route-line ${isAir ? "air" : "sea"}" fill="none" stroke="url(#${gradId})" stroke-width="2.6" stroke-linecap="round" filter="url(#routeGlowFilter)"/>
      <circle r="4.2" fill="${isAir ? "#FFCD00" : "#ffffff"}" stroke="${isAir ? "#DA251D" : "#007AFF"}" stroke-width="1.8">
        <animateMotion dur="${animDur}" repeatCount="indefinite" rotate="auto">
          <mpath href="#active-export-arc"/>
        </animateMotion>
      </circle>
      <g transform="translate(${(clampedLabelX - badgeW / 2).toFixed(1)}, ${clampedLabelY.toFixed(1)})">
        <rect width="${badgeW}" height="22" rx="11" fill="rgba(255, 255, 255, 0.96)" stroke="${pillStroke}" stroke-width="1"/>
        <text x="${(badgeW / 2).toFixed(1)}" y="14.5" text-anchor="middle" fill="${pillColor}" font-size="9.8" font-weight="700">${modeTag}</text>
      </g>
    `;
  }

  renderCountryNodes(selected) {
    if (!this.nodesLayer) return;
    this.nodesLayer.innerHTML = "";

    for (const country of this.countries) {
      const coord = COUNTRY_COORDS[country.code];
      if (!coord) continue;
      const [cx, cy] = projectWorld(coord[0], coord[1]);
      const isSelected = country.code === selected.code;
      const isDimmed = this.state.activeContinent !== "all" && country.continent !== this.state.activeContinent;
      const tier = getTariffTierClass(country.tariffRate);

      const g = createSvgEl("g", {
        class: `map-country-node tier-${tier} ${isSelected ? "selected" : ""} ${isDimmed ? "dimmed" : ""}`,
        transform: `translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`,
        role: "button",
        tabindex: "0",
        "aria-label": `${country.name} (${country.code}), ${country.tradeAgreement}`,
      });
      g.dataset.countryCode = country.code;

      if (isSelected) {
        g.appendChild(createSvgEl("circle", { r: 14, class: "node-active-ring" }));
      }
      g.appendChild(createSvgEl("circle", { r: isSelected ? 8.5 : 6.5, class: "node-halo" }));
      g.appendChild(createSvgEl("circle", { r: isSelected ? 5 : 3.8, class: "node-core" }));

      const textStr = isSelected
        ? `${country.code} · ${Math.round(country.tariffRate * 1000) / 10}%`
        : country.code;
      const w = isSelected ? 64 : 26;
      const off = LABEL_OFFSETS[country.code] || { dx: 0, dy: -20 };
      const boxX = off.dx - w / 2;
      const boxY = off.dy;

      g.appendChild(createSvgEl("rect", {
        x: boxX.toFixed(1),
        y: boxY.toFixed(1),
        width: w,
        height: 15.5,
        rx: 7.75,
        class: "node-pill-bg",
      }));

      const txt = createSvgEl("text", {
        x: off.dx.toFixed(1),
        y: (boxY + 10.8).toFixed(1),
        "text-anchor": "middle",
        class: "node-pill-text",
      });
      txt.textContent = textStr;
      g.appendChild(txt);

      const activate = () => this.onSelectCountry && this.onSelectCountry(country.code);
      g.addEventListener("click", activate);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });

      this.nodesLayer.appendChild(g);
    }
  }
}
