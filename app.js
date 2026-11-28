// Interactive frontend controller for VietCraft & OCOP Cooperative Portal.
// Renders the 4 Vietnamese heritage & 5-Star OCOP products with photography, Direct FOB vs
// Middleman comparison, Interactive Flat World Map + Global Landed-Cost Calculator across
// 5 continents & 12 countries, 4 cooperative capacity cards, Quick View, and AES-256-GCM Buyer Vault.
import {
  COOPERATIVES,
  EXPORT_PROGRAMS,
  PORTAL_INFO,
  PRODUCTS,
  getArtisanCapacity,
  getCooperativeCatalog,
} from "./catalog.js";
import {
  CONTINENTS,
  SAMPLE_SHIPMENTS,
  SHIPPING_COUNTRIES,
  calculateLandedCost,
} from "./shipping.js";
import { BuyerVault } from "./vault.js";
import { ExportWorldMap } from "./world-map.js";
import { LANGUAGES, i18n } from "./i18n.js";

function formatUsd(amount) {
  return `$${Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export class PortalApp {
  constructor() {
    this.activeCategory = "all";
    this.activeContinent = "all";
    this.selectedProductId = null;

    // World Map & Landed-Cost Estimator state
    this.calcSku = "BT-CELADON-01";
    this.calcCountry = "DE";
    this.calcQty = 50;
    this.calcMode = "sea";
    this.worldMap = null;

    // Encrypted Buyer Profile Vault (local Web Crypto AES-256-GCM)
    this.vault = new BuyerVault();

    // Live Shipment Tracker & Session Appointment Scheduler state
    this.activeTrackingCode = "VO-2026-DE88";
    this.appointments = [];
  }

  init() {
    this.initLanguageSwitcher();
    this.bindFilters();
    this.bindModal();
    this.initCalculator();
    this.initVaultUi();
    this.initTrackerUi();
    this.initSchedulerUi();
    this.renderMetrics();
    this.renderProducts();
    this.renderCooperatives();
    this.renderPrograms();
    this.initWorldMap();
    this.renderLandedCost();
    this.renderTracker();
    this.renderAppointments();
    i18n.applyToDocument();
  }

  initLanguageSwitcher() {
    const toggleBtn = document.querySelector("#lang-toggle-btn");
    const dropdown = document.querySelector("#lang-dropdown");
    const codeLabel = document.querySelector("#lang-current-code");
    if (!toggleBtn || !dropdown || !codeLabel) return;

    const renderOptions = () => {
      const current = i18n.getLang();
      const meta = i18n.getLangMeta(current);
      codeLabel.textContent = meta.short;
      dropdown.innerHTML = LANGUAGES.map((lang) => `
        <button type="button" class="lang-option ${lang.code === current ? "active" : ""}" role="option" aria-selected="${lang.code === current}" data-lang="${lang.code}">
          <span>${lang.native}</span>
          <span class="lang-option-code">${lang.short}</span>
        </button>
      `).join("");

      for (const opt of dropdown.querySelectorAll("[data-lang]")) {
        opt.addEventListener("click", () => {
          const next = opt.dataset.lang;
          dropdown.hidden = true;
          toggleBtn.setAttribute("aria-expanded", "false");
          i18n.setLang(next);
        });
      }
    };

    toggleBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = dropdown.hidden;
      dropdown.hidden = !willOpen;
      toggleBtn.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", (event) => {
      if (!dropdown.hidden && !event.target.closest("#lang-switcher")) {
        dropdown.hidden = true;
        toggleBtn.setAttribute("aria-expanded", "false");
      }
    });

    i18n.onChange(() => {
      renderOptions();
      this.syncMapLabels();
      this.renderMetrics();
      this.renderCalculatorOptions();
      this.renderVaultCountryOptions();
      this.updateTopBarAuthButton();
      this.syncVaultStateToUi();
      this.renderProducts();
      this.renderCooperatives();
      this.renderPrograms();
      this.renderLandedCost();
      this.renderTracker();
      this.renderAppointments();
      if (this.selectedProductId) {
        this.openQuickView(this.selectedProductId);
      }
    });

    renderOptions();
  }

  syncMapLabels() {
    if (!this.worldMap) return;
    this.worldMap.updateLabels({
      insetHeader: i18n.t("map.insetHeader"),
      eastSea: i18n.t("map.eastSea"),
      hoangSaInset: i18n.t("map.hoangSaInset"),
      truongSaInset: i18n.t("map.truongSaInset"),
    });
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
    const qvCalcBtn = document.querySelector("#qv-calc-btn");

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
    if (qvCalcBtn) {
      qvCalcBtn.addEventListener("click", () => {
        const sku = this.selectedProductId || this.calcSku;
        this.closeQuickView();
        this.focusCalculatorForSku(sku);
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.closeQuickView();
        this.closeVaultModal();
      }
    });
  }

  focusCalculatorForSku(sku) {
    this.calcSku = sku;
    const skuSelect = document.querySelector("#calc-sku");
    if (skuSelect) skuSelect.value = sku;
    this.renderLandedCost();
    this.renderWorldMap();
    const mapSection = document.querySelector("#world-export-section");
    if (mapSection) {
      mapSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  renderCalculatorOptions() {
    const continentBar = document.querySelector("#continent-filter-bar");
    if (continentBar) {
      continentBar.innerHTML = CONTINENTS.map((c) => `
        <button type="button" class="filter-btn ${c.id === this.activeContinent ? "active" : ""}" data-continent="${c.id}">
          ${i18n.t(`cont.${c.id}`)}
        </button>
      `).join("");

      const continentBtns = continentBar.querySelectorAll("[data-continent]");
      for (const btn of continentBtns) {
        btn.addEventListener("click", () => {
          this.activeContinent = btn.dataset.continent || "all";
          for (const b of continentBtns) {
            b.classList.toggle("active", b === btn);
          }
          if (this.activeContinent !== "all") {
            const firstInContinent = SHIPPING_COUNTRIES.find((c) => c.continent === this.activeContinent);
            if (firstInContinent && SHIPPING_COUNTRIES.find((c) => c.code === this.calcCountry)?.continent !== this.activeContinent) {
              this.setDestinationCountry(firstInContinent.code);
              return;
            }
          }
          this.renderWorldMap();
        });
      }
    }

    const skuSelect = document.querySelector("#calc-sku");
    if (skuSelect) {
      skuSelect.innerHTML = PRODUCTS.map((p) => {
        const unit = i18n.t(`prod.${p.id}.unit`);
        const name = i18n.t(`prod.${p.id}.name`);
        return `<option value="${p.id}">${name} ($${p.fobPriceUsd}/${unit} FOB · ${p.unitWeightKg} kg/${unit})</option>`;
      }).join("");
      skuSelect.value = this.calcSku;
    }

    const countrySelect = document.querySelector("#calc-country");
    if (countrySelect) {
      const dutyWord = i18n.t("calc.duty");
      const grouped = CONTINENTS.filter((c) => c.id !== "all").map((cont) => {
        const items = SHIPPING_COUNTRIES.filter((c) => c.continent === cont.id);
        return `
          <optgroup label="${i18n.t(`cont.${cont.id}`)}">
            ${items.map((c) => `<option value="${c.code}">${c.flag} ${i18n.t(`country.${c.code}`)} (${c.code}) · ${Math.round(c.tariffRate * 1000) / 10}% ${dutyWord}</option>`).join("")}
          </optgroup>
        `;
      }).join("");
      countrySelect.innerHTML = grouped;
      countrySelect.value = this.calcCountry;
    }
  }

  initCalculator() {
    this.renderCalculatorOptions();

    const skuSelect = document.querySelector("#calc-sku");
    if (skuSelect) {
      skuSelect.addEventListener("change", () => {
        this.calcSku = skuSelect.value;
        this.renderLandedCost();
        this.renderWorldMap();
      });
    }

    const countrySelect = document.querySelector("#calc-country");
    if (countrySelect) {
      countrySelect.addEventListener("change", () => {
        this.setDestinationCountry(countrySelect.value);
      });
    }

    const qtyInput = document.querySelector("#calc-qty");
    if (qtyInput) {
      qtyInput.value = String(this.calcQty);
      qtyInput.addEventListener("input", () => {
        const parsed = parseInt(qtyInput.value, 10);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100000) {
          this.calcQty = parsed;
          this.renderLandedCost();
        }
      });
    }

    const modeBtns = document.querySelectorAll("[data-mode]");
    for (const btn of modeBtns) {
      btn.addEventListener("click", () => {
        this.calcMode = btn.dataset.mode === "air" ? "air" : "sea";
        for (const b of modeBtns) {
          b.classList.toggle("active", b === btn);
        }
        this.renderWorldMap();
        this.renderLandedCost();
      });
    }
  }

  setDestinationCountry(countryCode) {
    const found = SHIPPING_COUNTRIES.find((c) => c.code === countryCode);
    if (!found) return;
    this.calcCountry = found.code;
    const countrySelect = document.querySelector("#calc-country");
    if (countrySelect) countrySelect.value = found.code;
    this.renderWorldMap();
    this.renderLandedCost();
  }

  initWorldMap() {
    this.worldMap = new ExportWorldMap("#export-world-map", {
      countries: SHIPPING_COUNTRIES,
      onSelectCountry: (code) => this.setDestinationCountry(code),
      labels: {
        insetHeader: i18n.t("map.insetHeader"),
        eastSea: i18n.t("map.eastSea"),
        hoangSaInset: i18n.t("map.hoangSaInset"),
        truongSaInset: i18n.t("map.truongSaInset"),
      },
    });
    this.worldMap.init({
      selectedCountry: this.calcCountry,
      shippingMode: this.calcMode,
      activeContinent: this.activeContinent,
    });
  }

  renderWorldMap() {
    if (!this.worldMap) return;
    this.worldMap.update({
      selectedCountry: this.calcCountry,
      shippingMode: this.calcMode,
      activeContinent: this.activeContinent,
    });
  }

  renderLandedCost() {
    const panel = document.querySelector("#landed-cost-panel");
    const badge = document.querySelector("#active-corridor-badge");
    if (!panel) return;

    const res = calculateLandedCost({
      sku: this.calcSku,
      countryCode: this.calcCountry,
      quantity: this.calcQty,
      shippingMode: this.calcMode,
    });

    if (!res.ok) {
      panel.innerHTML = `<div class="calc-error">${res.reason}</div>`;
      return;
    }

    const countryName = i18n.t(`country.${res.countryCode}`);
    const continentName = i18n.t(`cont.${res.continent}`);
    const modeLabel = res.shippingMode === "air" ? i18n.t("ledger.modeAir") : i18n.t("ledger.modeSea");
    const transitLocalized = String(res.transitDays).replace(/\bdays?\b/i, i18n.t("ledger.days"));
    const unitLabel = i18n.t(`prod.${res.sku}.unit`);

    if (badge) {
      badge.textContent = `${i18n.t("map.vietnam")} → ${res.countryFlag} ${countryName} · ${res.tariffRatePct === 0 ? i18n.t("ledger.zeroDutyBadge") : `${res.tariffRatePct}% ${i18n.t("ledger.tariffWord")}`}`;
    }

    panel.innerHTML = `
      <div class="ledger-header">
        <div class="ledger-route">
          <span class="ledger-route-title">${res.countryFlag} ${countryName} (${continentName}) · ${modeLabel} (${transitLocalized})</span>
          <span class="ledger-route-sub">${res.departurePort} → ${res.destinationHub} · ${i18n.t("ledger.totalWeight")} <strong>${res.totalWeightKg.toLocaleString("en-US")} kg</strong></span>
          <span class="ledger-carriers">${res.shippingMode === "air" ? i18n.t("ledger.airCarriers") : i18n.t("ledger.oceanCarriers")} <strong>${res.carriers}</strong></span>
        </div>
        <span class="agreement-pill ${res.tariffRatePct === 0 ? "zero-duty" : ""}">${res.tradeAgreement}</span>
      </div>

      <div class="ledger-grid">
        <div class="ledger-breakdown">
          <div class="ledger-row">
            <span>${i18n.t("ledger.fob")} (${res.quantity.toLocaleString("en-US")} × ${formatUsd(res.unitFobUsd)}/${unitLabel})</span>
            <strong>${formatUsd(res.fobSubtotalUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>${modeLabel} · ${i18n.t("ledger.freight")} (${res.totalWeightKg} kg)</span>
            <strong>${formatUsd(res.freightUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>${i18n.t("ledger.insurance")}</span>
            <strong>${formatUsd(res.insuranceUsd)}</strong>
          </div>
          <div class="ledger-row ${res.tariffRatePct === 0 ? "highlight-zero" : ""}">
            <span>${i18n.t("ledger.tariff")} (${res.tariffRatePct}% · ${res.tradeAgreement})</span>
            <strong>${res.tariffRatePct === 0 ? `$0.00 (${i18n.t("ledger.zeroFta")})` : formatUsd(res.customsTariffUsd)}</strong>
          </div>
          <div class="ledger-row">
            <span>${i18n.t("ledger.compliance")} (${res.complianceLabel})</span>
            <strong>${formatUsd(res.complianceFeeUsd)}</strong>
          </div>
          <div class="ledger-total-row">
            <div>
              <span class="total-label">${i18n.t("ledger.total")} (${res.countryCode})</span>
              <span class="unit-sub">${i18n.t("ledger.unitLanded")}: <strong>${formatUsd(res.unitLandedUsd)} / ${unitLabel}</strong></span>
            </div>
            <strong class="total-figure">${formatUsd(res.totalLandedUsd)}</strong>
          </div>
        </div>

        <div class="ledger-impact-col">
          <div class="impact-stat-card savings">
            <span class="stat-k">${i18n.t("ledger.vsMiddleman")}</span>
            <div class="stat-compare-line">
              <span class="strike-price">${formatUsd(res.middlemanTotalUsd)}</span>
              <span class="savings-pill">-${res.buyerSavingsPct}%</span>
            </div>
            <div class="stat-v celadon">${i18n.t("ledger.save")} ${formatUsd(res.buyerSavingsUsd)}</div>
            <span class="stat-note">${i18n.t("ledger.savingsNote")}</span>
          </div>

          <div class="impact-stat-card artisan">
            <span class="stat-k">${i18n.t("ledger.directArtisan")}</span>
            <div class="stat-v gold">${formatUsd(res.directToArtisanUsd)}</div>
            <span class="stat-note">${i18n.t("ledger.artisanNote")}</span>
          </div>
        </div>
      </div>
    `;
  }

  /* =========================================================
     ENCRYPTED BUYER PROFILE VAULT (WEB CRYPTO AES-256-GCM)
     ========================================================= */
  renderVaultCountryOptions() {
    const vaultCountry = document.querySelector("#vault-country");
    if (!vaultCountry) return;
    const prev = vaultCountry.value || this.calcCountry;
    vaultCountry.innerHTML = SHIPPING_COUNTRIES.map((c) => (
      `<option value="${c.code}">${c.flag} ${i18n.t(`country.${c.code}`)} (${i18n.t(`cont.${c.continent}`)})</option>`
    )).join("");
    vaultCountry.value = prev;
  }

  initVaultUi() {
    const authBtn = document.querySelector("#buyer-auth-btn");
    const backdrop = document.querySelector("#vault-modal-backdrop");
    const closeBtn = document.querySelector("#vault-modal-close");
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const switchCreateBtn = document.querySelector("#vault-switch-create");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");

    this.renderVaultCountryOptions();

    if (authBtn) {
      authBtn.addEventListener("click", () => this.openVaultModal());
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeVaultModal());
    }
    if (backdrop) {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) this.closeVaultModal();
      });
    }

    if (switchCreateBtn) {
      switchCreateBtn.addEventListener("click", () => {
        this.showVaultCreateMode(true);
      });
    }

    if (unlockForm) {
      unlockForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.querySelector("#vault-unlock-email")?.value || "";
        const pass = document.querySelector("#vault-unlock-pass")?.value || "";
        try {
          const result = await this.vault.unlock({ email, passphrase: pass });
          this.setVaultFeedback(i18n.t("vault.fbUnlocked"), "success");
          this.syncVaultStateToUi();
          if (result.profile && result.profile.countryCode) {
            this.setDestinationCountry(result.profile.countryCode);
          }
        } catch (err) {
          this.setVaultFeedback(err.message || i18n.t("vault.fbUnlockErr"), "error");
        }
      });
    }

    if (profileForm) {
      profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.querySelector("#vault-email")?.value || "";
        const pass = document.querySelector("#vault-pass")?.value || "";
        const fullName = document.querySelector("#vault-fullname")?.value || "";
        const phone = document.querySelector("#vault-phone")?.value || "";
        const countryCode = document.querySelector("#vault-country")?.value || "DE";
        const address = document.querySelector("#vault-address")?.value || "";

        try {
          await this.vault.saveEncryptedProfile({
            email,
            passphrase: pass,
            fullName,
            phone,
            countryCode,
            address,
          });
          this.setVaultFeedback(i18n.t("vault.fbSaved"), "success");
          this.syncVaultStateToUi();
          this.setDestinationCountry(countryCode);
        } catch (err) {
          this.setVaultFeedback(err.message || i18n.t("vault.fbSaveErr"), "error");
        }
      });
    }

    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        this.vault.lock();
        this.setVaultFeedback(i18n.t("vault.fbLocked"), "info");
        this.syncVaultStateToUi();
      });
    }

    if (wipeBtn) {
      wipeBtn.addEventListener("click", () => {
        this.vault.wipe();
        this.setVaultFeedback(i18n.t("vault.fbWiped"), "info");
        this.syncVaultStateToUi();
      });
    }

    this.updateTopBarAuthButton();
  }

  setVaultFeedback(message, type = "info") {
    const el = document.querySelector("#vault-feedback");
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.className = "vault-feedback";
      return;
    }
    el.textContent = message;
    el.className = `vault-feedback visible ${type}`;
  }

  openVaultModal() {
    const backdrop = document.querySelector("#vault-modal-backdrop");
    if (!backdrop) return;
    this.setVaultFeedback("");
    this.syncVaultStateToUi();
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  closeVaultModal() {
    const backdrop = document.querySelector("#vault-modal-backdrop");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  showVaultCreateMode(resetFields = false) {
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const unlockedBanner = document.querySelector("#vault-unlocked-banner");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");

    if (unlockForm) unlockForm.hidden = true;
    if (profileForm) profileForm.hidden = false;
    if (unlockedBanner) unlockedBanner.hidden = true;
    if (lockBtn) lockBtn.hidden = true;
    if (wipeBtn) wipeBtn.hidden = !this.vault.hasStoredVault();

    if (resetFields) {
      const fields = ["#vault-email", "#vault-pass", "#vault-fullname", "#vault-phone", "#vault-address"];
      for (const sel of fields) {
        const el = document.querySelector(sel);
        if (el) el.value = "";
      }
      const countryEl = document.querySelector("#vault-country");
      if (countryEl) countryEl.value = this.calcCountry;
    }
  }

  syncVaultStateToUi() {
    this.updateTopBarAuthButton();
    const unlockForm = document.querySelector("#vault-unlock-form");
    const profileForm = document.querySelector("#vault-profile-form");
    const unlockedBanner = document.querySelector("#vault-unlocked-banner");
    const lockBtn = document.querySelector("#vault-lock-btn");
    const wipeBtn = document.querySelector("#vault-wipe-btn");
    const saveBtn = document.querySelector("#vault-save-btn");

    if (this.vault.isUnlocked()) {
      if (unlockForm) unlockForm.hidden = true;
      if (profileForm) profileForm.hidden = false;
      if (unlockedBanner) unlockedBanner.hidden = false;
      if (lockBtn) lockBtn.hidden = false;
      if (wipeBtn) wipeBtn.hidden = false;
      if (saveBtn) saveBtn.textContent = i18n.t("vault.updateBtn");

      const cipherEl = document.querySelector("#vault-live-cipher");
      if (cipherEl) cipherEl.textContent = `Ciphertext: ${this.vault.getCiphertextPreview()}`;

      document.querySelector("#vault-email").value = this.vault.sessionEmail || "";
      document.querySelector("#vault-pass").value = this.vault.sessionPassphrase || "";
      document.querySelector("#vault-fullname").value = this.vault.profile.fullName || "";
      document.querySelector("#vault-phone").value = this.vault.profile.phone || "";
      document.querySelector("#vault-country").value = this.vault.profile.countryCode || "DE";
      document.querySelector("#vault-address").value = this.vault.profile.address || "";
      return;
    }

    const stored = this.vault.getStoredEnvelope();
    if (stored) {
      if (unlockForm) unlockForm.hidden = false;
      if (profileForm) profileForm.hidden = true;
      const existingEmailEl = document.querySelector("#vault-existing-email");
      const previewEl = document.querySelector("#vault-cipher-preview");
      const unlockEmailInput = document.querySelector("#vault-unlock-email");
      const unlockPassInput = document.querySelector("#vault-unlock-pass");
      if (existingEmailEl) existingEmailEl.textContent = stored.email;
      if (previewEl) previewEl.textContent = this.vault.getCiphertextPreview();
      if (unlockEmailInput) unlockEmailInput.value = stored.email;
      if (unlockPassInput) unlockPassInput.value = "";
    } else {
      this.showVaultCreateMode(true);
      if (saveBtn) saveBtn.textContent = i18n.t("vault.saveBtn");
    }
  }

  updateTopBarAuthButton() {
    const authBtn = document.querySelector("#buyer-auth-btn");
    const labelEl = document.querySelector("#buyer-auth-label");
    if (!authBtn || !labelEl) return;

    if (this.vault.isUnlocked()) {
      authBtn.classList.add("signed-in");
      labelEl.innerHTML = `<span class="auth-email">${this.vault.sessionEmail}</span><span class="auth-aes-badge">${i18n.t("auth.aesBadge")}</span>`;
    } else if (this.vault.hasStoredVault()) {
      const env = this.vault.getStoredEnvelope();
      authBtn.classList.remove("signed-in");
      labelEl.textContent = `${i18n.t("auth.unlockVault")} (${env.email})`;
    } else {
      authBtn.classList.remove("signed-in");
      labelEl.textContent = i18n.t("auth.signIn");
    }
  }

  renderMetrics() {
    const capacity = getArtisanCapacity("all");
    const productsEl = document.querySelector("#hud-products");
    const lotsEl = document.querySelector("#hud-ready-lots");
    const costEl = document.querySelector("#hud-server-cost");
    const householdsEl = document.querySelector("#coop-households-pill");

    if (productsEl) {
      productsEl.textContent = `${PRODUCTS.length} ${i18n.t("hud.skusUnit")}`;
    }
    if (lotsEl) {
      lotsEl.textContent = `${capacity.total_ready_export_lots} ${i18n.t("hud.lotsReady")}`;
    }
    if (costEl) {
      costEl.textContent = `$${PORTAL_INFO.serverCostUsd}${i18n.t("hud.perMoStatic")}`;
    }
    if (householdsEl) {
      householdsEl.textContent = `${capacity.total_member_households} ${i18n.t("coop.householdsPill")}`;
    }
  }

  renderProducts() {
    const grid = document.querySelector("#products-grid");
    if (!grid) return;

    const result = getCooperativeCatalog(this.activeCategory);
    const items = result.ok ? result.products : [];

    grid.innerHTML = items.map((product) => {
      const name = i18n.t(`prod.${product.id}.name`);
      const badge = i18n.t(`prod.${product.id}.badge`);
      const origin = i18n.t(`prod.${product.id}.origin`);
      const unit = i18n.t(`prod.${product.id}.unit`);
      const inventory = i18n.t(`prod.${product.id}.inventory`);
      const keySpec = i18n.t(`prod.${product.id}.keySpec`);
      const uplift = i18n.t(`prod.${product.id}.uplift`);
      return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-media">
          <img src="${product.imageUrl}" alt="${name}" loading="lazy" />
          <div class="product-media-badges">
            <span class="product-code">${product.id}</span>
            <span class="product-badge ${product.accentTone}">${badge}</span>
          </div>
          <span class="weight-pill">${product.unitWeightKg} kg/${unit}</span>
        </div>

        <div class="product-body">
          <h3 class="product-name">${name}</h3>
          <div class="product-origin">${origin}</div>

          <div class="price-compare-box">
            <div class="fob-col">
              <span class="price-caption">${i18n.t("card.directFob")}</span>
              <span class="price-fob">$${product.fobPriceUsd}/${unit} FOB</span>
            </div>
            <div class="mid-col">
              <span class="price-caption">${i18n.t("card.middleman")}</span>
              <span class="strike-price">$${product.middlemanPriceUsd}/${unit}</span>
              <span class="savings-pill">-${product.buyerSavingsPct}%</span>
            </div>
          </div>

          <div class="product-meta-row">
            <span class="meta-chip">${inventory}</span>
            <span class="meta-chip">${keySpec}</span>
          </div>

          <div class="product-impact">
            <span class="impact-label">${i18n.t("card.impact")}</span>
            <span>${uplift}</span>
          </div>

          <div class="product-actions">
            <button type="button" class="btn-quick-view" data-inspect="${product.id}">${i18n.t("card.quickView")}</button>
            <button type="button" class="btn-estimate-ship" data-ship-sku="${product.id}">${i18n.t("card.landedCost")}</button>
          </div>
        </div>
      </article>
    `;
    }).join("");

    const inspectButtons = grid.querySelectorAll("[data-inspect]");
    for (const btn of inspectButtons) {
      btn.addEventListener("click", () => {
        this.openQuickView(btn.dataset.inspect);
      });
    }

    const shipButtons = grid.querySelectorAll("[data-ship-sku]");
    for (const btn of shipButtons) {
      btn.addEventListener("click", () => {
        this.focusCalculatorForSku(btn.dataset.shipSku);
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
            <h3 class="coop-title">${i18n.t(`coop.${coop.cooperativeId}.name`)}</h3>
            <p class="coop-location">${coop.location} · ${i18n.t(`coop.${coop.cooperativeId}.specialty`)}</p>
          </div>
          <span class="lot-pill">${coop.readyExportLots} ${i18n.t("coop.lotsReady")}</span>
        </div>
        <div class="coop-stock">${i18n.t(`coop.${coop.cooperativeId}.stock`)}</div>
        <div class="cert-list">
          ${coop.certifications.map((cert) => `<span class="cert-chip">${cert}</span>`).join("")}
        </div>
        <div class="coop-footer">
          <span>${i18n.t("coop.leadTime")}: ${i18n.t(`prod.${coop.primaryProductId}.leadTime`)}</span>
          <span>${coop.memberHouseholds} ${i18n.t("coop.households")}</span>
        </div>
      </article>
    `).join("");
  }

  renderPrograms() {
    const container = document.querySelector("#programs-list");
    if (!container) return;

    container.innerHTML = EXPORT_PROGRAMS.map((prog, idx) => {
      const pIdx = idx === 0 ? "p1" : "p2";
      return `
      <div class="program-row">
        <div class="program-main">
          <div class="program-top">
            <span class="program-id">${prog.id}</span>
            <span class="program-status">${prog.status === "export_ready" ? i18n.t("sync.statusReady") : i18n.t("sync.statusLive")}</span>
          </div>
          <div class="program-title">${i18n.t(`sync.${pIdx}Title`)}</div>
          <div class="program-desc">${i18n.t(`sync.${pIdx}Desc`)}</div>
        </div>
        <div class="program-impact">${i18n.t(`sync.${pIdx}Impact`)}</div>
      </div>
    `;
    }).join("");
  }

  openQuickView(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    const backdrop = document.querySelector("#quick-view-backdrop");
    if (!product || !backdrop) return;

    this.selectedProductId = productId;
    const name = i18n.t(`prod.${product.id}.name`);
    const badge = i18n.t(`prod.${product.id}.badge`);
    const origin = i18n.t(`prod.${product.id}.origin`);
    const coopName = i18n.t(`coop.${product.cooperativeId}.name`);
    const unit = i18n.t(`prod.${product.id}.unit`);

    document.querySelector("#qv-code").textContent = product.id;

    const imgEl = document.querySelector("#qv-image");
    if (imgEl) {
      imgEl.src = product.imageUrl;
      imgEl.alt = name;
    }

    const badgeEl = document.querySelector("#qv-badge");
    badgeEl.textContent = badge;
    badgeEl.className = `product-badge ${product.accentTone}`;

    document.querySelector("#qv-title").textContent = name;
    document.querySelector("#qv-origin").textContent = `${origin} · ${coopName}`;
    document.querySelector("#qv-fob").textContent = `$${product.fobPriceUsd}/${unit} FOB`;
    document.querySelector("#qv-middleman").textContent = `$${product.middlemanPriceUsd}/${unit}`;
    document.querySelector("#qv-savings").textContent = `-${product.buyerSavingsPct}% ${i18n.t("qv.buyerCost")}`;
    document.querySelector("#qv-inventory").textContent = `${i18n.t(`prod.${product.id}.inventory`)} · ${product.unitWeightKg} kg/${unit}`;
    document.querySelector("#qv-leadtime").textContent = `${i18n.t(`prod.${product.id}.leadTime`)} · MOQ ${i18n.t(`prod.${product.id}.moq`)}`;
    document.querySelector("#qv-impact").textContent = i18n.t(`prod.${product.id}.uplift`);
    document.querySelector("#qv-certs").innerHTML = product.certifications
      .map((cert) => `<span class="cert-chip">${cert}</span>`)
      .join("");
    const highlights = [
      i18n.t(`prod.${product.id}.h1`),
      i18n.t(`prod.${product.id}.h2`),
      i18n.t(`prod.${product.id}.h3`),
    ];
    document.querySelector("#qv-highlights").innerHTML = highlights
      .map((item) => `<li>${item}</li>`)
      .join("");
    const pkgEl = document.querySelector("#qv-packaging");
    const presEl = document.querySelector("#qv-preservation");
    if (pkgEl) pkgEl.textContent = i18n.t(`prod.${product.id}.packaging`);
    if (presEl) presEl.textContent = i18n.t(`prod.${product.id}.preservation`);

    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  /* =========================================================
     LIVE SHIPMENT & PROCESS TRACKER (6 STEPS)
     ========================================================= */
  initTrackerUi() {
    const form = document.querySelector("#tracker-form");
    const input = document.querySelector("#tracker-input");
    const sampleBtns = document.querySelectorAll("[data-track-sample]");

    for (const btn of sampleBtns) {
      btn.addEventListener("click", () => {
        const code = btn.dataset.trackSample;
        this.activeTrackingCode = code;
        if (input) input.value = code;
        for (const b of sampleBtns) {
          b.classList.toggle("active", b === btn);
        }
        this.renderTracker();
      });
    }

    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const code = String(input?.value || "").trim().toUpperCase();
        this.activeTrackingCode = code;
        for (const b of sampleBtns) {
          b.classList.toggle("active", b.dataset.trackSample === code);
        }
        this.renderTracker();
      });
    }
  }

  renderTracker() {
    const container = document.querySelector("#tracker-result");
    if (!container) return;

    const shipment = SAMPLE_SHIPMENTS[this.activeTrackingCode];
    if (!shipment) {
      container.innerHTML = `
        <div class="tracker-empty">
          ${i18n.t("tracker.notFound")} <code>${this.activeTrackingCode || "(empty)"}</code>. ${i18n.t("tracker.trySample")}
        </div>
      `;
      return;
    }

    const stages = i18n.getShipmentStages();
    const shipKey = shipment.trackingCode === "VO-2026-DE88" ? "DE88" : "JP15";

    container.innerHTML = `
      <div class="tracker-meta-head">
        <div>
          <div class="tracker-code-row">
            <span class="product-code">${shipment.trackingCode}</span>
            <span class="agreement-pill zero-duty">${i18n.t(`ship.${shipKey}.doc`)}</span>
          </div>
          <div class="tracker-title">${i18n.t(`ship.${shipKey}.product`)}</div>
          <div class="tracker-sub">${shipment.origin} → <strong>${i18n.t(`ship.${shipKey}.dest`)}</strong> · ${i18n.t("tracker.carrier")} <strong>${shipment.carrier}</strong></div>
        </div>
        <div class="tracker-eta-box">
          <strong>${i18n.t(`ship.${shipKey}.eta`)}</strong>
          <span>${i18n.t("tracker.proofVerified")}</span>
        </div>
      </div>

      <div class="tracker-stepper" role="list" aria-label="6-stage shipment progress">
        ${stages.map((label, idx) => {
          const stepNum = idx + 1;
          const state = stepNum < shipment.currentStep
            ? "done"
            : (stepNum === shipment.currentStep ? "active" : "pending");
          return `
            <div class="track-step ${state}" role="listitem">
              <div class="track-dot">${state === "done" ? "✓" : stepNum}</div>
              <span class="track-label">${label}</span>
            </div>
          `;
        }).join("")}
      </div>

      <div class="tracker-status-line">
        <strong>${i18n.t("tracker.latest")}</strong> ${i18n.t(`ship.${shipKey}.update`)}
      </div>
    `;
  }

  /* =========================================================
     INSPECTION APPOINTMENT SCHEDULER (SESSION-SCOPED)
     ========================================================= */
  initSchedulerUi() {
    const dateInput = document.querySelector("#sched-date");
    if (dateInput && !dateInput.value) {
      const tomorrow = new Date(Date.now() + 86400000);
      dateInput.value = tomorrow.toISOString().slice(0, 10);
    }

    try {
      const saved = globalThis.sessionStorage?.getItem("vietcraft_session_appointments");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) this.appointments = parsed;
      }
    } catch {
      this.appointments = [];
    }

    const form = document.querySelector("#scheduler-form");
    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const date = document.querySelector("#sched-date")?.value || "";
        const time = document.querySelector("#sched-time")?.value || "";
        const purpose = document.querySelector("#sched-purpose")?.value || "";
        const channel = document.querySelector("#sched-channel")?.value || "";
        if (!date || !time) return;

        this.appointments.unshift({
          id: `APT-${String(Date.now()).slice(-4)}`,
          date,
          time,
          purpose,
          channel,
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        });
        try {
          globalThis.sessionStorage?.setItem("vietcraft_session_appointments", JSON.stringify(this.appointments));
        } catch {
          // ignore storage quota
        }
        this.renderAppointments();
      });
    }
  }

  renderAppointments() {
    const list = document.querySelector("#scheduler-list");
    if (!list) return;
    if (!this.appointments.length) {
      list.innerHTML = `<div class="sched-empty">${i18n.t("sched.empty")}</div>`;
      return;
    }
    const resolveLabel = (val) => (String(val).startsWith("sched.") ? i18n.t(val) : val);
    list.innerHTML = this.appointments.map((apt) => `
      <div class="sched-item">
        <div class="sched-item-top">
          <span class="product-code">${apt.id}</span>
          <span class="agreement-pill zero-duty">${resolveLabel(apt.channel)}</span>
        </div>
        <div class="sched-item-title">${resolveLabel(apt.purpose)}</div>
        <div class="sched-item-meta">${apt.date} · ${resolveLabel(apt.time)} (${i18n.t("sched.bookedAt")} ${apt.createdAt})</div>
      </div>
    `).join("");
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
  calculateLandedCost,
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.portal.init());
  } else {
    App.portal.init();
  }
}
