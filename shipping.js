// Pure ES module (no DOM dependencies) for global landed-cost & tariff estimation.
// Shared by the main VietCraft & OCOP UI (app.js / site-actions.js) and the
// cross-origin hidden-iframe bridge (bridge/bridge-actions.js).
import { PRODUCTS } from "./catalog.js";

const REGION_AIR_CARRIERS = Object.freeze({
  Europe: "Vietnam Airlines Cargo · DHL Express · Qatar Airways Cargo",
  "North America": "FedEx Priority · ANA Cargo · EVA Air Cargo",
  "Asia-Pacific": "Vietnam Airlines Cargo · ANA Cargo · Singapore Airlines Cargo",
  "Middle East": "Emirates SkyCargo · Qatar Airways Cargo",
  "South America": "DHL Express · LATAM Cargo",
});

const SEA_CARRIERS = "Maersk · CMA CGM · ONE (Ocean Network Express)";

export const SHIPMENT_STAGES = Object.freeze([
  "1. Artisan Lot Verified",
  "2. ShockWatch Packing",
  "3. Customs & C/O EUR.1",
  "4. Carrier Handover (HAN/SGN)",
  "5. In-Transit",
  "6. Delivered",
]);

export const SAMPLE_SHIPMENTS = Object.freeze({
  "VO-2026-DE88": Object.freeze({
    trackingCode: "VO-2026-DE88",
    sku: "BT-CELADON-01",
    productName: "Bát Tràng Hand-Carved Celadon Tea Set (100 sets · 240 kg)",
    origin: "Gia Lâm, Hà Nội → Nội Bài (HAN)",
    destination: "🇩🇪 Hamburg / Frankfurt, Germany",
    carrier: "Vietnam Airlines Cargo · DHL Express",
    tradeDoc: "C/O Form EUR.1 (EVFTA 0% Duty) · ShockWatch® Verified",
    currentStep: 5,
    eta: "ETA 2 days · In-flight HAN → FRA (AWB #738-49208812)",
    visualProofCount: "4/4 pre-shipment visual proof sets verified",
    lastUpdate: "Departed Noi Bai (HAN) · Temperature & ShockWatch® status: GREEN",
  }),
  "VO-2026-JP15": Object.freeze({
    trackingCode: "VO-2026-JP15",
    sku: "DL-ARABICA-03",
    productName: "Cầu Đất High-Altitude Honey Arabica Coffee (250 kg)",
    origin: "Đà Lạt, Lâm Đồng → Tân Sơn Nhất (SGN)",
    destination: "🇯🇵 Tokyo Narita (NRT), Japan",
    carrier: "ANA Cargo · Vietnam Airlines Cargo",
    tradeDoc: "C/O Form VJ (CPTPP/VJEPA 0% Duty) · Phytosanitary Cleared",
    currentStep: 4,
    eta: "ETA 3 days · Handed over to ANA Cargo at SGN Terminal",
    visualProofCount: "4/4 pre-shipment visual proof sets verified",
    lastUpdate: "Nitrogen-flushed CO₂-valve pouches loaded into 18°C thermal ULD",
  }),
});

export const ORIGIN_HUB = Object.freeze({
  countryCode: "VN",
  countryName: "Vietnam",
  hubLabel: "Vietnam · Hải Phòng / Cát Lái / Nội Bài",
  mapX: 778,
  mapY: 256,
});

export const CONTINENTS = Object.freeze([
  Object.freeze({ id: "all", label: "All Continents (12)" }),
  Object.freeze({ id: "Europe", label: "Europe · EVFTA 0%" }),
  Object.freeze({ id: "North America", label: "North America" }),
  Object.freeze({ id: "Asia-Pacific", label: "Asia-Pacific" }),
  Object.freeze({ id: "Middle East", label: "Middle East" }),
  Object.freeze({ id: "South America", label: "South America" }),
]);

