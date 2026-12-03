---
name: hw-6-publish
description: H&W publisher for the Chromebook (Claude in Chrome). Each morning, finds today's folder in Google Drive (H&W Daily/<date>), downloads the zip to the Chromebook, and schedules every video on the H&W TikTok account in TikTok Studio with its exact caption, AI-generated label on and UK post time - attaching each video directly from Drive (no file picker). YouTube Shorts once connected. Use for "post today's H&W videos".
---

# Skill 6: Publish (runs in Claude in Chrome on the Chromebook)

Account rule: **only the H&W TikTok account** (later, the H&W YouTube channel). If any other account is signed in, stop and say so. Never touch Gaffer Price. Never use Metricool or Canva.

## A. Get today's files
1. Open Google Drive → H&W Studio → **H&W Daily** → today's date folder.
2. Download the folder (⋮ → Download) to the Chromebook's Downloads folder. This is the local copy and archive.
3. Open `schedule_final.json` (or `schedule.json`) and read the posting list: n, file, `drive_id`, caption, `post_uk`.

## B. Get a 1-hour Google access pass (read-only, your own account)
Claude in Chrome can't use the "Open file" window, so videos are attached straight from Drive using a short-lived token. Drive's API site is one of the sites TikTok's page allows.
1. Go to https://developers.google.com/oauthplayground. In Step 1, type the scope `https://www.googleapis.com/auth/drive.readonly`, then click **Authorize APIs**.
2. Choose the H&W owner's Google account and allow access. This uses Google's own playground, with read-only access, and the pass expires in 1 hour.
3. In Step 2, click **Exchange authorization code for tokens**, then copy the **Access token**.
   - Use it only inside the snippet below.
   - Never paste it into chat, notes or files.
   - Get a fresh one if an hour passes.

## C. Upload and schedule each video in TikTok Studio (https://www.tiktok.com/tiktokstudio/upload)
For each video, in order, run this in the upload page with the JavaScript tool. Put in the `drive_id`, the file name and the token:
```js
(async (id, name, token) => {
  let blob;
  try {
    const r = await fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) return 'FETCH_HTTP_' + r.status + (r.status === 401 ? ' (token expired - get a new one)' : '');
    blob = await r.blob();
  } catch (e) { return 'FETCH_BLOCKED: ' + e.message; }
  const file = new File([blob], name, { type: 'video/mp4', lastModified: Date.now() });
  const docs = [document];
  document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) {} });
  for (const d of docs) {
    const input = d.querySelector('input[type=file][accept*="video"]') || d.querySelector('input[type=file]');
    if (!input) continue;
    const dt = new DataTransfer(); dt.items.add(file);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files').set.call(input, dt.files);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const zone = input.closest('[class*="upload"]') || input.parentElement;
    for (const t of ['dragenter', 'dragover', 'drop']) { const x = new DataTransfer(); x.items.add(file); zone.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: x })); }
    return 'ATTACHED ' + name + ' (' + blob.size + ' bytes)';
  }
  return 'NO_FILE_INPUT';
})('DRIVE_ID', 'FILE_NAME.mp4', 'ACCESS_TOKEN')
```
Then, for each video:
1. Wait about 10 seconds and take a screenshot to confirm the video is processing.
2. Paste the **exact caption**.
3. Under **Show more**, set **AI-generated content ON**, leave **Commercial content disclosure OFF**, and set **Who can watch: Everyone**.
4. Choose **Schedule** and set the `post_uk` date and time. Then click **Schedule**.
5. Confirm the video is listed under **Posts → Scheduled** before the next one.

If the snippet returns anything other than `ATTACHED`:
- Retry once.
- If it fails again, stop and record the exact text.
- Don't retry in a loop.

If TikTok shows a limit or warning, stop and record it.

## D. Report back (needed by skills 7 and 8)
Create `publish_DATE.json` in Google Drive → H&W Studio → **H&W Analytics**:
`{"date":…,"results":[{"n":1,"file":…,"status":"scheduled|failed","post_uk":…,"error":"…"}],"warnings":[…]}`

## YouTube Shorts (when the H&W channel exists and is connected)
- Do the same at https://studio.youtube.com → Create → Upload, using the same snippet. Title = the first line of the caption (under 100 characters), plus `#Shorts`.
- Set Audience → **No, it's not made for kids**.
- Set **Altered or synthetic content → Yes**.
- Schedule it 30 minutes after the TikTok slot.
