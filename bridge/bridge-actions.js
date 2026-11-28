// Cross-origin read actions shared with other Open Agentic Web sites via bridge/action-bridge.html.
// Imports directly from ../catalog.js (pure ES module, zero DOM dependency) so peer agent sites
// such as Media Agency OS 3D can query AKauto Saigon's catalog and bay availability in a hidden iframe.
import { getBayAvailability, getServiceCatalog } from "../catalog.js";

class BridgeActions {
  /**
   * Public read-only SME catalog and service-bay availability are safe to share with any peer site.
   */
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getServiceCatalogAction());
    actions.register(BridgeActions.getBayAvailabilityAction());
  }

  static getServiceCatalogAction() {
    return {
      name: "get_service_catalog",
      description: "Read AKauto Saigon's official automotive care catalog (3M Crystalline Pro Window Film, 3M A/C Evaporator Endoscopy 990k Combo, Full-Body 3M Gloss PPF Shield, Graphene Ceramic Coating), current promotions, warranties, and active agency campaign briefs. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: ["all", "window-film", "ac-care", "ppf", "ceramic"],
            description: "Optional service category filter ('all', 'window-film', 'ac-care', 'ppf', or 'ceramic').",
          },
        },
      },
      execute: BridgeActions.getServiceCatalog,
    };
  }

  static getServiceCatalog(args = {}) {
    return getServiceCatalog(args.category);
  }

  static getBayAvailabilityAction() {
    return {
      name: "get_bay_availability",
      description: "Read today's open service-bay slots at AKauto Saigon's two Ho Chi Minh City workshops: Tan Son Center (377 Tan Son) and Binh Thanh Center (34-36 Nguyen Huu Canh). Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          branch: {
            type: "string",
            enum: ["all", "tan_son", "binh_thanh"],
            description: "Optional branch filter ('all', 'tan_son', or 'binh_thanh').",
          },
        },
      },
      execute: BridgeActions.getBayAvailability,
    };
  }

  static getBayAvailability(args = {}) {
    return getBayAvailability(args.branch);
  }
}

export const registerActions = BridgeActions.registerActions;