export const SHIPPING_COUNTRIES = Object.freeze([
  // Europe (EVFTA 0% for EU members; UKVFTA/MFN 4% for GB)
  Object.freeze({
    code: "DE",
    name: "Germany",
    flag: "🇩🇪",
    continent: "Europe",
    hub: "Hamburg Seaport / Frankfurt FRA",
    tariffRate: 0.0,
    tradeAgreement: "EVFTA (0% Duty · C/O Form EUR.1)",
    complianceFeeUsd: 45,
    complianceLabel: "C/O Form EUR.1 + EU Phytosanitary",
    airBaseUsd: 88,
    airPerKgUsd: 6.8,
    airDays: "4–5 days",
    seaBaseUsd: 145,
    seaPerKgUsd: 1.35,
    seaDays: "26–30 days",
    mapX: 509,
    mapY: 142,
  }),
  Object.freeze({
    code: "FR",
    name: "France",
    flag: "🇫🇷",
    continent: "Europe",
    hub: "Le Havre Seaport / Paris CDG",
    tariffRate: 0.0,
    tradeAgreement: "EVFTA (0% Duty · C/O Form EUR.1)",
    complianceFeeUsd: 45,
    complianceLabel: "C/O Form EUR.1 + EU Phytosanitary",
    airBaseUsd: 90,
    airPerKgUsd: 6.9,
    airDays: "4–5 days",
    seaBaseUsd: 148,
    seaPerKgUsd: 1.38,
    seaDays: "26–30 days",
    mapX: 484,
    mapY: 156,
  }),
  Object.freeze({
    code: "NL",
    name: "Netherlands",
    flag: "🇳🇱",
    continent: "Europe",
    hub: "Rotterdam Seaport / Amsterdam AMS",
    tariffRate: 0.0,
    tradeAgreement: "EVFTA (0% Duty · C/O Form EUR.1)",
    complianceFeeUsd: 42,
    complianceLabel: "C/O Form EUR.1 + EU Customs Entry",
    airBaseUsd: 86,
    airPerKgUsd: 6.65,
    airDays: "4–5 days",
    seaBaseUsd: 138,
    seaPerKgUsd: 1.28,
    seaDays: "25–29 days",
    mapX: 495,
    mapY: 136,
  }),
  Object.freeze({
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    continent: "Europe",
    hub: "Felixstowe Seaport / London LHR",
    tariffRate: 0.04,
    tradeAgreement: "UKVFTA / MFN (4.0% Import Tariff)",
    complianceFeeUsd: 48,
    complianceLabel: "UK Origin Declaration + Phytosanitary",
    airBaseUsd: 92,
    airPerKgUsd: 7.1,
    airDays: "4–6 days",
    seaBaseUsd: 152,
    seaPerKgUsd: 1.42,
    seaDays: "27–31 days",
    mapX: 470,
    mapY: 132,
  }),

  // North America
  Object.freeze({
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    continent: "North America",
    hub: "Los Angeles / New York JFK",
    tariffRate: 0.065,
    tradeAgreement: "US MFN (6.5% Import Tariff)",
    complianceFeeUsd: 58,
    complianceLabel: "US FDA Prior Notice + Phytosanitary",
    airBaseUsd: 96,
    airPerKgUsd: 7.45,
    airDays: "4–6 days",
    seaBaseUsd: 165,
    seaPerKgUsd: 1.55,
    seaDays: "22–28 days",
    mapX: 205,
    mapY: 184,
  }),
  Object.freeze({
    code: "CA",
    name: "Canada",
    flag: "🇨🇦",
    continent: "North America",
    hub: "Vancouver Port / Toronto YYZ",
    tariffRate: 0.05,
    tradeAgreement: "CPTPP Transitional (5.0% Tariff)",
    complianceFeeUsd: 54,
    complianceLabel: "CPTPP Origin Cert + CFIA Clearance",
    airBaseUsd: 98,
    airPerKgUsd: 7.55,
    airDays: "4–6 days",
    seaBaseUsd: 162,
    seaPerKgUsd: 1.52,
    seaDays: "21–27 days",
    mapX: 215,
    mapY: 128,
  }),

  // Asia-Pacific
  Object.freeze({
    code: "JP",
    name: "Japan",
    flag: "🇯🇵",
    continent: "Asia-Pacific",
    hub: "Tokyo Port / Narita NRT",
    tariffRate: 0.0,
    tradeAgreement: "CPTPP / VJEPA (0% Duty)",
    complianceFeeUsd: 40,
    complianceLabel: "C/O Form VJ + Japan Quarantine",
    airBaseUsd: 62,
    airPerKgUsd: 4.5,
    airDays: "4–5 days",
    seaBaseUsd: 108,
    seaPerKgUsd: 0.92,
    seaDays: "18–21 days",
    mapX: 866,
    mapY: 188,
  }),
  Object.freeze({
    code: "KR",
    name: "South Korea",
    flag: "🇰🇷",
    continent: "Asia-Pacific",
    hub: "Busan Seaport / Incheon ICN",
    tariffRate: 0.02,
    tradeAgreement: "VKFTA (2.0% Preferential Tariff)",
    complianceFeeUsd: 38,
    complianceLabel: "C/O Form VK + KFDA Clearance",
    airBaseUsd: 58,
    airPerKgUsd: 4.2,
    airDays: "4–5 days",
    seaBaseUsd: 98,
    seaPerKgUsd: 0.85,
    seaDays: "18–20 days",
    mapX: 832,
    mapY: 184,
  }),
  Object.freeze({
    code: "SG",
    name: "Singapore",
    flag: "🇸🇬",
    continent: "Asia-Pacific",
    hub: "Port of Singapore / Changi SIN",
    tariffRate: 0.0,
    tradeAgreement: "ASEAN ATIGA (0% Duty)",
    complianceFeeUsd: 35,
    complianceLabel: "C/O Form D (ASEAN Single Window)",
    airBaseUsd: 46,
    airPerKgUsd: 3.1,
    airDays: "4 days",
    seaBaseUsd: 78,
    seaPerKgUsd: 0.65,
    seaDays: "18–19 days",
    mapX: 774,
    mapY: 300,
  }),
  Object.freeze({
    code: "AU",
    name: "Australia",
    flag: "🇦🇺",
    continent: "Asia-Pacific",
    hub: "Sydney Port / Melbourne SYD",
    tariffRate: 0.0,
    tradeAgreement: "CPTPP / AANZFTA (0% Duty)",
    complianceFeeUsd: 55,
    complianceLabel: "C/O Form AANZ + DAFF Biosecurity",
    airBaseUsd: 78,
    airPerKgUsd: 5.6,
    airDays: "4–5 days",
    seaBaseUsd: 128,
    seaPerKgUsd: 1.12,
    seaDays: "20–24 days",
    mapX: 856,
    mapY: 382,
  }),

  // Middle East
  Object.freeze({
    code: "AE",
    name: "UAE (Dubai)",
    flag: "🇦🇪",
    continent: "Middle East",
    hub: "Jebel Ali Port / Dubai DXB",
    tariffRate: 0.05,
    tradeAgreement: "GCC MFN (5.0% Import Tariff)",
    complianceFeeUsd: 48,
    complianceLabel: "Certificate of Origin + Dubai Customs",
    airBaseUsd: 76,
    airPerKgUsd: 5.4,
    airDays: "4–5 days",
    seaBaseUsd: 124,
    seaPerKgUsd: 1.08,
    seaDays: "19–24 days",
    mapX: 632,
    mapY: 226,
  }),

  // South America
  Object.freeze({
    code: "BR",
    name: "Brazil",
    flag: "🇧🇷",
    continent: "South America",
    hub: "Santos Seaport / São Paulo GRU",
    tariffRate: 0.12,
    tradeAgreement: "Mercosur MFN (12.0% Import Tariff)",
    complianceFeeUsd: 65,
    complianceLabel: "SISCOMEX + MAPA Phytosanitary",
    airBaseUsd: 118,
    airPerKgUsd: 8.9,
    airDays: "5–6 days",
    seaBaseUsd: 185,
    seaPerKgUsd: 1.78,
    seaDays: "28–32 days",
    mapX: 326,
    mapY: 356,
  }),
]);

