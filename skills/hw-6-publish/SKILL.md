---
name: hw-6-publish
description: H&W publisher for the Chromebook (Claude in Chrome + the Google Drive connector). Each morning, uses the Google Drive connector to find today's folder (H&W Daily/<date>) and schedule, and schedules every video on the H&W TikTok account in TikTok Studio with its exact caption, AI-generated label on and UK post time - attaching each video directly from Drive (no file picker). YouTube Shorts once connected. Use for "post today's H&W videos".
---

# Skill 6: Publish (runs in Claude in Chrome on the Chromebook)

Account rule: **only the H&W TikTok account** (later, the H&W YouTube channel). If any other account is signed in, stop and say so. Never touch Gaffer Price. Never use Metricool or Canva.

## A. Get today's files with the Google Drive connector (already connected in claude.ai)
Use the **Google Drive connector tools** in this chat. Do not use the Drive website and do not sign up for anything.
1. Search Drive for the folder named today's date (YYYY-MM-DD) inside **H&W Daily** (folder id `1LFvnN9wd4zK0n5BuyuSDpDOY3KlwqEm8`).
2. List its files and read `schedule_final.json` (or `schedule.json`) with the connector. That gives the posting list: n, file, `drive_id`, caption, `post_uk`. If a `drive_id` is missing, find it by file name in the folder listing.
3. Optional local copy: open the folder link in Chrome and choose ⋮ → Download. It isn't needed for posting.

## B. Let TikTok's page pull each video from your Drive
The connector reads files for Claude, but it can't hand a video to TikTok's upload page; the page has to fetch the video itself. The snippet below fetches the file from Google's Drive servers. Method 1 tries the Google login already in this browser; on TikTok Studio this is usually blocked (`FETCH_BLOCKED`), so go straight to method 2 if it fails once.
- **Method 1 (default):** browser Google login. Leave the snippet's third value empty.
- **Method 2 (use this if method 1 returns `FETCH_BLOCKED` or `FETCH_HTTP_4xx`; TikTok's page only allows `www.googleapis.com`):** a 1-hour read-only access token. The owner gets it and puts it into the TikTok tab themselves, so it never goes into the chat.
  1. In a new tab open https://developers.google.com/oauthplayground. Ignore or close any "Google Developer Program" sign-up banner.
  2. Step 1: in the box "Input your own scopes" type `https://www.googleapis.com/auth/drive.readonly`, click **Authorize APIs** and sign in with the Google account that owns H&W Daily.
  3. Step 2: click **Exchange authorization code for tokens**, then copy the **Access token** (starts `ya29.`).
  4. Go to the TikTok Studio upload tab, press **Ctrl+Shift+J** (Console). If Chrome asks, type `allow pasting` and press Enter first.
  5. Type `sessionStorage.hw_token='` then paste the token, then type `'` and press Enter. Close the console.
  6. Tell Claude "token is in the tab". Claude leaves the snippet's third value empty; the snippet reads the token from the tab.
  7. Never paste the token into chat or files. It expires after 1 hour: if the snippet says `token expired`, repeat steps 1-6.

## C. Upload and schedule each video in TikTok Studio (https://www.tiktok.com/tiktokstudio/upload)
For each video, in order, run this in the upload page with the JavaScript tool. Put in the `drive_id` and the file name. Leave the third value empty (method 1, or method 2 with the token already put in the tab).
```js
(async (id, name, token) => {
  token = token || sessionStorage.getItem('hw_token') || '';
  let blob;
  try {
    const r = token
      ? await fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Authorization: 'Bearer ' + token } })
      : await fetch('https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t', { credentials: 'include' });
    if (!r.ok) return 'FETCH_HTTP_' + r.status + (token && r.status === 401 ? ' (token expired - get a new one)' : '');
    blob = await r.blob();
    if (blob.size < 100000 || !/video|octet/.test(blob.type)) return 'NOT_A_VIDEO (' + blob.type + ', ' + blob.size + ' bytes) - switch to method 2';
  } catch (e) { return 'FETCH_BLOCKED: ' + e.message + (token ? ' (token method)' : ' (method 1 - switch to method 2)'); }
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
})('DRIVE_ID', 'FILE_NAME.mp4', '' /* method 2: put the access token here */)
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
With the **Google Drive connector**, create `publish_DATE.json` in **H&W Analytics** (folder id `1odfGFTn9Aic08K2TkA7VG1ofj29M4v2g`). Record which method worked:
`{"date":…,"results":[{"n":1,"file":…,"status":"scheduled|failed","post_uk":…,"error":"…"}],"warnings":[…],"method":"cookie|token"}`

## YouTube Shorts (when the H&W channel exists and is connected)
- Do the same at https://studio.youtube.com → Create → Upload, using the same snippet. Title = the first line of the caption (under 100 characters), plus `#Shorts`.
- Set Audience → **No, it's not made for kids**.
- Set **Altered or synthetic content → Yes**.
- Schedule it 30 minutes after the TikTok slot.
