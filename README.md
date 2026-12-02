# VietCraft & OCOP Cooperative Portal (Partner Site #2)

**Partner Site #2** in the **VietOrigin Export OS 3D** Open Agentic Web MVP 0.3 cross-site demonstration:
- **Live Site:** https://chrisakiet-boop.github.io/vietcraft-coop-portal/
- **Agent Discovery:** https://chrisakiet-boop.github.io/vietcraft-coop-portal/.well-known/nsdeploy-agent.json
- **Peer Site #1 (VietOrigin Export OS 3D):** https://chrisakiet-boop.github.io/vietorigin-export-os-3d/

## Real-World Vietnamese Heritage & Social Impact Story
**VietCraft & OCOP Cooperative Portal** empowers 4 authentic Vietnamese craft villages and highland agricultural cooperatives to publish direct FOB export quotes, ready export-lot inventory, international certifications (`C/O Form EUR.1`, `OCOP 5-Star`, `OEKO-TEX`, `Rainforest Alliance`, `EU/USDA Organic`), and shipping lead times onto the **Open Agentic Web** with **$0 server cost** (100% static bundle).

By connecting directly to peer AI export platforms such as **VietOrigin Export OS 3D** (Site #1) over the cross-origin hidden-iframe bridge (`bridge/action-bridge.html`), cooperatives bypass traditional multi-tier middlemen—saving global buyers **60–64%** while lifting direct artisan and farmer household income by **+45% to +52%**.

## 4 Featured Vietnamese Heritage & 5-Star OCOP Products
1. **`BT-CELADON-01`** — **Bát Tràng Hand-Carved Celadon Tea Set** (Gia Lâm, Hà Nội · `$68/set FOB` vs `$185` middleman · 420 sets ready · 100% wood-fired artisan ceramic · `+52%` direct artisan income)
2. **`VP-SILK-02`** — **Vạn Phúc Natural Mulberry Heritage Silk Scarf** (Hà Đông, Hà Nội · 1,000-year silk village · `$42/pc FOB` vs `$118` middleman · 650 pcs ready · OEKO-TEX natural dye · `+46%` direct artisan income)
3. **`DL-ARABICA-03`** — **Cầu Đất High-Altitude Honey Arabica Coffee** (Đà Lạt, Lâm Đồng · 1,550m · `$14.50/kg FOB` vs `$36` middleman · 3,200 kg harvest ready · 5-Star OCOP & Rainforest Alliance · `+45%` direct farmer income)
4. **`TN-SHANTUYET-04`** — **Suối Giàng Ancient Shan Tuyết White Tea** (Yên Bái · 300-year wild trees · `$95/kg FOB` vs `$240` middleman · 480 kg ready · EU/USDA Organic · `+50%` direct highland farmer income)

## Exposed Open Agentic Web Network & Actions (Read-Only)
- **Network**: `vietcraft_coop` · **Front Agent**: `vietcraft_concierge`
- `website_get_cooperative_catalog(category?)` — Returns the 4 Vietnamese heritage & 5-Star OCOP products (`all`, `ceramics`, `silk`, `coffee`, `tea`) with direct FOB vs middleman pricing, ready stock, and direct artisan/farmer income uplift.
- `website_get_artisan_capacity(region?)` — Returns live export-ready lot counts, member households, certifications, and FOB lead times across 4 Vietnamese cooperatives (`all`, `hanoi`, `lam_dong`, `yen_bai`).

## Live Deployment & Local Preview
- **Public Production URL:** https://chrisakiet-boop.github.io/vietcraft-coop-portal/
- **Local Development (Optional):**
```bash
python3 -m http.server 3890
```
