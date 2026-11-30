// Progressive disclosure: dense sections stay hidden in the page and are moved
// into an Apple-style drawer when the visitor clicks a visual bento tile.
// Nodes are moved (not cloned), so every ID, listener and data-i18n keeps working.

const dialog = document.querySelector("#feature-drawer");
const body = document.querySelector("#feature-drawer-body");

const panelsFor = (key) => [...document.querySelectorAll(`[data-drawer="${key}"]`)];
const placeholders = new Map();

function openDrawer(key) {
  if (!dialog || !body) return;
  closeDrawer(false);
  for (const panel of panelsFor(key)) {
    const marker = document.createComment(`drawer:${key}`);
    panel.before(marker);
    placeholders.set(panel, marker);
    panel.classList.add("is-in-drawer");
    body.append(panel);
  }
  body.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
}

function closeDrawer(closeDialog = true) {
  for (const [panel, marker] of placeholders) {
    panel.classList.remove("is-in-drawer");
    marker.replaceWith(panel);
  }
  placeholders.clear();
  if (closeDialog && dialog?.open) dialog.close();
}

document.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-open-drawer]");
  if (tile) {
    openDrawer(tile.dataset.openDrawer);
    return;
  }
  if (event.target.closest(".drawer-close")) closeDrawer();
});

dialog?.addEventListener("click", (event) => {
  if (event.target === dialog) closeDrawer();
});
dialog?.addEventListener("close", () => closeDrawer(false));

// Product images open Quick View on keyboard Enter too.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const media = event.target.closest?.(".product-media[data-inspect]");
  if (media) media.click();
});

export { openDrawer, closeDrawer };

// Deep link: ?drawer=packaging|tracker|coops|schedule opens that drawer on load.
const deepLink = new URLSearchParams(location.search).get("drawer");
if (deepLink && panelsFor(deepLink).length) {
  setTimeout(() => openDrawer(deepLink), 400);
}
