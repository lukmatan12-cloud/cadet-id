import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db, STATUS } from "./firebase.js";
import { school } from "./config.js";
import { fmtIssueDate } from "./card.js";

document.getElementById("logo").src = school.logo;
document.getElementById("schoolName").textContent = school.name;
document.getElementById("unitName").textContent = school.unit;
document.title = `${school.unit} Verification | ${school.name}`;

const panel = document.getElementById("panel");

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function invalid(title, note) {
  panel.replaceChildren();
  const b = el("div", "banner invalid", title);
  b.appendChild(el("small", "", note));
  panel.append(b, el("div", "msg", "If you believe this is an error, contact the unit office."));
  addScanLink();
}

function render(c) {
  const st = STATUS[c.status] || STATUS.expired;
  panel.replaceChildren();

  const banner = el("div", `banner ${STATUS[c.status] ? c.status : "expired"}`, st.label);
  banner.appendChild(el("small", "", st.note));

  const prof = el("div", "profile");
  const img = el("img", "photo");
  img.alt = "Cadet photo";
  if (c.photo && c.photo.startsWith("data:image/")) img.src = c.photo;
  prof.append(img, el("div", "name", c.name || "Unnamed"), el("div", "rank", c.rank || ""));

  const dl = el("dl", "fields");
  const add = (label, value, href) => {
    if (!value) return;
    const row = el("div");
    const dd = el("dd");
    if (href) {
      const a = el("a", "", value);
      a.href = href;
      dd.appendChild(a);
    } else dd.textContent = value;
    row.append(el("dt", "", label), dd);
    dl.appendChild(row);
  };
  add("Cadet ID", c.cadetNo);
  if (c.phone) add("Phone", c.phone, "tel:" + c.phone.replace(/[^\d+]/g, ""));
  add("Platoon / Unit", c.unit);
  add("Year", c.year);
  add("Date of issue", fmtIssueDate(c.issueDate));
  add("Emergency contact", c.emergencyName);
  if (c.emergencyPhone) {
    add("Emergency phone", c.emergencyPhone, "tel:" + c.emergencyPhone.replace(/[^\d+]/g, ""));
  }

  const when = c.updatedAt?.toDate ? c.updatedAt.toDate().toLocaleString() : "";
  const foot = el("div", "foot", `Verified live from ${school.name} ${school.unit} records` + (when ? ` · Updated ${when}` : ""));

  panel.append(banner, prof, dl, foot);
  addScanLink();
}

function addScanLink() {
  if (document.querySelector(".navlink")) return;
  const a = el("a", "navlink", "Scan another card");
  a.href = "scan.html";
  panel.after(a);
}

const id = (new URLSearchParams(location.search).get("id") || "").trim().toUpperCase();

if (!id || !/^[A-Za-z0-9]{6,40}$/.test(id)) {
  invalid("NOT RECOGNIZED", "This card link is incomplete or invalid");
} else {
  getDoc(doc(db, "cadets", id))
    .then((snap) => (snap.exists() ? render(snap.data()) : invalid("NOT RECOGNIZED", "No cadet is registered to this card")))
    .catch((err) => {
      console.error(err);
      invalid("CANNOT VERIFY", "Could not reach the records. Check your internet and scan again.");
    });
}
