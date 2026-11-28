// Pure ES module (no DOM dependencies) for VietCraft & OCOP Cooperative Portal.
// Imported by both the main portal UI (app.js / site-actions.js) and the cross-origin
// hidden-iframe bridge (bridge/bridge-actions.js).

export const PORTAL_INFO = Object.freeze({
  name: "VietCraft & OCOP Cooperative Portal",
  shortName: "VietCraft Co-op",
  subtitle: "Vietnamese Heritage Craft & 5-Star OCOP Export Portal",
  country: "Vietnam",
  serverCostUsd: 0,
  protocol: "Open Agentic Web MVP 0.3",
  exportDesk: "+84 24 3874 0950",
  hours: "08:00 - 18:00 ICT (Mon - Sat)",
  partnerPlatform: "VietOrigin Export OS 3D",
});

export const PRODUCTS = Object.freeze([
  Object.freeze({
    id: "BT-CELADON-01",
    name: "Bát Tràng Hand-Carved Celadon Tea Set",
    vietnameseName: "Bộ Trà Men Ngọc Khắc Tay Bát Tràng",
    category: "ceramics",
    categoryLabel: "Ceramics",
    origin: "Gia Lâm, Hà Nội",
    region: "hanoi",
    cooperativeId: "bat_trang",
    cooperativeName: "Bát Tràng Kiln Collective",
    fobPriceUsd: 68,
    artisanCostUsd: 54,
    unitWeightKg: 2.4,
    fobUnit: "set",
    fobPriceLabel: "$68/set FOB",
    imageUrl: "./assets/prod-battrang.jpg",
    departurePort: "Hai Phong Seaport / Noi Bai Air",
    middlemanPriceUsd: 185,
    middlemanPriceLabel: "$185/set",
    buyerSavingsPct: 63,
    inventoryCount: 420,
    inventoryUnit: "sets",
    inventoryLabel: "420 sets ready",
    artisanIncomeUplift: "+52% direct artisan income",
    artisanIncomePct: 52,
    keySpec: "100% wood-fired artisan ceramic",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "Lead-Free Glaze Certified"],
    leadTime: "10–14 days FOB Hai Phong",
    moq: "50 sets",
    packagingSpec: "5-ply export carton + CNC-cut EPE foam cradle + honeycomb dividers + ISPM-15 fumigated wood crate + ShockWatch® impact sensor (100% breakage replacement guarantee)",
    preservationGuide: "Hand-wash with warm water and mild soap; avoid thermal shock (>80°C sudden delta) to preserve natural jade celadon crackle glaze.",
    highlights: [
      "100% wood-fired artisan ceramic glazed in traditional jade-green celadon",
      "Hand-carved lotus relief by 4th-generation Gia Lâm master potters",
      "Direct cooperative FOB pricing cuts 3 trading layers (+52% direct artisan income)",
    ],
    badge: "5-Star Heritage",
    accentTone: "celadon",
  }),
  Object.freeze({
    id: "VP-SILK-02",
    name: "Vạn Phúc Natural Mulberry Heritage Silk Scarf",
    vietnameseName: "Khăn Lụa Tơ Tằm Tự Nhiên Vạn Phúc",
    category: "silk",
    categoryLabel: "Silk",
    origin: "Hà Đông, Hà Nội · 1,000-year silk village",
    region: "hanoi",
    cooperativeId: "van_phuc",
    cooperativeName: "Vạn Phúc Silk Guild",
    fobPriceUsd: 42,
    artisanCostUsd: 33.5,
    unitWeightKg: 0.25,
    fobUnit: "pc",
    fobPriceLabel: "$42/pc FOB",
    imageUrl: "./assets/prod-vanphuc.jpg",
    departurePort: "Noi Bai Air / Hai Phong Seaport",
    middlemanPriceUsd: 118,
    middlemanPriceLabel: "$118/pc",
    buyerSavingsPct: 64,
    inventoryCount: 650,
    inventoryUnit: "pcs",
    inventoryLabel: "650 pcs ready",
    artisanIncomeUplift: "+46% direct artisan income",
    artisanIncomePct: 46,
    keySpec: "OEKO-TEX natural dye · 100% mulberry silk",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "OEKO-TEX Standard 100"],
    leadTime: "7–10 days FOB Noi Bai Air / Hai Phong",
    moq: "80 pcs",
    packagingSpec: "Acid-free archival tissue + breathable cotton pouch + food-grade desiccant + moisture-barrier liner (RH < 45%)",
    preservationGuide: "Hand-wash cold (<30°C) with pH-neutral silk cleanser; dry flat in shade; steam on low silk setting; store away from direct sunlight.",
    highlights: [
      "Woven in the 1,000-year Vạn Phúc silk village on heritage shuttle looms",
      "OEKO-TEX natural botanical dye with breathable double-faced satin luster",
      "Direct guild export channel delivering +46% direct artisan income",
    ],
    badge: "1,000-Year Craft",
    accentTone: "crimson",
  }),
  Object.freeze({
    id: "DL-ARABICA-03",
    name: "Cầu Đất High-Altitude Honey Arabica Coffee",
    vietnameseName: "Cà Phê Arabica Honey Cầu Đất Đà Lạt",
    category: "coffee",
    categoryLabel: "Coffee",
    origin: "Đà Lạt, Lâm Đồng · 1,550m",
    region: "lam_dong",
    cooperativeId: "cau_dat",
    cooperativeName: "Cầu Đất Coffee Farmers Co-op",
    fobPriceUsd: 14.5,
    artisanCostUsd: 11.6,
    unitWeightKg: 1.0,
    fobUnit: "bag",
    fobPriceLabel: "$14.50/kg FOB",
    imageUrl: "./assets/prod-caudat.jpg",
    departurePort: "Cat Lai HCMC / Tan Son Nhat Air",
    middlemanPriceUsd: 36,
    middlemanPriceLabel: "$36/kg",
    buyerSavingsPct: 60,
    inventoryCount: 3200,
    inventoryUnit: "kg",
    inventoryLabel: "3,200 kg harvest ready",
    artisanIncomeUplift: "+45% direct farmer income",
    artisanIncomePct: 45,
    keySpec: "5-Star OCOP & Rainforest Alliance · 1,550m",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "Rainforest Alliance"],
    leadTime: "5–8 days FOB Cat Lai HCMC",
    moq: "250 kg",
    packagingSpec: "3-ply aluminum barrier pouch with 1-way CO₂ degassing valve + Nitrogen flush + insulated thermal liner (15–22°C)",
    preservationGuide: "Store sealed in a cool, dry place at 15–22°C away from light and odors; reseal tightly after opening to preserve honey-process aromatics.",
    highlights: [
      "Single-origin Bourbon & Typica honey-processed at 1,550m in Cầu Đất, Đà Lạt",
      "Certified 5-Star OCOP & Rainforest Alliance with 85.5+ SCA cupping notes",
      "Farmgate direct export pricing ensures +45% direct farmer income",
    ],
    badge: "5-Star OCOP",
    accentTone: "gold",
  }),
  Object.freeze({
    id: "TN-SHANTUYET-04",
    name: "Suối Giàng Ancient Shan Tuyết White Tea",
    vietnameseName: "Bạch Trà Shan Tuyết Cổ Thụ Suối Giàng",
    category: "tea",
    categoryLabel: "Tea",
    origin: "Yên Bái · 300-year wild trees",
    region: "yen_bai",
    cooperativeId: "suoi_giang",
    cooperativeName: "Suối Giàng Highland Tea Co-op",
    fobPriceUsd: 95,
    artisanCostUsd: 78,
    unitWeightKg: 0.5,
    fobUnit: "tin",
    fobPriceLabel: "$95/kg FOB",
    imageUrl: "./assets/prod-shantuyet.jpg",
    departurePort: "Noi Bai Air / Hai Phong Seaport",
    middlemanPriceUsd: 240,
    middlemanPriceLabel: "$240/kg",
    buyerSavingsPct: 60,
    inventoryCount: 480,
    inventoryUnit: "kg",
    inventoryLabel: "480 kg ready",
    artisanIncomeUplift: "+50% direct highland farmer income",
    artisanIncomePct: 50,
    keySpec: "EU/USDA Organic · 300-year wild trees",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "EU/USDA Organic"],
    leadTime: "7–12 days FOB Hai Phong / Noi Bai Air",
    moq: "30 kg",
    packagingSpec: "3-ply aluminum foil pouch with 1-way CO₂ valve + Nitrogen flush + airtight tin + insulated thermal liner (15–22°C)",
    preservationGuide: "Keep airtight in cool dry storage (15–22°C, RH < 50%); brew at 80–85°C for 2–3 minutes to unlock wild honey & floral notes.",
    highlights: [
      "Hand-plucked silver buds from 300-year wild Shan Tuyết trees at 1,400m in Yên Bái",
      "Dual EU & USDA Organic certification with sun-withered wild honey aroma",
      "Direct highland cooperative trade raises household earnings by +50%",
    ],
    badge: "EU/USDA Organic",
    accentTone: "celadon",
  }),
]);

