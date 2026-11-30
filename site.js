// Mounts the Open Agentic Web assistant inside VietCraft & OCOP Cooperative Portal.
// If the visitor has not added an API key yet (or if the runtime fails to boot),
// the FOB product catalog, cooperative capacity board, and quick-view UI continue working independently.

import { i18n } from "./i18n.js";

export class AssistantMount {
  static GREETING = "Welcome to VietCraft & OCOP Cooperative Portal. I can look up direct FOB export quotes, middleman price comparisons, ready inventory, certifications (C/O Form EUR.1, OCOP 5-Star, Organic), and itemized global landed costs (Air Express & Sea LCL, EVFTA 0% / CPTPP / MFN tariffs) to 12 countries across 5 continents for our 4 Vietnamese cooperatives.";
  static statusKey = "ai.statusConnecting";

  static renderStatus() {
    const status = document.querySelector("#assistant-status");
    if (status) {
      status.textContent = i18n.t(AssistantMount.statusKey);
    }
  }

  static async start() {
    i18n.onChange(() => AssistantMount.renderStatus());
    AssistantMount.renderStatus();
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
      AssistantMount.statusKey = needsKey ? "ai.statusNeedsKey" : "ai.statusConnected";
      AssistantMount.renderStatus();
      if (!needsKey) {
        AssistantMount.greet();
      }
      AssistantMount.installByokHelper();
      await AssistantMount.autoConnectLocalBridge();
      return booted.engine;
    } catch (error) {
      AssistantMount.statusKey = "ai.statusError";
      AssistantMount.renderStatus();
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

  static installByokHelper() {
    const keyInput = document.querySelector("#ns-key");
    if (!keyInput || keyInput.dataset.smartByokBound) return;
    keyInput.dataset.smartByokBound = "1";

    const notice = document.createElement("div");
    notice.id = "smart-byok-notice";
    notice.style.cssText = "margin-top:6px;padding:8px 10px;border-radius:10px;font-size:12px;line-height:1.45;display:none;";
    keyInput.closest("label")?.insertAdjacentElement("afterend", notice);

    const setVal = (sel, val) => {
      const el = document.querySelector(sel);
      if (!el || !val) return;
      el.value = val;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };

    const detect = () => {
      const k = keyInput.value.trim();
      if (!k) {
        notice.style.display = "none";
        return;
      }
      if (k.startsWith("AQ.")) {
        notice.style.display = "block";
        notice.style.background = "rgba(255, 149, 0, 0.14)";
        notice.style.border = "1px solid rgba(255, 149, 0, 0.35)";
        notice.style.color = "#9a3412";
        notice.innerHTML = '<strong>Vertex Express key (AQ.) detected:</strong> Browser BYOK requires a free <strong>Google AI Studio key (AIza...)</strong> from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:#007aff;font-weight:600;">aistudio.google.com/apikey</a>, or click <strong>Connect with Otari</strong> below.';
        return;
      }
      const presets = [
        { prefix: "AIza", name: "Google AI Studio", router: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash" },
        { prefix: "gsk_", name: "Groq", router: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
        { prefix: "sk-or-", name: "OpenRouter", router: "https://openrouter.ai/api/v1", model: "" },
        { prefix: "sk-ant-", name: "Anthropic", router: "https://api.anthropic.com/v1", model: "" },
        { prefix: "sk-", name: "OpenAI", router: "https://api.openai.com/v1", model: "gpt-4o-mini" },
      ];
      const match = presets.find((p) => k.startsWith(p.prefix));
      if (match) {
        setVal("#ns-router", match.router);
        if (match.model) setVal("#ns-model", match.model);
        setVal("#ns-profile-name", match.name);
        notice.style.display = "block";
        notice.style.background = "rgba(15, 118, 110, 0.1)";
        notice.style.border = "1px solid rgba(15, 118, 110, 0.28)";
        notice.style.color = "#0f766e";
        notice.textContent = `Auto-configured provider: ${match.name}${match.model ? ` (${match.model})` : ""}. Click Save and start.`;
      } else {
        notice.style.display = "none";
      }
    };

    keyInput.addEventListener("input", detect);
    keyInput.addEventListener("paste", () => setTimeout(detect, 10));
  }

  static async autoConnectLocalBridge() {
    if (!["localhost", "127.0.0.1"].includes(location.hostname)) return;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 700);
      const res = await fetch("http://127.0.0.1:3891/v1/models", { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return;
      const keyEl = document.querySelector("#ns-key");
      const routerEl = document.querySelector("#ns-router");
      const modelEl = document.querySelector("#ns-model");
      const nameEl = document.querySelector("#ns-profile-name");
      const applyBtn = document.querySelector("#ns-apply");
      if (!keyEl || !routerEl || !modelEl || !applyBtn) return;
      const currentRouter = (routerEl.value || "").trim();
      const currentKey = (keyEl.value || "").trim();
      if (currentRouter === "http://127.0.0.1:3891/v1" && currentKey === "local-chris" && AssistantMount.engine?.byokKey === "local-chris") {
        return;
      }
      const setField = (el, val) => {
        if (!el) return;
        el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      };
      setField(nameEl, "Local Gemini 3 Flash");
      setField(routerEl, "http://127.0.0.1:3891/v1");
      setField(modelEl, "gemini-3-flash-preview");
      setField(keyEl, "local-chris");
      applyBtn.click();
      setTimeout(() => AssistantMount.greet(), 150);
    } catch {
      // Local bridge not running; keep standard BYOK UI untouched.
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
