# Deploying PRICELY

Canonical URL: https://pricely-git-main-mostafa-9a1e.vercel.app
Repo: github.com/MostfaKasemMK/pricely (public, contains ONLY the built index.html)
Vercel project "pricely" in Mostafa's Hobby account auto-deploys every push to main.

## Steps
1. `npm run build:single` -> `dist-single/index.html`
2. Copy to a FRESH path: `mkdir -p deploy && cp dist-single/index.html deploy/index.html`
   (the cloud-browser staging cache is keyed by path; a stale copy causes a ShortRead error)
3. Upload to https://github.com/MostfaKasemMK/pricely/upload/main in a cloud browser session
   that has NOT uploaded index.html before this session (config-b works).
   Reveal the hidden input first:
   `document.querySelector('input[type=file]').style.display='block'`
   then `tools cloud_browser upload-file --ref <ref of "Choose your files"> --file-path /workspace/pricely/deploy/index.html`
4. Wait until the page text no longer says "Uploading 1 of 1 files" (about 10s), THEN fill
   "Commit summary" and click "Commit changes". Committing early gives HTTP 400.
5. Verify: `curl -s -o /dev/null -w '%{size_download}' <url>?cb=$(date +%s)` matches the build size.

## Gotchas
- GitHub's upload page keeps a per-session manifest: re-uploading index.html in the same browser
  session stages it as "index (2).html", "index (3).html" ... which does NOT replace index.html.
  Use a fresh browser config (or accept the rename), and check the staged filename before committing.
- Deleting index.html to force a clean upload leaves the site 404 until the next commit lands.
