---
name: hw-6-publish
description: H&W publisher for the Chromebook (Claude in Chrome + the Google Drive connector). Each day, finds the day's folder (H&W Daily/<date>) and schedule with the Drive connector, skips anything already posted or scheduled, and schedules every remaining video on the H&W TikTok account in TikTok Studio with its exact caption, AI-generated label on and UK post time - attaching each video directly from Drive with the saved Drive key (no file picker, no daily token). YouTube Shorts once connected. Use for "post today's H&W videos".
---

# Skill 6: Publish (runs in Claude in Chrome on the Chromebook)

The owner starts it with one message in the Claude in Chrome side panel: **"post today's H&W videos"** (optionally "for <date>" or "only videos 3–7"). After that it runs without questions unless a stop rule below fires.

Account rule: **only the H&W TikTok account, username `hw4213`** (later, the H&W YouTube channel). Never touch Gaffer Price. Never use Metricool or Canva.

## 0. One-time set-up (owner, once): the Drive key
The TikTok page fetches each video straight from Drive using a Google API key saved in the browser. It lasts until the owner deletes it, so there is no daily token.

1. Open https://console.cloud.google.com and sign in with the Google account that owns **H&W Daily**. Accept the terms if asked (no billing or card is needed).
2. Top bar → project picker → **New project** → name it `hw-publisher` → **Create**, and make sure it's selected.
3. Open https://console.cloud.google.com/apis/library/drive.googleapis.com → **Enable**.
4. Open https://console.cloud.google.com/apis/credentials → **+ Create credentials → API key**. Copy the key (starts `AIza`).
5. On that key click **Edit API key**:
   - **API restrictions → Restrict key → Google Drive API** only.
   - **Application restrictions → Websites**, add `https://www.tiktok.com/*`.
   - **Save**.
   - If uploads later fail with `FETCH_HTTP_403` and everything is shared correctly, TikTok may be hiding the site address. Set Application restrictions back to **None**, but keep the Drive-API-only restriction.
6. Open https://www.tiktok.com/tiktokstudio/upload, press **Ctrl+Shift+J** (Console). If Chrome asks, type `allow pasting` and press Enter.
7. Type `localStorage.hw_key='`, paste the key, type `'`, press Enter. Check it with `localStorage.hw_key.slice(0,4)`: it should print `'AIza'`. Close the console.
8. Never paste the key into chat, Drive files or GitHub.

The key can only read files shared as **"Anyone with the link – Viewer"**. Skill 5 shares each day folder that way. If a day wasn't shared, step A.4 fixes it.

