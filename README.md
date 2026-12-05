# Zawleeya Wedding Invitation

React + Vite wedding invitation with a server-validated Google OAuth Master area, Upstash Redis whitelist, and persistent YouTube music presets.

## Requirements
- Node.js 20+
- Google Cloud OAuth 2.0 Web Client
- Upstash Redis REST database

## Local setup
1. Install dependencies: `npm install` (the project uses `package.json`; the old Bun lockfile was removed so new dependencies resolve consistently).
2. Copy `.env.example` to `.env` and fill the values below.
3. Set Google OAuth Authorized redirect URI to `http://localhost:3000/api/auth/callback`.
4. Run `npm run dev` (Vite frontend on port 3000, API on port 3001).
5. Open `http://localhost:3000`. Guests see only the invitation; open `http://localhost:3000/?mode=master` to reach the Master login. The query parameter does not grant access.

## Environment variables
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google OAuth credentials.
- `SESSION_SECRET`: random secret, minimum 32 characters.
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`: Upstash Redis REST credentials.
- `MASTER_EMAILS`: optional comma-separated initial whitelist; copied to Redis only if the Redis whitelist is empty. Use a placeholder locally and replace it with the intended Master email before production.
- `APP_URL`: application origin without trailing slash.
- `API_PORT`: optional local API port (default 3001).
- `BLOB_READ_WRITE_TOKEN`: Vercel Blob read-write token. Required for guest photo uploads and Master photo deletion; keep server-side only.

## Whitelist management
The first successful server initialization seeds `wedding:master-whitelist` in Redis from `MASTER_EMAILS` only when that set is empty. After logging in, the Master can use the authenticated endpoints `/api/master/whitelist` (GET), `/api/master/whitelist` (POST `{ "email": "person@example.com" }`) and `/api/master/whitelist/:email` (DELETE). The currently logged-in Master cannot remove their own email. Do not expose Redis tokens or session secrets in client-side variables.

## YouTube presets
In Master Dashboard > Music, paste a YouTube video URL. The server validates the URL, fetches the title and channel name through YouTube oEmbed, then stores the preset in Redis. Presets are listed publicly for the invitation player; create/delete actions require a valid Master session. YouTube playback is subject to the video's embed permissions and YouTube/browser policies.

## Deploy to Vercel
1. Push this project to a new GitHub repository. Do not commit `.env`.
2. Import the repository in Vercel; framework should be detected as Vite.
3. Add all production environment variables from `.env.example` in Vercel Project Settings > Environment Variables. Set `APP_URL` to the production origin, for example `https://your-project.vercel.app`.
4. In Google Cloud Console, add `https://your-project.vercel.app/api/auth/callback` as an Authorized redirect URI. Also add the local redirect URI for local development.
5. Deploy. Verify a non-whitelisted Google account is rejected and the approved account can access Master.

## Security notes
- The frontend never treats `?mode=master` as authentication. The API validates the signed, HttpOnly session cookie and re-checks the Redis whitelist on each Master request.
- This update protects the Master interface and its APIs. Existing invitation content and RSVP/config state still use the app's original localStorage storage model; those settings are browser-local and are not automatically synchronized across guests/devices. Move wedding content and RSVP persistence to Redis in a separate follow-up if you want all guests to see the same Master-edited content.
- Do not store secrets in `VITE_*` variables.

## Mode Lamaran Zaky & Aulia

Aplikasi ini dikonfigurasi untuk acara lamaran pada Minggu, 27 Desember 2026 di The Sunday Cafe Purwakarta. Master dapat membuat undangan individual dengan nama dan kuota orang. Setiap link memiliki token unik dan respons RSVP tersimpan di Upstash Redis.

Alur RSVP: tamu memilih Hadir atau Tidak Hadir. Jika Hadir, tamu wajib memilih satu dari enam menu untuk setiap orang sesuai kuota undangan. Master dapat memantau status dan pilihan konsumsi melalui tab RSVP.

Endpoint undangan menggunakan Redis yang sama dengan konfigurasi aplikasi:
- `POST /api/master/invitations` — membuat link undangan (Master only)
- `GET /api/master/invitations` — melihat daftar undangan dan pilihan menu (Master only)
- `GET /api/invitations/:token` — mengambil identitas dan kuota undangan
- `POST /api/invitations/:token/rsvp` — menyimpan konfirmasi dan pilihan menu

## Scroll reveal animations

Guest-facing sections now use Motion's viewport-based reveal transitions. Text blocks, profile cards, gallery images, event details, RSVP content, and the closing section fade in with a subtle upward movement as visitors scroll. Animations run once per element, use staggered delays for image grids, and retain the existing hover/lightbox interactions and responsive layouts.


## Capture Our Special Moments

The invitation page shows a QR code only after `/api/invitations/:token/moments-access` validates the invitation token in Redis. Visitors without a valid token see only the public All Moments link. Photo capture is available at `/moments/capture?invite=...`; the public gallery is `/moments`.

### Object storage setup
1. In the Vercel project, open Storage and create a **Public** Blob store so uploaded images can be displayed in the public gallery.
2. Create/attach a read-write Blob token and add it to Vercel Environment Variables as `BLOB_READ_WRITE_TOKEN` (Production and Preview as needed). For local development, add it to `.env`.
3. Redeploy after setting the variable. Do not expose it through any `VITE_` variable.
4. Camera photos are uploaded directly from the browser to Vercel Blob using the `@vercel/blob/client` flow, so the image bytes do not pass through the Vercel Function request-body limit. JPEG files up to 30 MB are accepted without resizing or recompression. Redis stores metadata, completed-upload counts, and short-lived upload reservations; each invitation token is limited to 10 completed or in-progress uploads. The public gallery is paginated by 40 records.

### New API endpoints
- `GET /api/invitations/:token/moments-access` — server-side invitation validation used for QR visibility.
- `GET /api/moments/access?invite=...` — validates capture access and returns remaining quota.
- `POST /api/moments/upload-token` — validates the invitation and issues a scoped Vercel Blob client-upload token; Blob completion is recorded in Redis.
- `GET /api/moments/upload-status?invite=...&uploadId=...` — checks completion status.
- `POST /api/moments/upload-cancel` — releases a short-lived reservation when a browser upload fails.
- `GET /api/moments?cursor=0&limit=40` — public paginated gallery; does not expose invitation tokens.
- `GET /api/master/moments` — Master-session protected photo listing.
- `DELETE /api/master/moments/:id` — Master-session protected deletion from Blob and Redis.

### Deployment
Add `BLOB_READ_WRITE_TOKEN` to Vercel Project Settings > Environment Variables, confirm `APP_URL` is the production origin, then redeploy. Camera access requires HTTPS (Vercel production URLs provide this). After deploy, test a valid invitation QR, invalid token, 10th/11th upload, public gallery, and Master deletion.
