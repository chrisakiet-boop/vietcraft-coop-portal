// Interactive frontend controller for AKauto Saigon Open Agentic SME Service Portal.
// Renders the 4 service packages, 2 HCMC workshop bay schedules, active agency campaign sync,
// category filters, and quick-inspect detail sheet from catalog.js.
import {
  ACTIVE_CAMPAIGNS,
  BAYS,
  PORTAL_INFO,
  SERVICES,
  getBayAvailability,
  getPromoSummary,
  getServiceCatalog,
} from "./catalog.js";

export class PortalApp {
  constructor() {
    this.activeCategory = "all";
    this.selectedServiceId = null;
  }

  init() {
    this.bindFilters();
    this.bindModal();
    this.renderMetrics();
    this.renderServices();
    this.renderBays();
    this.renderCampaigns();
  }

  bindFilters() {
    const buttons = document.querySelectorAll("[data-category]");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        this.activeCategory = button.dataset.category || "all";
        for (const item of buttons) {
          item.classList.toggle("active", item === button);
        }
        this.renderServices();
      });
    }
  }

  bindModal() {
    const closeBtn = document.querySelector("#quick-view-close");
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeQuickView());
    }
    if (backdrop) {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          this.closeQuickView();
        }
      });
    }
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.closeQuickView();
      }
    });
  }

  renderMetrics() {
    const bayData = getBayAvailability("all");
    const openEl = document.querySelector("#hud-open-slots");
    const packagesEl = document.querySelector("#hud-packages");
    const costEl = document.querySelector("#hud-server-cost");
    if (openEl) {
      openEl.textContent = `${bayData.total_open_slots} open today`;
    }
    if (packagesEl) {
      packagesEl.textContent = `${SERVICES.length} packages`;
    }
    if (costEl) {
      costEl.textContent = `$${PORTAL_INFO.serverCostUsd}/mo static`;
    }
  }

  renderServices() {
    const grid = document.querySelector("#services-grid");
    if (!grid) return;

    const result = getServiceCatalog(this.activeCategory);
    const items = result.ok ? result.services : [];

    grid.innerHTML = items.map((service) => `
      <article class="service-card" data-service-id="${service.id}">
        <div class="service-card-top">
          <span class="service-code">${service.id}</span>
          <span class="service-badge ${service.category === "window-film" ? "red" : "blue"}">${service.badge}</span>
        </div>
        <h3 class="service-name">${service.name}</h3>
        <div class="service-price-row">
          <span class="price-usd">$${service.priceUsd.toLocaleString("en-US")}</span>
          <span class="price-vnd">${service.priceVnd}</span>
        </div>
        <div class="service-meta-row">
          <span class="meta-chip">${service.duration}</span>
          <span class="meta-chip">${service.warranty}</span>
        </div>
        <div class="service-promo">
          <span class="promo-label">Promo</span>
          <span>${service.promo}</span>
        </div>
        <div class="service-actions">
          <button type="button" class="btn-quick-view" data-inspect="${service.id}">Quick View</button>
          <span class="bridge-tag">Bridge Ready</span>
        </div>
      </article>
    `).join("");

    const inspectButtons = grid.querySelectorAll("[data-inspect]");
    for (const btn of inspectButtons) {
      btn.addEventListener("click", () => {
        this.openQuickView(btn.dataset.inspect);
      });
    }
  }

  renderBays() {
    const container = document.querySelector("#bays-grid");
    if (!container) return;

    container.innerHTML = BAYS.map((bay) => `
      <article class="bay-card">
        <div class="bay-header">
          <div>
            <h3 class="bay-title">${bay.branchName}</h3>
            <p class="bay-address">${bay.address}</p>
          </div>
          <span class="slot-pill">${bay.openSlotsCount} / ${bay.totalBays} bays open</span>
        </div>
        <div class="slot-list">
          ${bay.openSlots.map((slot) => `<span class="time-chip">${slot}</span>`).join("")}
        </div>
        <div class="bay-footer">
          <span>Hours: ${bay.hours}</span>
          <span>Hotline: ${PORTAL_INFO.hotline}</span>
        </div>
      </article>
    `).join("");
  }

  renderCampaigns() {
    const container = document.querySelector("#campaigns-list");
    if (!container) return;

    container.innerHTML = ACTIVE_CAMPAIGNS.map((camp) => `
      <div class="campaign-row">
        <div class="campaign-main">
          <div class="campaign-top">
            <span class="campaign-id">${camp.id}</span>
            <span class="campaign-status">${camp.status === "agency_ready" ? "Agency Ready" : "Queued"}</span>
          </div>
          <div class="campaign-title">${camp.title}</div>
          <div class="campaign-desc">${camp.summary}</div>
        </div>
        <div class="campaign-assets">${camp.scriptAssets}</div>
      </div>
    `).join("");
  }

  openQuickView(serviceId) {
    const service = SERVICES.find((s) => s.id === serviceId);
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!service || !backdrop) return;

    this.selectedServiceId = serviceId;
    document.querySelector("#qv-code").textContent = service.id;
    document.querySelector("#qv-badge").textContent = service.badge;
    document.querySelector("#qv-title").textContent = service.name;
    document.querySelector("#qv-price").textContent = `$${service.priceUsd.toLocaleString("en-US")} · ${service.priceVnd}`;
    document.querySelector("#qv-duration").textContent = service.duration;
    document.querySelector("#qv-warranty").textContent = service.warranty;
    document.querySelector("#qv-promo").textContent = service.promo;
    document.querySelector("#qv-highlights").innerHTML = service.highlights
      .map((item) => `<li>${item}</li>`)
      .join("");

    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  closeQuickView() {
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    this.selectedServiceId = null;
  }
}

export const App = {
  portal: new PortalApp(),
  getServiceCatalog,
  getBayAvailability,
  getPromoSummary,
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.portal.init());
  } else {
    App.portal.init();
  }
}
