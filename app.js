// Interactive frontend controller for VietCraft & OCOP Cooperative Portal.
// Renders the 4 Vietnamese heritage & 5-Star OCOP products with Direct FOB vs Middleman
// price comparison, 4 cooperative export capacity cards, category filters, and quick-view sheet.
import {
  COOPERATIVES,
  EXPORT_PROGRAMS,
  PORTAL_INFO,
  PRODUCTS,
  getArtisanCapacity,
  getCooperativeCatalog,
} from "./catalog.js";

export class PortalApp {
  constructor() {
    this.activeCategory = "all";
    this.selectedProductId = null;
  }

  init() {
    this.bindFilters();
    this.bindModal();
    this.renderMetrics();
    this.renderProducts();
    this.renderCooperatives();
    this.renderPrograms();
  }

  bindFilters() {
    const buttons = document.querySelectorAll("[data-category]");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        this.activeCategory = button.dataset.category || "all";
        for (const item of buttons) {
          item.classList.toggle("active", item === button);
        }
        this.renderProducts();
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
    const capacity = getArtisanCapacity("all");
    const productsEl = document.querySelector("#hud-products");
    const lotsEl = document.querySelector("#hud-ready-lots");
    const costEl = document.querySelector("#hud-server-cost");
    const householdsEl = document.querySelector("#coop-households-pill");

    if (productsEl) {
      productsEl.textContent = `${PRODUCTS.length} heritage SKUs`;
    }
    if (lotsEl) {
      lotsEl.textContent = `${capacity.total_ready_export_lots} lots ready`;
    }
    if (costEl) {
      costEl.textContent = `$${PORTAL_INFO.serverCostUsd}/mo static`;
    }
    if (householdsEl) {
      householdsEl.textContent = `${capacity.total_member_households} artisan & farmer households`;
    }
  }

  renderProducts() {
    const grid = document.querySelector("#products-grid");
    if (!grid) return;

    const result = getCooperativeCatalog(this.activeCategory);
    const items = result.ok ? result.products : [];

    grid.innerHTML = items.map((product) => `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-card-top">
          <span class="product-code">${product.id}</span>
          <span class="product-badge ${product.accentTone}">${product.badge}</span>
        </div>
        <h3 class="product-name">${product.name}</h3>
        <div class="product-origin">${product.origin}</div>

        <div class="price-compare-box">
          <div class="fob-col">
            <span class="price-caption">Direct FOB Price</span>
            <span class="price-fob">${product.fobPriceLabel}</span>
          </div>
          <div class="mid-col">
            <span class="price-caption">Middleman</span>
            <span class="strike-price">${product.middlemanPriceLabel}</span>
            <span class="savings-pill">-${product.buyerSavingsPct}% buyer cost</span>
          </div>
        </div>

        <div class="product-meta-row">
          <span class="meta-chip">${product.inventoryLabel}</span>
          <span class="meta-chip">${product.keySpec}</span>
        </div>

        <div class="product-impact">
          <span class="impact-label">Impact</span>
          <span>${product.artisanIncomeUplift}</span>
        </div>

        <div class="product-actions">
          <button type="button" class="btn-quick-view" data-inspect="${product.id}">Quick View</button>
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

  renderCooperatives() {
    const container = document.querySelector("#cooperatives-grid");
    if (!container) return;

    container.innerHTML = COOPERATIVES.map((coop) => `
      <article class="coop-card">
        <div class="coop-header">
          <div>
            <h3 class="coop-title">${coop.name}</h3>
            <p class="coop-location">${coop.location} · ${coop.craftSpecialty}</p>
          </div>
          <span class="lot-pill">${coop.readyExportLots} lots ready</span>
        </div>
        <div class="coop-stock">${coop.readyStockSummary}</div>
        <div class="cert-list">
          ${coop.certifications.map((cert) => `<span class="cert-chip">${cert}</span>`).join("")}
        </div>
        <div class="coop-footer">
          <span>Lead time: ${coop.leadTime}</span>
          <span>${coop.memberHouseholds} households</span>
        </div>
      </article>
    `).join("");
  }

  renderPrograms() {
    const container = document.querySelector("#programs-list");
    if (!container) return;

    container.innerHTML = EXPORT_PROGRAMS.map((prog) => `
      <div class="program-row">
        <div class="program-main">
          <div class="program-top">
            <span class="program-id">${prog.id}</span>
            <span class="program-status">${prog.status === "export_ready" ? "Export Ready" : "Live Bridge"}</span>
          </div>
          <div class="program-title">${prog.title}</div>
          <div class="program-desc">${prog.summary}</div>
        </div>
        <div class="program-impact">${prog.impactNote}</div>
      </div>
    `).join("");
  }

  openQuickView(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!product || !backdrop) return;

    this.selectedProductId = productId;
    document.querySelector("#qv-code").textContent = product.id;

    const badgeEl = document.querySelector("#qv-badge");
    badgeEl.textContent = product.badge;
    badgeEl.className = `product-badge ${product.accentTone}`;

    document.querySelector("#qv-title").textContent = product.name;
    document.querySelector("#qv-origin").textContent = `${product.origin} · ${product.cooperativeName}`;
    document.querySelector("#qv-fob").textContent = product.fobPriceLabel;
    document.querySelector("#qv-middleman").textContent = product.middlemanPriceLabel;
    document.querySelector("#qv-savings").textContent = `-${product.buyerSavingsPct}% buyer cost`;
    document.querySelector("#qv-inventory").textContent = product.inventoryLabel;
    document.querySelector("#qv-leadtime").textContent = `${product.leadTime} · MOQ ${product.moq}`;
    document.querySelector("#qv-impact").textContent = product.artisanIncomeUplift;
    document.querySelector("#qv-certs").innerHTML = product.certifications
      .map((cert) => `<span class="cert-chip">${cert}</span>`)
      .join("");
    document.querySelector("#qv-highlights").innerHTML = product.highlights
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
    this.selectedProductId = null;
  }
}

export const App = {
  portal: new PortalApp(),
  getCooperativeCatalog,
  getArtisanCapacity,
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.portal.init());
  } else {
    App.portal.init();
  }
}