export const COOPERATIVES = Object.freeze([
  Object.freeze({
    cooperativeId: "bat_trang",
    name: "Bát Tràng Kiln Collective",
    location: "Gia Lâm, Hà Nội",
    region: "hanoi",
    regionLabel: "Hà Nội",
    primaryProductId: "BT-CELADON-01",
    craftSpecialty: "Wood-Fired Celadon & Hand-Carved Ceramics",
    memberHouseholds: 38,
    readyExportLots: 14,
    readyStockSummary: "420 tea sets (14 export-packed lots)",
    monthlyCapacity: "1,200 sets / month",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "Lead-Free Glaze Lab"],
    leadTime: "10–14 days FOB Hai Phong",
    directIncomeUplift: "+52% direct artisan income",
  }),
  Object.freeze({
    cooperativeId: "van_phuc",
    name: "Vạn Phúc Silk Guild",
    location: "Hà Đông, Hà Nội",
    region: "hanoi",
    regionLabel: "Hà Nội",
    primaryProductId: "VP-SILK-02",
    craftSpecialty: "1,000-Year Natural Mulberry Heritage Silk",
    memberHouseholds: 52,
    readyExportLots: 18,
    readyStockSummary: "650 silk scarves (18 humidity-sealed lots)",
    monthlyCapacity: "2,000 scarves / month",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "OEKO-TEX Standard 100"],
    leadTime: "7–10 days FOB Noi Bai Air / Hai Phong",
    directIncomeUplift: "+46% direct artisan income",
  }),
  Object.freeze({
    cooperativeId: "cau_dat",
    name: "Cầu Đất Coffee Farmers Co-op",
    location: "Đà Lạt, Lâm Đồng (1,550m)",
    region: "lam_dong",
    regionLabel: "Lâm Đồng",
    primaryProductId: "DL-ARABICA-03",
    craftSpecialty: "High-Altitude Honey Arabica Specialty Coffee",
    memberHouseholds: 115,
    readyExportLots: 32,
    readyStockSummary: "3,200 kg green & roasted beans (32 GrainPro lots)",
    monthlyCapacity: "9,500 kg / month",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "Rainforest Alliance"],
    leadTime: "5–8 days FOB Cat Lai HCMC",
    directIncomeUplift: "+45% direct farmer income",
  }),
  Object.freeze({
    cooperativeId: "suoi_giang",
    name: "Suối Giàng Highland Tea Co-op",
    location: "Văn Chấn, Yên Bái (1,400m)",
    region: "yen_bai",
    regionLabel: "Yên Bái",
    primaryProductId: "TN-SHANTUYET-04",
    craftSpecialty: "300-Year Wild Ancient Shan Tuyết White Tea",
    memberHouseholds: 74,
    readyExportLots: 16,
    readyStockSummary: "480 kg spring-flush white tea (16 vacuum lots)",
    monthlyCapacity: "1,100 kg / season",
    certifications: ["C/O Form EUR.1", "OCOP 5-Star", "EU/USDA Organic"],
    leadTime: "7–12 days FOB Hai Phong / Noi Bai Air",
    directIncomeUplift: "+50% direct highland farmer income",
  }),
]);

