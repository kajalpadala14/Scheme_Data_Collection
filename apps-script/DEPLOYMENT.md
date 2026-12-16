# Deploying the Google Apps Script Backend

The portal is pre-configured to work with both a **Google Apps Script Web App** (Google Sheets database + Google Drive file storage) and the **local Express server** (`/api/rpc`) for development.

## Steps to Deploy `Code.gs`

1. Open [script.google.com](https://script.google.com) and create a **New Project** named `ZP Dantewada Portal Backend`.
2. Replace the default `Code.gs` contents with [`apps-script/Code.gs`](./Code.gs).
3. Click **Deploy → New deployment**:
   - **Select type**: Web app
   - **Description**: Zila Panchayat Dantewada Portal API v1
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(authentication and RBAC are enforced by the portal's session token on every request)*
4. Authorize the requested Google Sheets and Google Drive permissions.
5. Copy the generated **Web app URL** (`https://script.google.com/macros/s/.../exec`).
6. Configure the URL in either:
   - `.env`: `VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec`
   - Or inside the portal under **Settings → Backend Connection (Apps Script URL)**.

On the first request, `Code.gs` automatically creates the `ZP_Dantewada_Portal_DB` Google Sheet with all 14 tabs and seeds the default Super Admin (`superadmin@dantewada.gov.in` / `Admin@123`), the 4 departments (`NRLM`, `PMAY`, `VVGRAMG`, `SBM`), and the 4 Dantewada blocks (`Dantewada`, `Geedam`, `Katekalyan`, `Kuakonda`).
