# H&W – TikTok upload guide (20 videos)

For the Claude session using Claude in Chrome on the H&W TikTok account.

## Where the files are
Every video is in this GitHub repo, with a direct link listed under each one below:
`https://raw.githubusercontent.com/courta41/hw-videos/main/videos/<health|wealth>/<file>.mp4`
(There's a backup copy in Google Drive → **H&W Studio**.)

## How to attach a video without the file picker
Claude in Chrome can't use the computer's "Open file" window. Instead, on the TikTok Studio upload page, run this in the page with the JavaScript tool, putting in the video's link and file name:

```js
(async (url, name) => {
  // 1. get the video (GitHub allows cross-site fetch)
  let blob;
  try { const r = await fetch(url); if (!r.ok) return 'FETCH_HTTP_' + r.status; blob = await r.blob(); }
  catch (e) { return 'FETCH_BLOCKED: ' + e.message; }
  const file = new File([blob], name, { type: 'video/mp4', lastModified: Date.now() });
  // 2. look in the page AND inside same-site iframes (TikTok Studio's uploader can sit in an iframe)
  const docs = [document];
  document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) {} });
  for (const d of docs) {
    const input = d.querySelector('input[type=file][accept*="video"]') || d.querySelector('input[type=file]');
    if (input) {
      const dt = new DataTransfer(); dt.items.add(file);
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files').set;
      setter.call(input, dt.files);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      // 3. also simulate a drag-and-drop onto the upload area
      const zone = input.closest('[class*="upload"]') || input.parentElement;
      for (const t of ['dragenter', 'dragover', 'drop']) {
        const dt2 = new DataTransfer(); dt2.items.add(file);
        zone.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt2 }));
      }
      return 'ATTACHED ' + name + ' (' + blob.size + ' bytes) in ' + (d === document ? 'page' : 'iframe');
    }
  }
  return 'NO_FILE_INPUT (frames checked: ' + docs.length + ')';
})('VIDEO_URL', 'FILE_NAME.mp4')
```

Report the exact text the snippet returns. If it says ATTACHED, wait about 10 seconds and take a screenshot to check the video is processing before you fill in the caption.

Wait until TikTok shows the video uploaded and the caption box appears, then carry on with step 2.
If it returns an error, or TikTok blocks the fetch (a CSP or "Failed to fetch" message), stop and ask the user to click **Select video** and pick the file themselves. Then carry on with steps 2–7.

## For EACH video, in TikTok Studio (tiktok.com/tiktokstudio/upload)
1. Attach the video using the script above, with that video's link.
2. Paste the **caption** exactly as written below, including emojis and hashtags.
3. Open **Show more / Advanced settings** and switch ON **"AI-generated content"**.
4. Leave **Commercial content / disclosure OFF**. These videos mention product *types* only, with no brand deals or links yet.
5. Set **Who can watch: Everyone**, with comments, Duet and Stitch ON.
6. Choose **Schedule** and set the date and time below (UK time). TikTok allows scheduling from 15 minutes to 10 days ahead. If a slot has already passed, use the next free slot that day, or the same time tomorrow.
7. Click **Schedule**. Confirm it appears under Posts → Scheduled before moving to the next video.

Do not post more than one video in the same 30-minute slot. If TikTok shows a limit or a warning, stop and report it rather than retrying.

## Schedule and captions

### 1. 07:00 – `h02_sunrise_alarm.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h02_sunrise_alarm.mp4
**Hook:** Dark mornings destroying you?
**Caption:**
```
Dark mornings hit different 🌅😴 What time does your alarm go off? 👇 #wintermornings #sleep #morningroutine #uk #wellness
```

### 2. 07:45 – `w01_coffee.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w01_coffee.mp4
**Hook:** Your coffee costs £1,300 a year
**Caption:**
```
A £5 coffee every workday = £1,300 a year ☕💸 Would you swap? 👇 #moneytips #savingmoney #budgeting #ukmoney #frugalliving
```

### 3. 08:30 – `h09_morning_light.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h09_morning_light.mp4
**Hook:** This costs £0 ☀️
**Caption:**
```
The free morning habit ☀️ Do you get outside before 10am? 👇 #morningroutine #sleep #bodyclock #healthyhabits #wellness
```

### 4. 09:15 – `w08_bottled_water.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w08_bottled_water.mp4
**Hook:** Bottled water = £365 a year
**Caption:**
```
Bottled water is costing you £365 a year 💧💸 Tap or bottle? 👇 #moneytips #savingmoney #hydration #budgeting #ukmoney
```

### 5. 10:00 – `h10_water_amount.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h10_water_amount.mp4
**Hook:** How much water? 💧
**Caption:**
```
How much water do you really need? 💧 How many glasses today? 👇 #hydration #water #healthtips #nhs #wellness
```

### 6. 10:45 – `w05_subscriptions.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w05_subscriptions.mp4
**Hook:** Subscriptions = £432 a year
**Caption:**
```
How many subscriptions do you actually use? 📱💸 Be honest 👇 #subscriptions #moneytips #savingmoney #budgeting #ukmoney
```

### 7. 11:30 – `h06_desk_stretch.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h06_desk_stretch.mp4
**Hook:** Sitting for hours?
**Caption:**
```
2-minute desk reset 🙆 Save this and do it every hour! #deskstretch #officelife #workfromhome #posture #stretching
```

### 8. 12:15 – `h01_neck_massager.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h01_neck_massager.mp4
**Hook:** Your neck after 8 hours 😬
**Caption:**
```
Laptop neck is real 😬 Which fix are you trying? 👇 #neckpain #workfromhome #deskjob #posture #selfcare
```

### 9. 13:00 – `w02_lunch.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w02_lunch.mp4
**Hook:** Your lunch costs £1,560 a year
**Caption:**
```
Meal prep = £1,000+ saved a year 🥗💸 Do you pack lunch? 👇 #mealprep #moneytips #savingmoney #budgeting #ukmoney
```

### 10. 13:45 – `h07_walk_after_meals.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h07_walk_after_meals.mp4
**Hook:** Do this after you eat
**Caption:**
```
The 10-minute after-meal walk 🚶‍♀️ Would you try it? 👇 #walking #healthyhabits #bloodsugar #healthtips #wellness
```

### 11. 14:30 – `w06_massage_gun.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w06_massage_gun.mp4
**Hook:** Massages = £540 a year
**Caption:**
```
Massage gun vs monthly massages 💆💸 Which would you pick? 👇 #massagegun #moneytips #selfcare #savingmoney #ukmoney
```

### 12. 15:15 – `h08_box_breathing.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h08_box_breathing.mp4
**Hook:** Stressed right now?
**Caption:**
```
Box breathing: try it with me 🫁 Did it help? 👇 #boxbreathing #stressrelief #breathwork #calm #mentalhealth
```

### 13. 16:00 – `w09_1p_challenge.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w09_1p_challenge.mp4
**Hook:** 1p turns into £667
**Caption:**
```
The 1p challenge = £667.95 a year 🪙 Would you start today? 👇 #1pchallenge #savingschallenge #moneytips #savingmoney #ukmoney
```

### 14. 17:00 – `h04_magnesium.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h04_magnesium.mp4
**Hook:** Always tired?
**Caption:**
```
The mineral nobody talks about 🥬⚡ Did you know this? 👇 #magnesium #tiredness #nutrition #healthtips #wellness
```

### 15. 18:00 – `w03_100_envelopes.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w03_100_envelopes.mp4
**Hook:** 100 envelopes = £5,050
**Caption:**
```
The 100 envelope challenge = £5,050 💌💸 Would you try it? 👇 #100envelopechallenge #cashstuffing #savingschallenge #moneytips #ukmoney
```

### 16. 18:45 – `w07_gym.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w07_gym.mp4
**Hook:** Paying for a gym you never use?
**Caption:**
```
Gym vs home workout: the maths 💪💸 Gym or home? 👇 #homeworkout #gym #moneytips #fitness #savingmoney
```

### 17. 19:30 – `h03_weighted_blanket.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h03_weighted_blanket.mp4
**Hook:** Brain won't switch off?
**Caption:**
```
The cosy switch-off routine 🧸😴 Which one do you do? 👇 #sleeptips #bedtime #selfcare #cosy #wellness
```

### 18. 20:15 – `w10_takeaway.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w10_takeaway.mp4
**Hook:** Takeaways = £1,040 a year
**Caption:**
```
Takeaway vs fakeaway 🍛💸 What's your go-to order? 👇 #fakeaway #moneytips #savingmoney #budgeting #ukmoney
```

### 19. 21:00 – `w04_heated_throw.mp4`  (Wealth (stick man))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/wealth/w04_heated_throw.mp4
**Hook:** Scared of your heating bill?
**Caption:**
```
Heat the person, not the house 🔥🧸 Would you try it? 👇 #heatedthrow #energybills #cosy #moneytips #ukwinter
```

### 20. 21:45 – `h05_3am.mp4`  (Health (character))
**Video link:** https://raw.githubusercontent.com/courta41/hw-videos/main/videos/health/h05_3am.mp4
**Hook:** Awake at 3am again?
**Caption:**
```
The 3am wake-up club 😩 Which one is you? 👇 #sleep #insomnia #3am #sleeptips #health
```