export const EXPORT_PROGRAMS = Object.freeze([
  Object.freeze({
    id: "EVFTA-DIRECT-01",
    title: "EVFTA 0% Tariff Direct Cooperative Export Corridor",
    status: "export_ready",
    summary: "Direct FOB shipments with C/O Form EUR.1 from 4 Vietnamese cooperatives to EU, UK, US, and Japan specialty buyers.",
    impactNote: "Cuts 60–64% middleman markup · +45% to +52% direct artisan & farmer income",
    partnerPlatform: "VietOrigin Export OS 3D",
  }),
  Object.freeze({
    id: "OCOP-5STAR-SYNC",
    title: "Cross-Origin Cooperative Inventory & Origin Verification",
    status: "live_bridge",
    summary: "Live static Open Agentic Web bridge ($0 server cost) exposing verified FOB pricing, export lot counts, and lead times to VietOrigin Export OS 3D.",
    impactNote: "80 export-ready lots across 279 artisan & highland farming families",
    partnerPlatform: "VietOrigin Export OS 3D",
  }),
]);

const VALID_CATEGORIES = ["all", "ceramics", "silk", "coffee", "tea"];
const VALID_REGIONS = ["all", "hanoi", "lam_dong", "yen_bai"];

function normalizeCategory(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "all";
  }
  const value = String(raw).trim().toLowerCase();
  if (VALID_CATEGORIES.includes(value)) {
    return value;
  }
  if (value.includes("ceramic") || value.includes("celadon") || value.includes("bat trang") || value.includes("bát tràng") || value.includes("gốm")) {
    return "ceramics";
  }
  if (value.includes("silk") || value.includes("mulberry") || value.includes("van phuc") || value.includes("vạn phúc") || value.includes("lụa")) {
    return "silk";
  }
  if (value.includes("coffee") || value.includes("arabica") || value.includes("cau dat") || value.includes("cầu đất") || value.includes("cà phê")) {
    return "coffee";
  }
  if (value.includes("tea") || value.includes("shan tuyet") || value.includes("shan tuyết") || value.includes("suoi giang") || value.includes("suối giàng") || value.includes("trà")) {
    return "tea";
  }
  return null;
}