If the key is ever lost (new Chromebook, cleared site data), step C.0 notices and asks the owner to repeat steps 6–7. The old **1-hour token** (`sessionStorage.hw_token`, from https://developers.google.com/oauthplayground with scope `https://www.googleapis.com/auth/drive.readonly`) still works as a fallback for one day.

## A. Get the day's files with the Google Drive connector
Use the **Google Drive connector tools**. Do not use the Drive website and do not sign up for anything.
1. Work out the **day folder**: by default the folder in **H&W Daily** (`1LFvnN9wd4zK0n5BuyuSDpDOY3KlwqEm8`) named today's date (YYYY-MM-DD). If the owner names a date, use that one. If today's folder doesn't exist, use the newest folder that has no `publish_<folder date>.json` in H&W Analytics yet, and say which one.
2. Read the schedule with `download_file_content` (not `read_file_content`, which garbles emoji) and parse it as UTF-8 JSON. Use the **first that exists**: `schedule_final.json`, then `schedule.json`. Any other schedule file (for example `schedule_today.json`) is used only if the owner names it.
3. Each entry gives `n`, `file`, `drive_id`, `caption`, `post_uk`. **`post_uk` is the exact UK date and time to schedule**, whatever the folder date. If a `drive_id` is missing, find it by file name in the folder listing.
4. **Sharing:** with `get_file_permissions`, check the day folder. If it isn't shared as anyone-with-link reader, share it that way with `share_file` (videos are going public anyway).
5. **Time check:** TikTok needs a slot at least about 15 minutes ahead (and no more than 10 days). Any `post_uk` that is in the past or within 15 minutes is **not** posted immediately. Move it to the next free 5-minute slot that keeps the schedule's order and its gaps as far as possible, and record the change in `warnings`. Never choose "Post now".

## B. Duplicate guard (do this before any upload)
1. Read `publish_<folder date>.json` in **H&W Analytics** (`1odfGFTn9Aic08K2TkA7VG1ofj29M4v2g`) if it exists. Every entry marked `scheduled` or `already_posted` is skipped.
2. Open https://www.tiktok.com/tiktokstudio/content and scroll until posts older than 3 days show. Run with the JavaScript tool (await the result):
   ```js
   const L = document.body.innerText.split('\n'); const out = [];
   L.forEach((l, i) => { if (/^\d+ [A-Z][a-z]{2},/.test(l)) out.push(l + ' | ' + (L[i-1] || '').slice(0, 60)); });
   out.join('\n')
   ```
   Lines ending `London` with a clock badge are **scheduled**; others are **posted**.
3. Match each schedule entry against that list by the start of its caption: the words before the first emoji, lower-cased, punctuation and spaces removed (for example `the52weekchallenge`). Any match from the last 3 days counts, even with a different caption. Skip those entries and mark them `already_posted` (with the time seen).
4. Tell the owner in one line what will be scheduled and what is skipped. Then carry on without waiting.

## C. Upload and schedule each remaining video (https://www.tiktok.com/tiktokstudio/upload)
**0. Account and key check (once per run)**, on the upload page:
```js
const a = await fetch('/passport/web/account/info/', { credentials: 'include' }).then(r => r.json());
({ user: a?.data?.username, key: !!localStorage.getItem('hw_key'), token: !!sessionStorage.getItem('hw_token') })
```
- `user` must be `hw4213`. Otherwise stop and say which account is signed in.
- If `key` and `token` are both false, stop and ask the owner to do set-up steps 6–7, then reply "key is in".

**1. Attach the video.** Each time the upload page loads, run this with the JavaScript tool, with `await` in front as shown; without it the tool returns `{}`. Put in the `drive_id` and file name:
```js
const hwRes = await (async (id, name) => {
  const key = localStorage.getItem('hw_key') || '';
  const token = sessionStorage.getItem('hw_token') || '';
  if (!key && !token) return 'NO_KEY';
  let blob;
  try {
    const url = 'https://www.googleapis.com/drive/v3/files/' + id + '?alt=media' + (key ? '&key=' + encodeURIComponent(key) : '');
    const r = await fetch(url, key ? {} : { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) return 'FETCH_HTTP_' + r.status + (r.status === 403 || r.status === 404 ? ' (file not shared by link, or key restricted wrongly)' : r.status === 401 ? ' (token expired)' : '');
    blob = await r.blob();
    if (blob.size < 100000 || !/video|octet/.test(blob.type)) return 'NOT_A_VIDEO (' + blob.type + ', ' + blob.size + ' bytes)';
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
})('DRIVE_ID', 'FILE_NAME.mp4');
hwRes
```
If the result is `FETCH_HTTP_403`/`404`, do step A.4 for that file and retry once.

**2. Caption.** Wait about 10 s, screenshot to confirm "Uploaded". Click the Description box, **Ctrl+A**, **Delete**, type the exact caption **plus one trailing space**, then press **Backspace** once. The trailing space stops the last hashtag's suggestion list from grabbing the text. Click an empty area to close any suggestion list. Read it back with `document.querySelector('[contenteditable=true]').innerText`, which must equal the caption exactly.

**3. Schedule time.** Scroll to **Settings → When to post**, choose **Schedule**. The date box defaults to today; change it only if `post_uk` is another day. Click the **time** box. It opens two wheels (hour | minute, in 5-minute steps), and clicking a number selects it and re-centres that wheel. Click the minute first, then the hour. If the number you need isn't visible, click the nearest visible one in that direction and look again. Check the box shows the exact `HH:MM`, and that the time zone box shows **(GMT+0) Local Time** in winter (GMT+1 in summer). Click outside to close.

**4. Settings.** **Who can see this post: Everyone.** Click **Show more**: **AI-generated content ON**, **Disclose post content OFF**, Audience control off. Leave Comment and Reuse ticked.

**5. Content check.** Scroll to **Checks**. If **Content check lite** says "No issues found", go on. If it still says "Checking in progress" after **2 minutes**, switch Content check lite **off** for this post and note it in `warnings`. If it reports an issue, don't schedule: record the issue text and move to the next video.

**6. Schedule.** Read back caption, time and the Schedule radio once more:
```js
({ cap: document.querySelector('[contenteditable=true]')?.innerText, sched: document.querySelector('input[value=schedule]')?.checked, time: (document.body.innerText.match(/\d{1,2} [A-Z][a-z]{2} \d{4}\s*\n?\s*\d{2}:\d{2}/) || [''])[0] })
```
Then click **Schedule**. **If a dialog offers "Post now" (or anything that posts immediately), click Cancel**, switch the content check off, and click Schedule again.

**7. Confirm.** TikTok opens Posts. The video must show with a clock badge at its `post_uk` time (re-run the list snippet from B.2 if needed) before you start the next one.

**Stop rules**
- An attach result other than `ATTACHED`: retry once. If it fails again, record the exact text, skip that video, carry on with the rest.
- `NO_KEY`, a wrong account, a TikTok limit/ban/verification warning, or a CAPTCHA: stop the whole run and tell the owner.
- Never delete a post unless the owner asks in chat. If you created a duplicate, stop and ask.

Note for the owner: in your own profile grid TikTok shows scheduled posts with a clock badge. They aren't public until their time.

## D. Report back (needed by skills 7 and 8)
With the **Google Drive connector**, create `publish_<folder date>.json` in **H&W Analytics**. If it already exists, add to it with `update_file` instead of making a second file:
`{"date":"<folder date>","results":[{"n":1,"file":…,"status":"scheduled|already_posted|failed","post_uk":"<time actually set>","error":"…"}],"warnings":[…],"method":"key|token"}`

Then give the owner a short table: time → video, plus anything skipped or failed.

## YouTube Shorts (when the H&W channel exists and is connected)
- Do the same at https://studio.youtube.com → Create → Upload, using the same attach snippet. Title = the first line of the caption (under 100 characters), plus `#Shorts`.
- Set Audience → **No, it's not made for kids**.
- Set **Altered or synthetic content → Yes**.
- Schedule it 30 minutes after the TikTok slot.