const DEFAULT_QUANTITIES = Object.freeze({
  "BT-CELADON-01": 50,
  "VP-SILK-02": 80,
  "DL-ARABICA-03": 250,
  "TN-SHANTUYET-04": 30,
});

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function findProductBySku(raw) {
  if (!raw) return null;
  const val = String(raw).trim().toLowerCase();
  const exact = PRODUCTS.find((p) => p.id.toLowerCase() === val);
  if (exact) return exact;
  if (val.includes("celadon") || val.includes("bat") || val.includes("bát") || val.includes("ceramic") || val.includes("gốm")) {
    return PRODUCTS[0];
  }
  if (val.includes("silk") || val.includes("van") || val.includes("vạn") || val.includes("scarf") || val.includes("lụa")) {
    return PRODUCTS[1];
  }
  if (val.includes("arabica") || val.includes("coffee") || val.includes("cau") || val.includes("cầu") || val.includes("cà phê")) {
    return PRODUCTS[2];
  }
  if (val.includes("shan") || val.includes("tea") || val.includes("suoi") || val.includes("suối") || val.includes("trà")) {
    return PRODUCTS[3];
  }
  return null;
}

export function findCountryByCode(raw) {
  if (!raw) return null;
  const val = String(raw).trim().toLowerCase();
  const exact = SHIPPING_COUNTRIES.find((c) => c.code.toLowerCase() === val);
  if (exact) return exact;
  const byName = SHIPPING_COUNTRIES.find(
    (c) => c.name.toLowerCase() === val || c.name.toLowerCase().includes(val)
  );
  if (byName) return byName;
  if (val === "usa" || val === "united states of america" || val === "america" || val === "mỹ") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "US");
  }
  if (val === "uk" || val === "england" || val === "britain" || val === "anh") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "GB");
  }
  if (val === "dubai" || val === "uae" || val === "emirates") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "AE");
  }
  if (val === "germany" || val === "đức" || val === "duc") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "DE");
  }
  if (val === "france" || val === "pháp" || val === "phap") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "FR");
  }
  if (val === "japan" || val === "nhật" || val === "nhat") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "JP");
  }
  if (val === "korea" || val === "hàn quốc" || val === "han quoc") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "KR");
  }
  if (val === "netherlands" || val === "holland" || val === "hà lan") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "NL");
  }
  if (val === "australia" || val === "úc") {
    return SHIPPING_COUNTRIES.find((c) => c.code === "AU");
  }
  return null;
}

