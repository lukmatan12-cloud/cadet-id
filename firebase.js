import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig, LOGIN_DOMAIN } from "./config.js";

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// "sgt.mensah" -> "sgt.mensah@officers.cuac"; a full email is left as-is
export const toLogin = (u) => {
  const v = u.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${LOGIN_DOMAIN}`;
};
export const toUsername = (email) => (email || "").replace("@" + LOGIN_DOMAIN, "");

export const STATUS = {
  active: { label: "ACTIVE", note: "Valid cadet card" },
  suspended: { label: "SUSPENDED", note: "This cadet is currently suspended" },
  expired: { label: "EXPIRED", note: "This card is no longer valid" },
};
