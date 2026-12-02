// Shared ☰ menu. It only holds links and buttons: it never grants access.
// Every permission is checked by Firebase security rules, whatever the menu shows.

const header = document.querySelector(".top");

const btn = document.createElement("button");
btn.className = "menu-btn";
btn.type = "button";
btn.setAttribute("aria-label", "Menu");
btn.setAttribute("aria-expanded", "false");
btn.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));

const panel = document.createElement("nav");
panel.className = "menu hidden";

const who = document.createElement("div");
who.className = "menu-who hidden";

const base = document.createElement("div");
[["Home", "index.html"], ["Scan a card", "scan.html"], ["Officer dashboard", "admin.html"]].forEach(([label, href]) => {
  const a = document.createElement("a");
  a.textContent = label;
  a.href = href;
  if (location.pathname.endsWith("/" + href) || (href === "index.html" && /\/$/.test(location.pathname))) {
    a.className = "current";
  }
  base.append(a);
});

const extra = document.createElement("div");
extra.className = "menu-extra";

panel.append(who, base, extra);
const spacer = document.createElement("div");
spacer.className = "spacer";
header.append(spacer, btn);
document.body.append(panel);

function setOpen(open) {
  panel.classList.toggle("hidden", !open);
  btn.classList.toggle("open", open);
  btn.setAttribute("aria-expanded", String(open));
}
btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(panel.classList.contains("hidden")); });
document.addEventListener("click", (e) => { if (!panel.contains(e.target)) setOpen(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

// Used by the admin page to add signed-in options
export function setMenuUser(text) {
  who.textContent = text || "";
  who.classList.toggle("hidden", !text);
}
export function clearMenuExtras() { extra.replaceChildren(); }
export function addMenuItem(label, onClick, { danger = false } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (danger) b.className = "danger";
  b.addEventListener("click", () => { setOpen(false); onClick(); });
  extra.append(b);
}
