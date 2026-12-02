import {
  collection, doc, getDoc, setDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp, runTransaction,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged, getAuth, createUserWithEmailAndPassword, updatePassword,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { db, auth, STATUS, toLogin, toUsername } from "./firebase.js";
import { school, firebaseConfig, ID_PREFIX } from "./config.js";
import { printCards } from "./card.js";
import { setMenuUser, clearMenuExtras, addMenuItem } from "./nav.js";

const $ = (id) => document.getElementById(id);
$("logo").src = school.logo;
$("schoolName").textContent = `${school.name} ${school.unit}`;

const views = ["loginView", "deniedView", "dashView"];
function show(view) { views.forEach((v) => $(v).classList.toggle("hidden", v !== view)); }

let cadets = [];          // [{id, ...data}]
let unsub = null;
let unsubOfficers = null;
let editingId = null;     // null = new cadet
let photoData = "";       // data URL
let autoSuggestion = "";  // the number the form filled in automatically
const selected = new Set();

// ---------- auth ----------
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginErr").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, toLogin($("email").value), $("password").value);
  } catch (err) {
    $("loginErr").textContent = "Login failed: wrong username or password.";
  }
});
// Anyone logged in can change their OWN password
async function changePassword() {
  const pw = prompt("New password (at least 6 characters):");
  if (pw === null) return;
  if (pw.length < 6) return alert("Password must be at least 6 characters.");
  if (prompt("Type the new password again:") !== pw) return alert("Passwords didn't match. Nothing changed.");
  try {
    await updatePassword(auth.currentUser, pw);
    alert("Password changed.");
  } catch (err) {
    alert(err.code === "auth/requires-recent-login"
      ? "For security, log out, log back in, then change your password straight away."
      : "Could not change password: " + err.message);
  }
}

onAuthStateChanged(auth, async (user) => {
  if (unsub) { unsub(); unsub = null; }
  if (unsubOfficers) { unsubOfficers(); unsubOfficers = null; }
  clearMenuExtras();
  setMenuUser(user ? "Signed in as " + toUsername(user.email) : "");
  if (!user) return show("loginView");
  addMenuItem("Change password", changePassword);
  addMenuItem("Log out", () => signOut(auth), { danger: true });

  let me = null;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    me = snap.exists() ? snap.data() : null;
  } catch { me = null; }
  if (!me) return show("deniedView");

  show("dashView");
  const isHead = me.role === "head";
  // Menu shortcuts. Display only: the Officers data is still protected by the
  // security rules, so showing this button to a non-head would reveal nothing.
  clearMenuExtras();
  addMenuItem("Cadets", () => switchTab("cadetsPane"));
  if (isHead) addMenuItem("Officers", () => switchTab("officersPane"));
  addMenuItem("Change password", changePassword);
  addMenuItem("Log out", () => signOut(auth), { danger: true });
  $("tabs").classList.toggle("hidden", !isHead);
  switchTab("cadetsPane");
  if (isHead) watchOfficers();
  unsub = onSnapshot(
    query(collection(db, "cadets"), orderBy("name")),
    (snap) => {
      cadets = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderRows();
    },
    (err) => { $("listMsg").textContent = "Could not load records: " + err.message; },
  );
});

// ---------- list ----------
function renderRows() {
  const q = $("search").value.trim().toLowerCase();
  const list = cadets.filter((c) =>
    !q || [c.name, c.cadetNo, c.unit, c.rank].some((v) => (v || "").toLowerCase().includes(q)));

  const rows = list.map((c) => {
    const tr = document.createElement("tr");
    const td = (child) => { const t = document.createElement("td"); if (child) t.append(child); return t; };

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = selected.has(c.id);
    cb.onchange = () => { cb.checked ? selected.add(c.id) : selected.delete(c.id); updateSel(); };

    const img = document.createElement("img");
    if (c.photo) img.src = c.photo;
    img.alt = "";

    const pill = document.createElement("span");
    const st = STATUS[c.status] ? c.status : "expired";
    pill.className = "pill " + st;
    pill.textContent = STATUS[st].label;

    const edit = document.createElement("button");
    edit.className = "btn ghost small";
    edit.textContent = "Edit";
    edit.onclick = () => openEditor(c);

    const card = document.createElement("button");
    card.className = "btn ghost small";
    card.textContent = "Card";
    card.style.marginLeft = "4px";
    card.onclick = () => printCards([c]);

    const actions = td(edit); actions.append(card); actions.className = "actions";
    const rank = td(document.createTextNode(c.rank || "")); rank.className = "hide-sm";
    const unit = td(document.createTextNode(c.unit || "")); unit.className = "hide-sm";

    const photo = td(img); photo.className = "hide-sm";
    tr.append(td(cb), photo, td(document.createTextNode(c.name || "")),
      td(document.createTextNode(c.cadetNo || "")), rank, unit, td(pill), actions);
    return tr;
  });

  $("rows").replaceChildren(...rows);
  $("listMsg").textContent = cadets.length === 0 ? "No cadets yet. Click \"+ Add cadet\"." :
    list.length === 0 ? "No matches." : "";
  $("listMsg").classList.toggle("hidden", !$("listMsg").textContent);
  updateSel();
}
$("search").oninput = renderRows;

