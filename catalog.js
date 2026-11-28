// Pure ES module (no DOM dependencies) for AKauto Saigon Open Agentic SME Service Portal.
// Imported by both the main portal UI (app.js / site-actions.js) and the cross-origin
// hidden-iframe bridge (bridge/bridge-actions.js).

export const PORTAL_INFO = Object.freeze({
  name: "AKauto Saigon",
  subtitle: "Open Agentic SME Service Portal",
  city: "Ho Chi Minh City, Vietnam",
  serverCostUsd: 0,
  protocol: "Open Agentic Web MVP 0.3",
  hotline: "090 3939 683",
  hours: "08:00 - 18:30 (Mon - Sun)",
});

export const SERVICES = Object.freeze([
  Object.freeze({
    id: "3M-CR-PRO",
    name: "3M Crystalline Pro Window Film",
    category: "window-film",
    categoryLabel: "Window Film",
    priceUsd: 420,
    priceVnd: "10,500,000 VND",
    duration: "120 mins",
    warranty: "10-year electronic warranty",
    highlights: [
      "99.9% UV block & superior IR heat rejection",
      "Optical clarity with zero signal interference",
      "Official 3M Vietnam e-warranty registration",
    ],
    promo: "Free IR heat-meter test + 15% early-bird",
    badge: "Flagship",
  }),
  Object.freeze({
    id: "AC-990K",
    name: "3M A/C Evaporator Endoscopy Combo",
    category: "ac-care",
    categoryLabel: "A/C Care",
    priceUsd: 39,
    priceVnd: "990,000 VND",
    duration: "45 mins",
    warranty: "6-month odor-free guarantee",
    highlights: [
      "Deep endoscopic coil cleaning without dashboard removal",
      "Eliminates mold, bacteria, and musty cabin odors",
      "Includes complimentary basic exterior wash gift",
    ],
    promo: "Free basic exterior wash + cabin filter inspection",
    badge: "Best Seller",
  }),
  Object.freeze({
    id: "PPF-GLOSS",
    name: "Full-Body 3M Gloss PPF Shield",
    category: "ppf",
    categoryLabel: "Paint Protection",
    priceUsd: 1650,
    priceVnd: "42,000,000 VND",
    duration: "2 days",
    warranty: "7-year warranty",
    highlights: [
      "Self-healing aliphatic polyurethane gloss film",
      "Protects against stone chips, road debris, and scratches",
      "Installed in dust-controlled cleanroom bay",
    ],
    promo: "Free headlight PPF + annual maintenance check",
    badge: "Premium",
  }),
  Object.freeze({
    id: "CERAMIC-9H",
    name: "Graphene Ceramic Coating",
    category: "ceramic",
    categoryLabel: "Ceramic Coating",
    priceUsd: 320,
    priceVnd: "8,000,000 VND",
    duration: "2 days",
    warranty: "5-year gloss warranty",
    highlights: [
      "2-day infrared curing for deep hydrophobic gloss",
      "High water-beading angle and UV oxidation shield",
      "Multi-stage paint correction before application",
    ],
    promo: "Free windshield water-repellent glass coating",
    badge: "Gloss Shield",
  }),
]);

export const BAYS = Object.freeze([
  Object.freeze({
    branchId: "tan_son",
    branchName: "Tan Son Center",
    address: "377 Tan Son, Ward 15, Tan Binh District, Ho Chi Minh City",
    hours: "08:00 - 18:30",
    totalBays: 6,
    occupiedBays: 3,
    openSlotsCount: 3,
    openSlots: ["09:30", "13:30", "16:00"],
    specialties: [
      "3M Crystalline Cleanroom",
      "A/C Endoscopy Bay",
      "Full-Body PPF Cleanroom",
      "Ceramic IR Curing",
    ],
  }),
  Object.freeze({
    branchId: "binh_thanh",
    branchName: "Binh Thanh Center",
    address: "34-36 Nguyen Huu Canh, Ward 22, Binh Thanh District, Ho Chi Minh City",
    hours: "08:00 - 18:30",
    totalBays: 5,
    occupiedBays: 3,
    openSlotsCount: 2,
    openSlots: ["10:30", "15:00"],
    specialties: [
      "3M Crystalline Cleanroom",
      "A/C Endoscopy Bay",
      "Graphene Ceramic Coating",
    ],
  }),
]);

