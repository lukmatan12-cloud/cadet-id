// ===== EDIT THIS FILE =====

// 1) Paste your Firebase web app config here (Firebase console > Project settings > Your apps)
export const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  appId: "PASTE_APP_ID",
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
};

// Officer usernames are turned into logins like "sgt.mensah@officers.cuac".
// The domain doesn't need to exist. Don't change it after officers are added.
export const LOGIN_DOMAIN = "officers.cuac";
