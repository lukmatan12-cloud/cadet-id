import { school } from "./config.js";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// Builds one card front. Only school info + barcode; cadet details live online.
// The barcode holds the card code (e.g. 7KQ2MX9RTB). The website's scan page
// reads it and opens verify.html?id=<code>.
export function makeCard(id) {
  const card = el("div", "id-card");

  const head = el("div", "head");
  const img = el("img");
  img.src = school.logo;
  img.alt = "";
  const names = el("div");
  names.append(
    el("div", "sch", school.name),
    el("div", "unit", school.unit),
    el("div", "tag", "CADET IDENTITY CARD"),
  );
  head.append(img, names);

  const mid = el("div", "mid");
  const det = el("div", "det");
  school.details.forEach((d) => det.appendChild(el("div", "", d)));
  const motto = el("div", "motto");
  motto.append(el("div", "", school.motto), el("div", "", school.slogan));
  mid.append(det, motto);

  const bar = el("div", "bar");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  window.JsBarcode(svg, id, { format: "CODE128", displayValue: false, margin: 0, height: 40, width: 2 });
  svg.setAttribute("preserveAspectRatio", "none");
  const cap = el("div", "cap");
  cap.append(el("span", "code", id), el("span", "scan", "SCAN TO VERIFY"));
  bar.append(svg, cap);

  card.append(head, mid, bar, el("div", "stripe"));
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