export const ACTIVE_CAMPAIGNS = Object.freeze([
  Object.freeze({
    id: "CAMP-3M-100",
    title: "100-Video 3M Film Funnel",
    serviceId: "3M-CR-PRO",
    status: "agency_ready",
    summary: "100-video 3M Crystalline Pro conversion funnel targeting Ho Chi Minh City car owners.",
    scriptAssets: "29 no-VJ macro scripts ready for production",
    agencyPartner: "Media Agency OS 3D",
  }),
  Object.freeze({
    id: "CAMP-AC-990K",
    title: "990K A/C Endoscopy Local Lead Sprint",
    serviceId: "AC-990K",
    status: "queued",
    summary: "Macro before-and-after endoscopic coil cleaning reels highlighting 45-minute turnaround.",
    scriptAssets: "12 endoscopy hook templates prepared",
    agencyPartner: "Media Agency OS 3D",
  }),
]);

const VALID_CATEGORIES = ["all", "window-film", "ac-care", "ppf", "ceramic"];
const VALID_BRANCHES = ["all", "tan_son", "binh_thanh"];

function normalizeCategory(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "all";
  }
  const value = String(raw).trim().toLowerCase();
  if (VALID_CATEGORIES.includes(value)) {
    return value;
  }
  return null;
}

function normalizeBranch(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "all";
  }
  const value = String(raw).trim().toLowerCase();
  if (VALID_BRANCHES.includes(value)) {
    return value;
  }
  if (value.includes("tan son") || value.includes("tân sơn")) {
    return "tan_son";
  }
  if (value.includes("binh thanh") || value.includes("bình thạnh") || value.includes("nguyen huu canh")) {
    return "binh_thanh";
  }
  return null;
}

export function getPromoSummary() {
  return {
    ok: true,
    portal: PORTAL_INFO.name,
    server_cost_usd: PORTAL_INFO.serverCostUsd,
    active_promos: SERVICES.map((s) => ({
      service_id: s.id,
      service_name: s.name,
      price_usd: s.priceUsd,
      price_vnd: s.priceVnd,
      promo: s.promo,
    })),
    active_campaigns: ACTIVE_CAMPAIGNS.map((c) => ({ ...c })),
  };
}

export function getServiceCatalog(category = "all") {
  const normalized = normalizeCategory(category);
  if (!normalized) {
    return {
      ok: false,
      field: "category",
      reason: `Unknown service category "${category}". Use one of: ${VALID_CATEGORIES.join(", ")}.`,
      valid_categories: [...VALID_CATEGORIES],
    };
  }

  const filtered = normalized === "all"
    ? SERVICES
    : SERVICES.filter((item) => item.category === normalized);

  return {
    ok: true,
    portal: PORTAL_INFO.name,
    city: PORTAL_INFO.city,
    server_cost_usd: PORTAL_INFO.serverCostUsd,
    filter: normalized,
    count: filtered.length,
    services: filtered.map((s) => ({
      ...s,
      highlights: [...s.highlights],
    })),
    active_campaigns: ACTIVE_CAMPAIGNS.map((c) => ({ ...c })),
    note: "Read-only SME catalog published on the Open Agentic Web. No online payment or automated booking is processed on this static portal.",
  };
}

export function getBayAvailability(branch = "all") {
  const normalized = normalizeBranch(branch);
  if (!normalized) {
    return {
      ok: false,
      field: "branch",
      reason: `Unknown branch "${branch}". Use one of: ${VALID_BRANCHES.join(", ")}.`,
      valid_branches: [...VALID_BRANCHES],
    };
  }

  const matched = normalized === "all"
    ? BAYS
    : BAYS.filter((b) => b.branchId === normalized);

  const totalOpenSlots = matched.reduce((sum, b) => sum + b.openSlotsCount, 0);

  return {
    ok: true,
    portal: PORTAL_INFO.name,
    date_label: "Today (Ho Chi Minh City, ICT)",
    filter: normalized,
    total_open_slots: totalOpenSlots,
    branches: matched.map((b) => ({
      ...b,
      openSlots: [...b.openSlots],
      specialties: [...b.specialties],
    })),
    hotline: PORTAL_INFO.hotline,
    note: "Live service-bay availability snapshot (read-only). Visitors confirm appointments via hotline or in person.",
  };
}