export function calculateLandedCost({
  sku,
  countryCode,
  quantity,
  shippingMode = "sea",
} = {}) {
  const product = findProductBySku(sku);
  if (!product) {
    return {
      ok: false,
      field: "sku",
      reason: `Unknown product SKU "${sku}". Valid SKUs: ${PRODUCTS.map((p) => p.id).join(", ")}.`,
      valid_skus: PRODUCTS.map((p) => p.id),
    };
  }

  const country = findCountryByCode(countryCode);
  if (!country) {
    return {
      ok: false,
      field: "countryCode",
      reason: `Unsupported destination "${countryCode}". Valid country codes: ${SHIPPING_COUNTRIES.map((c) => c.code).join(", ")}.`,
      valid_countries: SHIPPING_COUNTRIES.map((c) => ({ code: c.code, name: c.name, continent: c.continent })),
    };
  }

  const mode = String(shippingMode || "sea").trim().toLowerCase();
  if (mode !== "air" && mode !== "sea") {
    return {
      ok: false,
      field: "shippingMode",
      reason: `Invalid shippingMode "${shippingMode}". Use "air" (Air Express 4-6 days) or "sea" (Sea LCL 18-32 days).`,
      valid_modes: ["air", "sea"],
    };
  }

  const rawQty = quantity === undefined || quantity === null || quantity === ""
    ? DEFAULT_QUANTITIES[product.id] || 50
    : Number(quantity);
  if (!Number.isFinite(rawQty) || rawQty < 1 || rawQty > 100000) {
    return {
      ok: false,
      field: "quantity",
      reason: `Quantity "${quantity}" must be a positive number between 1 and 100,000.`,
    };
  }
  const qty = Math.round(rawQty);

  const fobSubtotalUsd = round2(product.fobPriceUsd * qty);
  const totalWeightKg = round2(product.unitWeightKg * qty);

  const isAir = mode === "air";
  const isSampleParcel = totalWeightKg < 20;
  const freightUsd = round2(
    isAir
      ? (isSampleParcel
          ? country.airBaseUsd * 0.28 + totalWeightKg * (country.airPerKgUsd * 1.45)
          : country.airBaseUsd + totalWeightKg * country.airPerKgUsd)
      : (isSampleParcel
          ? country.seaBaseUsd * 0.35 + totalWeightKg * (country.seaPerKgUsd * 1.6)
          : country.seaBaseUsd + totalWeightKg * country.seaPerKgUsd)
  );

  const cifValueUsd = round2(fobSubtotalUsd + freightUsd);
  const insuranceUsd = round2(cifValueUsd * 0.015);
  const customsTariffUsd = round2((cifValueUsd + insuranceUsd) * country.tariffRate);
  const complianceFeeUsd = isSampleParcel
    ? (isAir ? 8 : 15)
    : country.complianceFeeUsd;

  const totalLandedUsd = round2(
    fobSubtotalUsd + freightUsd + insuranceUsd + customsTariffUsd + complianceFeeUsd
  );
  const unitLandedUsd = round2(totalLandedUsd / qty);

  const middlemanFobUsd = round2(product.middlemanPriceUsd * qty);
  const middlemanInsuranceUsd = round2((middlemanFobUsd + freightUsd) * 0.015);
  const middlemanTariffUsd = round2((middlemanFobUsd + freightUsd + middlemanInsuranceUsd) * country.tariffRate);
  const middlemanTotalUsd = round2(
    middlemanFobUsd + freightUsd + middlemanInsuranceUsd + middlemanTariffUsd + complianceFeeUsd
  );
  const buyerSavingsUsd = round2(middlemanTotalUsd - totalLandedUsd);
  const buyerSavingsPct = middlemanTotalUsd > 0
    ? Math.round((buyerSavingsUsd / middlemanTotalUsd) * 100)
    : 0;

  const directToArtisanUsd = round2(product.artisanCostUsd * qty);
  const airCarriers = REGION_AIR_CARRIERS[country.continent] || REGION_AIR_CARRIERS.Europe;
  const seaCarriers = SEA_CARRIERS;

  return {
    ok: true,
    sku: product.id,
    productName: product.name,
    fobUnit: product.fobUnit,
    unitFobUsd: product.fobPriceUsd,
    unitWeightKg: product.unitWeightKg,
    quantity: qty,
    departurePort: product.departurePort,
    countryCode: country.code,
    countryName: country.name,
    countryFlag: country.flag,
    continent: country.continent,
    destinationHub: country.hub,
    shippingMode: mode,
    shippingModeLabel: isAir ? "Air Express" : "Sea LCL",
    carriers: isAir ? airCarriers : seaCarriers,
    airCarriers,
    seaCarriers,
    transitDays: isAir ? country.airDays : country.seaDays,
    tradeAgreement: country.tradeAgreement,
    tariffRatePct: round2(country.tariffRate * 100),
    complianceLabel: country.complianceLabel,
    packagingSpec: product.packagingSpec,
    totalWeightKg,
    fobSubtotalUsd,
    freightUsd,
    insuranceUsd,
    customsTariffUsd,
    complianceFeeUsd,
    totalLandedUsd,
    unitLandedUsd,
    middlemanTotalUsd,
    buyerSavingsUsd,
    buyerSavingsPct,
    directToArtisanUsd,
    note: "Indicative landed-cost estimate (read-only). Final proforma invoice, HS code classification, and C/O Form EUR.1 / Phytosanitary filing are confirmed by the VietCraft & OCOP export desk.",
  };
}
