// Cross-origin read actions shared with other Open Agentic Web sites via bridge/action-bridge.html.
// Imports directly from ../catalog.js and ../shipping.js (pure ES modules, zero DOM dependency)
// so peer agent sites such as VietOrigin Export OS 3D can query VietCraft & OCOP Cooperative
// Portal's direct FOB catalog, cooperative capacity, and global landed costs in a hidden iframe.
import { getArtisanCapacity, getCooperativeCatalog } from "../catalog.js";
import { calculateLandedCost } from "../shipping.js";

class BridgeActions {
  /**
   * Public read-only cooperative FOB catalog, artisan export capacity, and landed-cost quotes
   * are safe to share with any peer site. Zero buyer PII is ever exposed to the bridge.
   */
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getCooperativeCatalogAction());
    actions.register(BridgeActions.getArtisanCapacityAction());
    actions.register(BridgeActions.calculateLandedCostAction());
  }

  static getCooperativeCatalogAction() {
    return {
      name: "get_cooperative_catalog",
      description: "Read VietCraft & OCOP Cooperative Portal's 4 Vietnamese heritage and 5-Star OCOP export products: Bát Tràng Hand-Carved Celadon Tea Set ($68/set FOB vs $185 middleman, 2.4 kg/set, 420 sets ready), Vạn Phúc Natural Mulberry Heritage Silk Scarf ($42/pc FOB vs $118 middleman, 0.25 kg/pc, 650 pcs ready), Cầu Đất High-Altitude Honey Arabica Coffee ($14.50/kg FOB vs $36 middleman, 1.0 kg/bag, 3,200 kg ready), and Suối Giàng Ancient Shan Tuyết White Tea ($95/kg FOB vs $240 middleman, 0.5 kg/tin, 480 kg ready), including direct artisan/farmer income uplift and certifications. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: ["all", "ceramics", "silk", "coffee", "tea"],
            description: "Optional product category filter ('all', 'ceramics', 'silk', 'coffee', or 'tea').",
          },
        },
      },
      execute: BridgeActions.getCooperativeCatalog,
    };
  }

  static getCooperativeCatalog(args = {}) {
    return getCooperativeCatalog(args.category);
  }

  static getArtisanCapacityAction() {
    return {
      name: "get_artisan_capacity",
      description: "Read live export-ready lot counts, member artisan/farmer households, certifications (C/O Form EUR.1, OCOP 5-Star, OEKO-TEX, Rainforest Alliance, EU/USDA Organic), and FOB lead times across 4 Vietnamese cooperatives: Bát Tràng Kiln Collective (Hà Nội), Vạn Phúc Silk Guild (Hà Nội), Cầu Đất Coffee Farmers Co-op (Lâm Đồng), and Suối Giàng Highland Tea Co-op (Yên Bái). Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          region: {
            type: "string",
            enum: ["all", "hanoi", "lam_dong", "yen_bai"],
            description: "Optional Vietnam region filter ('all', 'hanoi', 'lam_dong', or 'yen_bai').",
          },
        },
      },
      execute: BridgeActions.getArtisanCapacity,
    };
  }

  static getArtisanCapacity(args = {}) {
    return getArtisanCapacity(args.region);
  }

  static calculateLandedCostAction() {
    return {
      name: "calculate_landed_cost",
      description: "Calculate itemized international export landed cost from Vietnam to 12 destinations across 5 continents (DE, FR, NL with EVFTA 0% tariff; GB 4%; US 6.5%; CA 5%; JP 0% CPTPP/VJEPA; KR 2% VKFTA; SG 0% ASEAN; AU 0% CPTPP; AE Dubai 5%; BR 12%) for Air Express (4-6 days) or Sea LCL (18-32 days). Returns real airlines & shipping lines (Vietnam Airlines Cargo, DHL Express, Qatar Airways Cargo, FedEx Priority, ANA Cargo, EVA Air Cargo, Singapore Airlines Cargo, Emirates SkyCargo, LATAM Cargo, Maersk, CMA CGM, ONE), White-Glove packaging spec, FOB subtotal, freight, 1.5% CIF insurance, customs tariff & trade agreement, compliance fee, total/unit landed cost, buyer savings vs middleman, and direct payout to Vietnamese artisans/farmers. Read-only; Zero PII.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          sku: {
            type: "string",
            enum: ["BT-CELADON-01", "VP-SILK-02", "DL-ARABICA-03", "TN-SHANTUYET-04"],
            description: "Vietnamese cooperative product SKU.",
          },
          countryCode: {
            type: "string",
            enum: ["DE", "FR", "NL", "GB", "US", "CA", "JP", "KR", "SG", "AU", "AE", "BR"],
            description: "Destination ISO country code across 5 continents.",
          },
          quantity: {
            type: "number",
            minimum: 1,
            maximum: 100000,
            description: "Order quantity in product units (optional; defaults to cooperative MOQ).",
          },
          shippingMode: {
            type: "string",
            enum: ["air", "sea"],
            description: "Freight mode: 'air' (Air Express 4-6 days) or 'sea' (Sea LCL 18-32 days). Defaults to 'sea'.",
          },
        },
        required: ["sku", "countryCode"],
      },
      execute: BridgeActions.calculateLandedCost,
    };
  }

  static calculateLandedCost(args = {}) {
    return calculateLandedCost({
      sku: args.sku,
      countryCode: args.countryCode,
      quantity: args.quantity,
      shippingMode: args.shippingMode,
    });
  }
}

export const registerActions = BridgeActions.registerActions;
