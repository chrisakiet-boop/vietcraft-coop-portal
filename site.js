// Mounts the Open Agentic Web assistant inside VietCraft & OCOP Cooperative Portal.
// If the visitor has not added an API key yet (or if the runtime fails to boot),
// the FOB product catalog, cooperative capacity board, and quick-view UI continue working independently.

export class AssistantMount {
  static GREETING = "Welcome to VietCraft & OCOP Cooperative Portal. I can look up direct FOB export quotes, middleman price comparisons, ready inventory, certifications (C/O Form EUR.1, OCOP 5-Star, Organic), and shipping lead times across our 4 Vietnamese cooperatives: Bát Tràng Kiln Collective (Hà Nội), Vạn Phúc Silk Guild (Hà Nội), Cầu Đất Coffee Farmers Co-op (Đà Lạt, Lâm Đồng), and Suối Giàng Highland Tea Co-op (Yên Bái).";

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
          ? "BYOK ready — add an AI provider key in AI model settings below to chat. The FOB catalog & cooperative capacity board work without a key."
          : "VietCraft Concierge connected (read-only Open Agentic Web MVP 0.3).";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent = "Assistant could not load. You can still browse all 4 Vietnamese heritage & OCOP products and cooperative capacities directly.";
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
