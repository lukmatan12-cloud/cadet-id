import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { school } from "./config.js";
import { auth, db } from "./firebase.js";

const $ = (id) => document.getElementById(id);
$("logo").src = school.logo;
$("schoolName").textContent = `${school.name} ${school.unit}`;

const status = (t) => { $("status").textContent = t; };
const Z = window.ZXingWASM; // ZXing barcode engine (WebAssembly)
const OPTS = { formats: ["Code128", "QRCode"], tryHarder: true, tryRotate: true, maxNumberOfSymbols: 1 };

function open(text) {
  let code = (text || "").trim();
  const m = code.match(/[?&]id=([A-Za-z0-9]+)/); // in case a full link was scanned
  if (m) code = m[1];
  code = code.toUpperCase();
  if (!/^[A-Z0-9]{6,40}$/.test(code)) {
    status("That isn't a cadet card code. Try again.");
    return false;
  }
  location.href = "verify.html?id=" + encodeURIComponent(code);
  return true;
}

async function decode(input) {
  const res = await Z.readBarcodes(input, OPTS);
  const hit = res.find((r) => r.isValid && r.text);
  return hit ? hit.text : null;
}

// ---------- live camera ----------
let stream = null;
let timer = null;
const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

async function tick() {
  const v = $("video");
  if (!stream || v.readyState < 2) return schedule();
  // read the middle band of the frame (where the aim box is)
  const w = v.videoWidth, h = v.videoHeight;
  const bandH = Math.floor(h * 0.45);
  canvas.width = w;
  canvas.height = bandH;
  ctx.drawImage(v, 0, Math.floor((h - bandH) / 2), w, bandH, 0, 0, w, bandH);
  try {
    const text = await decode(ctx.getImageData(0, 0, w, bandH));
    if (text) {
      stop();
      status("Card read. Opening...");
      if (navigator.vibrate) navigator.vibrate(80);
      if (open(text)) return;
    }
  } catch (err) { console.error(err); }
  schedule();
}
function schedule() { if (stream) timer = setTimeout(tick, 120); }

function stop() {
  clearTimeout(timer);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $("viewer").classList.add("hidden");
  $("startBtn").classList.remove("hidden");
  $("stopBtn").classList.add("hidden");
}

$("startBtn").onclick = async () => {
  status("Starting camera...");
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    const v = $("video");
    v.srcObject = stream;
    await v.play();
    // try continuous autofocus where the phone supports it
    const track = stream.getVideoTracks()[0];
    try { await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch {}
    $("viewer").classList.remove("hidden");
    $("startBtn").classList.add("hidden");
    $("stopBtn").classList.remove("hidden");
    status("Hold the barcode flat inside the box, about 10-15 cm away.");
    schedule();
  } catch (err) {
    console.error(err);
    stop();
    status("Camera could not start. Allow camera access, or type the code below.");
  }
};
$("stopBtn").onclick = () => { stop(); status("Stopped."); };

// ---------- photo (head admin only) ----------
// Shown only to the head admin. It just reads a barcode from a picture, so it
// grants no access: the cadet page it opens is the same one anyone can scan.
onAuthStateChanged(auth, async (user) => {
  let head = false;
  if (user) {
    try {
      const snap = await getDoc(doc(db, "admins", user.uid));
      head = snap.exists() && snap.data().role === "head";
    } catch { head = false; }
  }
  $("photoLabel").classList.toggle("hidden", !head);
});

$("photo").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  stop();
  status("Reading photo...");
  try {
    const text = await decode(file);
    if (!text) throw new Error("none");
    open(text);
  } catch {
    status("No barcode found in that photo. Take it closer and straight-on, or type the code.");
  }
};

// ---------- typed code ----------
$("manual").onsubmit = (e) => { e.preventDefault(); open($("code").value); };

if (!Z) status("Scanner failed to load. Check your internet connection, or type the code below.");
