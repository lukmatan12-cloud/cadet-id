import { school, VERIFY_URL } from "./config.js";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const cardLink = (id) => `${VERIFY_URL}?id=${encodeURIComponent(id)}`;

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

export function printCards(ids) {
  const area = document.getElementById("printArea");
  area.replaceChildren(...ids.map(makeCard));
  const imgs = [...area.querySelectorAll("img")];
  Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => {
    document.body.classList.add("printing");
    window.print();
    document.body.classList.remove("printing");
  });
}
