// Mounts the Open Agentic Web assistant inside AKauto Saigon SME Service Portal.
// If the visitor has not added an API key yet (or if the runtime fails to boot),
// the service catalog, bay availability board, and quick-view UI continue working independently.

export class AssistantMount {
  static GREETING = "Welcome to AKauto Saigon's Open Agentic SME Service Portal. I can look up our 4 official automotive care packages (3M Crystalline Pro Window Film, 990k A/C Evaporator Endoscopy Combo, Full-Body 3M Gloss PPF Shield, Graphene Ceramic Coating), current promotions, active Media Agency OS campaigns, and today's open service bays at Tan Son Center and Binh Thanh Center.";

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;

      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "BYOK ready — add an AI provider key in AI model settings below to chat. The catalog & bay board work without a key."
          : "AKauto Concierge connected (read-only Open Agentic Web MVP 0.3).";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent = "Assistant could not load. You can still browse all packages and open service bays directly.";
      }
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async consent(info) {
    const decision = await AssistantMount.defaultConsent(info);
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
