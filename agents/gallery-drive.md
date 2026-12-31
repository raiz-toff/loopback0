# Adding photos to `/gallery` via a Private Google Drive Folder

How `/gallery` loads photographs at runtime from a **Restricted (Private)** Google Drive folder so:
1. Dropping photos into Drive from your phone or desktop updates `/gallery` in ~60 seconds with **zero site rebuilds**.
2. **Works with `iam.disableServiceAccountKeyCreation` enforced** (uses a keyless read-only OAuth 2.0 Refresh Token — no Service Account JSON key required).
3. **Your Gmail address and raw Google Drive file IDs are 100% invisible** — the folder stays `Restricted` (you don't even have to share it with anyone), `owners` is never queried, every Drive file ID is HMAC-hashed on the server (`p_<16-hex>`), and Google's resized image stream strips raw GPS EXIF coordinates from served bytes.

## The owner's choices

| Date | Choice |
| --- | --- |
| 2026-12-30 | Strip all Instagram/social-feed chrome (`avatar`, `#hashtags`, YouTube blur glow) from `/gallery` and present an uncropped photographer masonry contact sheet + pure-darkroom EXIF & filmstrip lightbox inside the locked pure-neutral `base-mira` design system. |
| 2026-12-30 | Keep the Google Drive gallery folder **Restricted (Private)** and authenticate on the server with a keyless read-only OAuth 2.0 refresh token (`drive.readonly`) + server-hashed opaque photo IDs (`p_...`) so the owner's Gmail address and Drive IDs can never be discovered. |

## One-time keyless setup (3 minutes, $0/month, no Service Account key needed)

### Step 1 — Enable Google Drive API & OAuth Client in Google Cloud
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Library** → search **Google Drive API** → click **Enable**.
2. Go to **Google Auth Platform / OAuth consent screen**:
   - Fill App name (`Portfolio Gallery`) and contact email.
   - **Important so your token never expires after 7 days:**
     - If your Gallery folder lives in the **same Workspace org**, pick **Internal**.
     - If your Gallery folder lives in your **personal `@gmail.com` Drive**, pick **External** and under **Audience / Publishing status** click **Publish App** (*In production*). Because only you will authorize your own account (`drive.readonly`) and no public users ever see this OAuth client, you do **not** need to submit for Google app verification — clicking *"Advanced → Go to Portfolio Gallery"* once during your own login gives you a permanent non-expiring refresh token.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs: add `http://localhost:3456/callback`
   - Click **Create** and copy the **Client ID** and **Client secret**.

### Step 2 — Generate your Refresh Token in 1 command
Run the local helper script from this repo:

```bash
npm run gallery:auth
```

Paste your Client ID and Client secret, click the printed link, sign in with the Google account that owns your `Gallery` folder, and approve read-only Drive access. The terminal prints your exact environment variables:

```bash
GALLERY_DRIVE_FOLDER_ID=https://drive.google.com/drive/folders/YOUR_FOLDER_ID
GOOGLE_DRIVE_CLIENT_ID=...
GOOGLE_DRIVE_CLIENT_SECRET=...
GOOGLE_DRIVE_REFRESH_TOKEN=...
```

Add those 4 variables to `.env.local` and **Vercel → Project Settings → Environment Variables**. Your Drive folder stays **100% Restricted (Private — shared with nobody)**.

## Daily workflow (no rebuilds)

- **Add photos:** Drag `.jpg`, `.jpeg`, `.png`, `.webp`, or `.avif` photos straight into your private Google Drive folder from your laptop or Google Drive phone app.
- **Create category tabs:** Create subfolders inside the Drive folder (e.g., `01 Nepal`, `02 Bikes`, `03 Toronto`, `04 Nature`). Leading sort numbers like `01 ` are stripped automatically, and each subfolder becomes a filter tab on `/gallery`.
- **Automatic EXIF:** Camera model, lens, focal length, aperture, shutter speed, ISO, and dimensions are read automatically.
- **Optional caption & location:** Right-click any photo in Google Drive → **File information → Details → Description**:
  - Whenever a photo has a **Description** note, the masonry **Grid** automatically renders that note right underneath the print in `Caveat` handwriting with an upward-pointing `HandwrittenArrow` (photos without a Description stay clean, unannotated prints).
  - `Early morning stillness in Patan | Kathmandu, Nepal` → sets both **caption** (shown with the arrow under the grid tile and in the darkroom viewer) and **location** (and pins it on the **Map** view automatically if the photo had no EXIF GPS).
  - `Ridge stop | Dhulikhel @ 27.6253, 85.5428` → sets caption, location label, and exact custom coordinates.
  - `Early morning stillness in Patan` → sets caption only.
- **Interactive Map (`Grid | Map`) & `#nogps` privacy flag:**
  - Any phone or camera original with embedded EXIF GPS (`imageMediaMetadata.location`) pins at its exact GPS coordinates automatically.
  - For older/exported photos whose EXIF GPS was stripped, write `| Place Name` (or `| lat, lng`) on the photo's Description — or set a Description on an entire **subfolder** (e.g. `Kathmandu Valley, Nepal` on `01 Nepal`) to give non-GPS photos in that subfolder a default region pin.
  - Add `#nogps` anywhere in a photo's (or folder's) Description to suppress its GPS coordinates and omit it from the Map view (`#nogps` is stripped automatically from the displayed caption).

## Cache & fallback

- `/gallery` revalidates every **60 seconds** (`GALLERY_CACHE_TAG = "gallery"`), or immediately via `POST /api/gallery/revalidate` (with optional `x-gallery-secret: $GALLERY_REVALIDATE_SECRET`).
- When `GALLERY_DRIVE_FOLDER_ID` is unset (or `GALLERY_USE_LOCAL=true`), `/gallery` falls back cleanly to `src/lib/gallery/seed.ts`.
