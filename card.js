import { school, VERIFY_URL } from "./config.js";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const cardLink = (id) => `${VERIFY_URL}?id=${encodeURIComponent(id)}`;

// "2026-12-02" -> "02 DEC 2026" (no time zone shifts)
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export function fmtIssueDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? `${m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : "";
}

// Classic card front: school info on the left, QR code on the right.
// The QR opens the cadet's live page; no cadet details are printed.
export function makeCard(id) {
  const card = el("div", "id-card");

  const left = el("div", "left");
  const row = el("div", "crest-row");
  const img = el("img");
  img.src = school.logo;
  img.alt = "";
  const names = el("div");
  names.append(el("div", "sch", school.name), el("div", "unit", school.unit));
  row.append(img, names);

  const det = el("div", "det");
  school.details.forEach((d) => det.appendChild(el("div", "", d)));
  const motto = el("div", "motto");
  motto.append(el("div", "", school.motto), el("div", "", school.slogan));
  left.append(row, el("div", "tag", "CADET IDENTITY CARD"), det, motto);

  const right = el("div", "right");
  const qrBox = el("div", "qr");
  const qr = window.qrcode(0, "M");
  qr.addData(cardLink(id));
  qr.make();
  qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  right.append(qrBox, el("div", "scan", "SCAN TO VERIFY"), el("div", "code", id));

  card.append(left, right, el("div", "stripe"));
  return card;
}

// Card back: date of issue and two signature lines, signed by hand.
export function makeBack(cadet) {
  const card = el("div", "id-card back");

  const top = el("div", "b-top");
  const img = el("img");
  img.src = school.logo;
  img.alt = "";
  const t = el("div", "b-title");
  t.append(el("div", "sch", school.name), el("div", "unit", school.unit));
  top.append(img, t, el("div", "b-code", cadet.id));

  const issue = el("div", "b-issue");
  issue.append(el("div", "b-label", "DATE OF ISSUE"));
  const val = el("div", "b-date", fmtIssueDate(cadet.issueDate));
  if (!val.textContent) val.className = "b-date blank";
  issue.append(val);

  const sigs = el("div", "b-sigs");
  const sig = (label, sub) => {
    const s = el("div", "b-sig");
    s.append(el("div", "b-line"), el("div", "b-label", label));
    if (sub) s.append(el("div", "b-sub", sub));
    return s;
  };
  sigs.append(sig("MEMBER'S SIGNATURE"), sig("ENDORSER'S SIGNATURE", school.endorserTitle));

  card.append(top, issue, sigs, el("div", "stripe"));
  return card;
}

const PER_PAGE = 10; // 2 across x 5 down on A4

// Prints fronts on one page and backs on the next, with each row of backs
// swapped left/right so they line up when printed double-sided (long edge).
export function printCards(cadets) {
  const area = document.getElementById("printArea");
  const sheets = [];
  for (let i = 0; i < cadets.length; i += PER_PAGE) {
    const group = cadets.slice(i, i + PER_PAGE);
    const front = el("div", "sheet");
    group.forEach((c) => front.append(makeCard(c.id)));
    const back = el("div", "sheet");
    for (let r = 0; r < group.length; r += 2) {
      const a = group[r], b = group[r + 1];
      back.append(b ? makeBack(b) : el("div", "id-card blank"), makeBack(a));
    }
    sheets.push(front, back);
  }
  area.replaceChildren(...sheets);
  const imgs = [...area.querySelectorAll("img")];
  Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => {
    document.body.classList.add("printing");
    window.print();
    document.body.classList.remove("printing");
  });
}