function updateSel() {
  [...selected].forEach((id) => { if (!cadets.some((c) => c.id === id)) selected.delete(id); });
  $("printSelBtn").disabled = selected.size === 0;
  $("printSelBtn").textContent = selected.size ? `Print selected cards (${selected.size})` : "Print selected cards";
  $("selAll").checked = cadets.length > 0 && selected.size === cadets.length;
}
$("selAll").onchange = (e) => {
  selected.clear();
  if (e.target.checked) cadets.forEach((c) => selected.add(c.id));
  renderRows();
};
$("printSelBtn").onclick = () => printCards(cadets.filter((c) => selected.has(c.id)));

// ---------- cadet ID numbers (CUAC-2026-0001) ----------
const thisYear = () => new Date().getFullYear();
const fmtNo = (y, n) => `${ID_PREFIX}-${y}-${String(n).padStart(4, "0")}`;
const noPattern = new RegExp(`^${ID_PREFIX}-(\\d{4})-(\\d{4,})$`, "i");

// Highest number already used this year, from the live cadet list
function highestInList(y) {
  let max = 0;
  cadets.forEach((c) => {
    const m = noPattern.exec(c.cadetNo || "");
    if (m && +m[1] === y) max = Math.max(max, parseInt(m[2], 10));
  });
  return max;
}

async function counterValue(y) {
  try {
    const snap = await getDoc(doc(db, "counters", String(y)));
    return snap.exists() ? snap.data().last || 0 : 0;
  } catch { return 0; }
}

async function fillAutoNumber() {
  const y = thisYear();
  const next = fmtNo(y, Math.max(await counterValue(y), highestInList(y)) + 1);
  autoSuggestion = next;
  $("f_cadetNo").value = next;
}
$("autoNoBtn").onclick = fillAutoNumber;

// ---------- editor ----------
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const FIELDS = ["name", "cadetNo", "phone", "rank", "unit", "year", "status", "emergencyName", "emergencyPhone", "issueDate"];

function openEditor(c) {
  editingId = c ? c.id : null;
  $("editTitle").textContent = c ? "Edit cadet" : "Add cadet";
  FIELDS.forEach((f) => { $("f_" + f).value = (c && c[f]) || (f === "status" ? "active" : ""); });
  photoData = (c && c.photo) || "";
  setPreview();
  $("photoInput").value = "";
  $("deleteBtn").classList.toggle("hidden", !c);
  $("linkLine").textContent = c ? "Card code: " + c.id : "A card code is created when you save. It never changes, even when you edit details.";
  $("formErr").textContent = "";
  autoSuggestion = "";
  if (!c) fillAutoNumber();   // new cadet: next number filled in for you
  if (!c) $("f_issueDate").value = todayISO();
  $("editor").classList.remove("hidden");
  $("f_name").focus();
}
function closeEditor() { $("editor").classList.add("hidden"); }
function setPreview() {
  if (photoData) $("photoPreview").src = photoData; else $("photoPreview").removeAttribute("src");
}

$("addBtn").onclick = () => openEditor(null);
$("cancelBtn").onclick = closeEditor;
$("photoClear").onclick = () => { photoData = ""; setPreview(); };

// Resize photo to 300x375 JPEG so it fits comfortably in Firestore (no paid Storage needed)
$("photoInput").onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const W = 300, H = 375;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const s = Math.max(W / img.width, H / img.height);
    const w = img.width * s, h = img.height * s;
    canvas.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    photoData = canvas.toDataURL("image/jpeg", 0.8);
    setPreview();
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => { $("formErr").textContent = "That file is not a readable image."; };
  img.src = URL.createObjectURL(file);
};

function newId() {
  // 10 characters, no look-alikes (0/O, 1/I/L), easy to type if a barcode is damaged
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => abc[b % abc.length]).join("");
}

