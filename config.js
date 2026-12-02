// ===== EDIT THIS FILE =====

// 1) Firebase web app config (Firebase console > Project settings > Your apps)
export const firebaseConfig = {
  apiKey: "AIzaSyBVl_I3H2rlm2SR0r-Xhxj0QH2F_9zO8oE",
  authDomain: "cucadets.firebaseapp.com",
  projectId: "cucadets",
  storageBucket: "cucadets.firebasestorage.app",
  messagingSenderId: "1038698160866",
  appId: "1:1038698160866:web:bfe7c6b84a53c651f474bb",
};

// 2) School details shown on the card and the scan page
export const school = {
  name: "Central University",
  unit: "Army Cadet",
  motto: "Discipline and Loyalty",
  slogan: "Forward Ever, Backwards Never",
  details: [
    "Miotso, Greater Accra, Ghana",
    "This card remains property of the unit",
  ],
  logo: "logo.jpg",
  endorserTitle: "Master in Command (MIC)",
};

// Officer usernames are turned into logins like "sgt.mensah@officers.cuac".
// The domain doesn't need to exist. Don't change it after officers are added.
export const LOGIN_DOMAIN = "officers.cuac";

// The page every card's QR code opens. Printed into each QR, so keep this
// address working for as long as the cards are in use.
export const VERIFY_URL = "https://cucadet.pages.dev/verify.html";

// Cadet ID numbers look like CUAC-2026-0001 (prefix, year registered, number)
export const ID_PREFIX = "CUAC";
