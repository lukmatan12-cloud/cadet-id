# Central University Army Cadet ID System

The printed card shows only school details and a barcode (Code 128). The
barcode holds a 10-character card code. Scanning it on the site's scanner page
(`scan.html`) opens `verify.html`, which loads the cadet's current details live.
Admins edit details in `admin.html`; the code on the card never changes.

- Scanner: https://lukmatan12-cloud.github.io/cadet-id/scan.html
- Admin: https://lukmatan12-cloud.github.io/cadet-id/admin.html

## Files

| File | Purpose |
|---|---|
| `scan.html` / `scan.js` | Phone scanner: camera, photo, or typed code |
| `verify.html` / `verify.js` | Public cadet page the scanner opens |
| `admin.html` / `admin.js` | Login, add/edit cadets, officers, print cards |
| `card.js` | Card design + barcode generation |
| `config.js` | **Edit this:** Firebase keys and school details |
| `firestore.rules` | Database security rules |
| `logo.jpg` | Cadet crest |

## Setup (about 15 minutes, free)

### 1. Create the Firebase project
1. Go to https://console.firebase.google.com and click **Create a project**.
2. In the project, click the **</>** (Web) icon to add a web app. Skip hosting.
3. Copy the `firebaseConfig` values into `config.js`.

### 2. Turn on login
1. **Build > Authentication > Get started > Sign-in method**: enable **Email/Password**.
2. **Users** tab > **Add user** to create YOUR head-admin login:
   - Email: `yourname@officers.cuac` (e.g. `lamaril@officers.cuac`). The domain
     doesn't need to exist; it's how usernames are stored.
   - Password: your choice (6+ characters).
3. Copy your **User UID** from the users list.

### 3. Create the database
1. **Build > Firestore Database > Create database**, choose **production mode**
   and a nearby location.
2. Open the **Rules** tab, replace everything with the contents of
   `firestore.rules`, click **Publish**.

### 4. Make yourself head admin (one time only)
1. In Firestore **Data**, click **Start collection**, ID: `admins`.
2. Document ID: paste your UID. Add two string fields:
   - `role` = `head`
   - `username` = `lamaril` (your username, without the @ part)
3. Save. You never need the Firebase console for officers again.

### 5. Put the site online (GitHub Pages)
1. In this repo: **Settings > Pages**: Source = **Deploy from a branch**, branch `main`, folder `/ (root)`.
2. The site will be at `https://lukmatan12-cloud.github.io/cadet-id/`.
3. Back in Firebase: **Authentication > Settings > Authorized domains > Add domain**:
   `lukmatan12-cloud.github.io`.

### 6. Use it
1. Open the admin page and log in with your username (e.g. `lamaril`) and password.
2. **Officers** tab (only you see it): type a username and password, click
   **Add officer**, and give those details to the officer. They log in on the
   same page and can manage cadets, but can't see the Officers tab.
   **Remove** ends an officer's access immediately.
3. **Cadets** tab: **+ Add cadet**, fill in details, upload a photo, Save.
4. Tick cadets and click **Print selected cards** (A4, 10 cards per page,
   true ID size). In the print dialog set **Scale 100%** and turn on
   **Background graphics**.
5. On a phone, open the scanner page, tap **Start camera** and scan a printed
   card to confirm it opens the right cadet. Tip: in the phone browser menu
   choose **Add to Home screen** so the scanner opens like an app.

## Important

- **Passwords:** anyone logged in can change their own password with the
  **Change password** button. Ask officers to change the one you gave them.
- **An officer forgot their password?** You can't see or reset it. Remove them
  and add them again under a new username (e.g. `sgt.mensah2`). A removed
  username can't be reused.
- **You forgot your own password?** Password-reset emails can't work (the login
  email is not real). In the Firebase console delete your user under
  Authentication > Users, create a new one, and repeat setup step 4 with the
  new UID.
- **How phones read the barcode:** a phone's normal camera app does not open
  barcodes, so use the site's scanner page (works on Android and iPhone, no
  install). Third-party barcode apps will only show the code text, which you
  can type into the scanner page.
- **Can't scan?** Each card prints its code under the barcode; type it into
  the box on the scanner page. Moving the site later is safe: the card holds
  only the code, not a web address.
- **To block a lost or revoked card**, set status to **Suspended** or
  **Expired**. Deleting the cadet also works, but loses the record.
- Emergency contact details are visible to **anyone** who scans the card.
  Leave those fields blank for cadets who don't want that.
- Each card uses a random code (not the cadet number), so people can't guess
  other cadets' pages.
- Print with a laser printer or good inkjet at 100% scale. A blurry or
  shrunken barcode is the main cause of failed scans.

## Testing on your own computer

ES modules don't run from a double-clicked file. In this folder run:

```
python -m http.server 8000
```

then open http://localhost:8000/admin.html (localhost is allowed by Firebase
by default). The phone camera only works on the live https site, not on
localhost from another device.