$("cadetForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("formErr").textContent = "";
  const data = {};
  FIELDS.forEach((f) => { data[f] = $("f_" + f).value.trim(); });

  const isAuto = autoSuggestion && data.cadetNo.toUpperCase() === autoSuggestion.toUpperCase();
  const match = noPattern.exec(data.cadetNo);
  if (match) data.cadetNo = data.cadetNo.toUpperCase();
  else if (!confirm(`"${data.cadetNo}" doesn't look like ${fmtNo(thisYear(), 1)}. Save it anyway?`)) return;

  const dup = cadets.find((c) => (c.cadetNo || "").toLowerCase() === data.cadetNo.toLowerCase() && c.id !== editingId);
  if (dup) { $("formErr").textContent = `Cadet ID ${data.cadetNo} is already used by ${dup.name}.`; return; }

  data.photo = photoData;
  data.updatedAt = serverTimestamp();

  $("saveBtn").disabled = true;
  try {
    // A transaction, so two officers saving at the same moment never get the same number
    await runTransaction(db, async (tx) => {
      if (isAuto) {
        const y = thisYear();
        const ref = doc(db, "counters", String(y));
        const snap = await tx.get(ref);
        const last = snap.exists() ? snap.data().last || 0 : 0;
        const n = Math.max(last, highestInList(y)) + 1;
        data.cadetNo = fmtNo(y, n);
        tx.set(ref, { last: n });
      } else if (match) {
        // A number typed by hand: move the counter past it so it's never handed out again
        const ref = doc(db, "counters", match[1]);
        const snap = await tx.get(ref);
        const last = snap.exists() ? snap.data().last || 0 : 0;
        const n = parseInt(match[2], 10);
        if (n > last) tx.set(ref, { last: n });
      }
      tx.set(doc(db, "cadets", editingId || newId()), data);
    });
    closeEditor();
    if (isAuto && data.cadetNo !== autoSuggestion.toUpperCase()) {
      alert(`${autoSuggestion} was just taken by another officer, so this cadet was saved as ${data.cadetNo}.`);
    }
  } catch (err) {
    $("formErr").textContent = "Save failed: " + err.message;
  } finally {
    $("saveBtn").disabled = false;
  }
});

// ---------- tabs ----------
function switchTab(id) {
  ["cadetsPane", "officersPane"].forEach((p) => $(p).classList.toggle("hidden", p !== id));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === id));
}
document.querySelectorAll(".tab").forEach((t) => { t.onclick = () => switchTab(t.dataset.tab); });

// ---------- officers (head admin only) ----------
// A second Firebase connection is used to create logins, so the head admin
// stays signed in while adding someone else.
let helperAuth = null;
function getHelperAuth() {
  if (!helperAuth) helperAuth = getAuth(initializeApp(firebaseConfig, "officer-creator"));
  return helperAuth;
}

function watchOfficers() {
  unsubOfficers = onSnapshot(
    query(collection(db, "admins"), orderBy("username")),
    (snap) => renderOfficers(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
    (err) => { $("o_err").textContent = "Could not load officers: " + err.message; },
  );
}

function renderOfficers(list) {
  const rows = list.map((o) => {
    const tr = document.createElement("tr");
    const cell = (text) => { const t = document.createElement("td"); t.textContent = text; return t; };
    const when = o.addedAt?.toDate ? o.addedAt.toDate().toLocaleDateString() : "";
    const actions = document.createElement("td");
    if (o.role === "officer") {
      const rm = document.createElement("button");
      rm.className = "btn ghost small";
      rm.textContent = "Remove";
      rm.onclick = () => removeOfficer(o);
      actions.append(rm);
    }
    const when_td = cell(when); when_td.className = "hide-sm";
    tr.append(cell(o.username || "(no name)"), cell(o.role === "head" ? "Head admin" : "Officer"), when_td, actions);
    return tr;
  });
  $("o_rows").replaceChildren(...rows);
}

$("officerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("o_err").textContent = "";
  $("o_ok").classList.add("hidden");
  const username = $("o_user").value.trim().toLowerCase();
  const password = $("o_pass").value;
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    $("o_err").textContent = "Username: 3-30 characters, only letters, numbers, dots, dashes or underscores. No spaces.";
    return;
  }
  if (password.length < 6) { $("o_err").textContent = "Password must be at least 6 characters."; return; }

  $("o_add").disabled = true;
  const helper = getHelperAuth();
  try {
    const cred = await createUserWithEmailAndPassword(helper, toLogin(username), password);
    await signOut(helper);
    await setDoc(doc(db, "admins", cred.user.uid), {
      username, role: "officer", addedAt: serverTimestamp(),
    });
    $("o_ok").replaceChildren(
      document.createTextNode("Officer added. Give them: username "),
      Object.assign(document.createElement("code"), { textContent: username }),
      document.createTextNode(" and password "),
      Object.assign(document.createElement("code"), { textContent: password }),
    );
    $("o_ok").classList.remove("hidden");
    $("officerForm").reset();
  } catch (err) {
    $("o_err").textContent = err.code === "auth/email-already-in-use"
      ? `The username "${username}" was already used (maybe by a removed officer). Choose a different one, e.g. ${username}2.`
      : err.code === "auth/weak-password" ? "Password is too weak. Use at least 6 characters."
      : "Could not add officer: " + err.message;
  } finally {
    $("o_add").disabled = false;
  }
});

async function removeOfficer(o) {
  if (!confirm(`Remove ${o.username}? They will lose access immediately.`)) return;
  try {
    await deleteDoc(doc(db, "admins", o.uid));
  } catch (err) {
    $("o_err").textContent = "Remove failed: " + err.message;
  }
}

$("deleteBtn").onclick = async () => {
  if (!editingId) return;
  if (!confirm("Delete this cadet? Their printed card will stop working. To block a card but keep the record, set status to Suspended or Expired instead.")) return;
  try {
    await deleteDoc(doc(db, "cadets", editingId));
    closeEditor();
  } catch (err) {
    $("formErr").textContent = "Delete failed: " + err.message;
  }
};
