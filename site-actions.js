// Registers VietCraft & OCOP Cooperative Portal's page-local read actions with the
// Open Agentic Web browser runtime.
// agent-manifest.json loads this module through "actions.module". Only names in
// "actions.agentTools" become model tools, exposed as website_<name>.
import { getArtisanCapacity, getCooperativeCatalog } from "./catalog.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getCooperativeCatalogAction());
    actions.register(SiteActions.getArtisanCapacityAction());
  }

  static getCooperativeCatalogAction() {
    return {
      name: "get_cooperative_catalog",
      description: "Read VietCraft & OCOP Cooperative Portal's 4 Vietnamese heritage and 5-Star OCOP export products: Bát Tràng Hand-Carved Celadon Tea Set ($68/set FOB vs $185 middleman, 420 sets ready), Vạn Phúc Natural Mulberry Heritage Silk Scarf ($42/pc FOB vs $118 middleman, 650 pcs ready), Cầu Đất High-Altitude Honey Arabica Coffee ($14.50/kg FOB vs $36 middleman, 3,200 kg ready), and Suối Giàng Ancient Shan Tuyết White Tea ($95/kg FOB vs $240 middleman, 480 kg ready), including direct artisan/farmer income uplift and certifications. Read-only; changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: ["all", "ceramics", "silk", "coffee", "tea"],
            description: "Optional product category filter. Omit or pass 'all' to return all 4 Vietnamese cooperative products.",
          },
        },
      },
      execute: SiteActions.getCooperativeCatalog,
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
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          region: {
            type: "string",
            enum: ["all", "hanoi", "lam_dong", "yen_bai"],
            description: "Optional Vietnam region filter: 'all', 'hanoi', 'lam_dong', or 'yen_bai'.",
          },
        },
      },
      execute: SiteActions.getArtisanCapacity,
    };
  }

  static getArtisanCapacity(args = {}) {
    return getArtisanCapacity(args.region);
  }
}

export const registerActions = SiteActions.registerActions;