function normalizeRegion(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "all";
  }
  const value = String(raw).trim().toLowerCase();
  if (VALID_REGIONS.includes(value)) {
    return value;
  }
  if (value.includes("ha noi") || value.includes("hà nội") || value.includes("hanoi") || value.includes("bat trang") || value.includes("bát tràng") || value.includes("van phuc") || value.includes("vạn phúc") || value.includes("gia lam") || value.includes("ha dong")) {
    return "hanoi";
  }
  if (value.includes("lam dong") || value.includes("lâm đồng") || value.includes("da lat") || value.includes("đà lạt") || value.includes("cau dat") || value.includes("cầu đất")) {
    return "lam_dong";
  }
  if (value.includes("yen bai") || value.includes("yên bái") || value.includes("suoi giang") || value.includes("suối giàng") || value.includes("van chan")) {
    return "yen_bai";
  }
  return null;
}

export function getCooperativeCatalog(category = "all") {
  const normalized = normalizeCategory(category);
  if (!normalized) {
    return {
      ok: false,
      field: "category",
      reason: `Unknown product category "${category}". Use one of: ${VALID_CATEGORIES.join(", ")}.`,
      valid_categories: [...VALID_CATEGORIES],
    };
  }

  const filtered = normalized === "all"
    ? PRODUCTS
    : PRODUCTS.filter((item) => item.category === normalized);

  return {
    ok: true,
    portal: PORTAL_INFO.name,
    country: PORTAL_INFO.country,
    server_cost_usd: PORTAL_INFO.serverCostUsd,
    filter: normalized,
    count: filtered.length,
    products: filtered.map((p) => ({
      ...p,
      certifications: [...p.certifications],
      highlights: [...p.highlights],
    })),
    export_programs: EXPORT_PROGRAMS.map((e) => ({ ...e })),
    note: "Read-only Vietnamese cooperative FOB catalog published on the Open Agentic Web ($0 static hosting). No online payment, letter of credit, or binding export contract is executed on this static portal.",
  };
}

export function getArtisanCapacity(region = "all") {
  const normalized = normalizeRegion(region);
  if (!normalized) {
    return {
      ok: false,
      field: "region",
      reason: `Unknown region "${region}". Use one of: ${VALID_REGIONS.join(", ")}.`,
      valid_regions: [...VALID_REGIONS],
    };
  }

  const matched = normalized === "all"
    ? COOPERATIVES
    : COOPERATIVES.filter((c) => c.region === normalized);

  const totalReadyLots = matched.reduce((sum, c) => sum + c.readyExportLots, 0);
  const totalMemberHouseholds = matched.reduce((sum, c) => sum + c.memberHouseholds, 0);

  return {
    ok: true,
    portal: PORTAL_INFO.name,
    snapshot_label: "Current Export Window (Vietnam, ICT)",
    filter: normalized,
    cooperative_count: matched.length,
    total_ready_export_lots: totalReadyLots,
    total_member_households: totalMemberHouseholds,
    cooperatives: matched.map((c) => ({
      ...c,
      certifications: [...c.certifications],
    })),
    export_desk: PORTAL_INFO.exportDesk,
    note: "Live cooperative export lot capacity and certification snapshot (read-only). Confirm proforma invoices and FOB shipping schedules via the cooperative export desk.",
  };
}
