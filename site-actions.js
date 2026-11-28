// Registers AKauto Saigon's page-local read actions with the Open Agentic Web browser runtime.
// agent-manifest.json loads this module through "actions.module". Only names in
// "actions.agentTools" become model tools, exposed as website_<name>.
import { getBayAvailability, getServiceCatalog } from "./catalog.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getServiceCatalogAction());
    actions.register(SiteActions.getBayAvailabilityAction());
  }

  static getServiceCatalogAction() {
    return {
      name: "get_service_catalog",
      description: "Read AKauto Saigon's official automotive care service catalog: 3M Crystalline Pro Window Film ($420 / 10,500,000 VND), 3M A/C Evaporator Endoscopy Combo ($39 / 990,000 VND), Full-Body 3M Gloss PPF Shield ($1,650 / 42,000,000 VND), Graphene Ceramic Coating ($320 / 8,000,000 VND), current promotions, warranties, and active agency campaign briefs. Read-only; changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: ["all", "window-film", "ac-care", "ppf", "ceramic"],
            description: "Optional service category filter. Omit or pass 'all' to return all 4 services.",
          },
        },
      },
      execute: SiteActions.getServiceCatalog,
    };
  }

  static getServiceCatalog(args = {}) {
    return getServiceCatalog(args.category);
  }

  static getBayAvailabilityAction() {
    return {
      name: "get_bay_availability",
      description: "Read today's open service-bay slots at AKauto Saigon's two Ho Chi Minh City centers: Tan Son Center (377 Tan Son) and Binh Thanh Center (34-36 Nguyen Huu Canh). Read-only; changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          branch: {
            type: "string",
            enum: ["all", "tan_son", "binh_thanh"],
            description: "Optional branch filter: 'all', 'tan_son', or 'binh_thanh'.",
          },
        },
      },
      execute: SiteActions.getBayAvailability,
    };
  }

  static getBayAvailability(args = {}) {
    return getBayAvailability(args.branch);
  }
}

export const registerActions = SiteActions.registerActions;
