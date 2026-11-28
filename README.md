# AKauto Saigon · Open Agentic SME Service Portal (Partner Site #2)

**Partner Site #2** in the **Media Agency OS 3D** Open Agentic Web MVP 0.3 demonstration.

## Real-World SME / Social Good Story
**AKauto Saigon** (377 Tan Son & 34–36 Nguyen Huu Canh, Binh Thanh, Ho Chi Minh City) illustrates how a local automotive-care SME can publish its live service catalog, promotional offers, active marketing briefs, and daily service-bay availability onto the **Open Agentic Web** with **$0 server cost** (100% static bundle on GitHub Pages).

Any peer AI Agency (such as **Media Agency OS 3D** on Site #1) or personal AI assistant can discover and query AKauto Saigon's read-only data safely over the cross-origin hidden-iframe bridge (`bridge/action-bridge.html`).

## Exposed Open Agentic Web Actions (Read-Only)
- `website_get_service_catalog(category?)` — Returns the 4 official service packages (`3M-CR-PRO`, `AC-990K`, `PPF-GLOSS`, `CERAMIC-9H`) with USD/VND pricing, warranties, promos, and active agency campaign briefs (`100-Video 3M Film Funnel` with `29 no-VJ macro scripts ready`).
- `website_get_bay_availability(branch?)` — Returns today's open service-bay slots at **Tan Son Center** and **Binh Thanh Center**.

## Run Locally (Port 3890)
```bash
node ../_spec/agentic-web/skills/agentify-website/scripts/serve_site.mjs --dir . --port 3890
```
Open `http://127.0.0.1:3890` in your browser.
