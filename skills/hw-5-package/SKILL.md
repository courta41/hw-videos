---
name: hw-5-package
description: H&W packager. Puts the day's passed H&W videos into Google Drive (H&W Daily/<date>/) with a zip of the day, a schedule file (captions, UK post times, Drive file IDs) and a readme, ready for the Chromebook each morning. Use for "package today's videos", or as step 5 of the daily H&W run.
---

# Skill 5: Package for the morning

Run this only on videos whose final QA verdict is `pass` (or `fix` with cosmetic notes only).

1. **Schedule.**
   - **Post at most 4 a day** (owner's decision on 4 Dec 2026). Analytics on 3 Dec showed TikTok stopped showing new posts after the account posted 16 times in about 20 hours.
   - Choose the 4 strongest passed videos (best hook and QA notes first), 2 health and 2 wealth where possible, and give them the 4 slot times in `data/playbook.json` → `slots`. Keep them at least 2.5 hours apart, alternating health and wealth.
   - Every other passed video goes into the **bank**: upload it to `H&W Daily/bank/` with its caption in `bank.json` (`[{"id","file","drive_id","theme","caption","made":"DATE"}]`), not into the day's schedule. On a day with fewer than 4 passed videos, fill the gaps from the bank, oldest first, unless the bank video is seasonal and out of date. Remove a bank entry once it has been scheduled.
   - Only raise the cap when `data/playbook.json` → `max_posts_per_day` is raised (after watch time improves). Never schedule more than that number.
   - Write `daily/DATE/schedule.json`:
     `[{"n":1,"id":…,"file":"01_1215_h_<slug>.mp4","theme":"health","post_uk":"DATE 12:15","caption":"…","ai_label":true,"product":"…"}]`
2. **Name and zip.**
   - Copy each MP4 to `daily/DATE/out/NN_HHMM_<h|w>_<slug>.mp4`, so the names sort in posting order.
   - Add `schedule.json` and a `README.txt` holding the captions.
   - Zip them: `cd daily/DATE/out && zip -q -0 ../HW_DATE.zip *` (`-0` because MP4 doesn't compress further).
3. **Upload to Drive** with the Google Drive connector.
   - Create the folder `DATE` inside **H&W Daily** (`1LFvnN9wd4zK0n5BuyuSDpDOY3KlwqEm8`).
   - Share that folder as **anyone with the link – reader** with `share_file`. Skill 6's Drive key can only read link-shared files. If sharing is refused, say so in the notify message.
   - Upload each MP4 with `contentMimeType: video/mp4` and `disableConversionToGoogleType: true`. Use a file reference: `base64Content: "sha256:<sha256sum>:<absolute path>"`.
   - Upload `schedule.json` as `application/json`, and the zip as `application/zip`. If the zip is refused for size, skip it: the Chromebook can download the folder as a zip from Drive.
   - Put each file's Drive ID into `schedule.json` as `drive_id`, then re-upload `schedule.json` (name it `schedule_final.json`). This is the **only** schedule skill 6 reads. Don't add other schedule files to the folder. `post_uk` must hold the real date and time the post should go out.
4. **Record.**
   - Commit `daily/DATE/schedule.json` and the QA folder to the repo. Do **not** commit the MP4s or the zip (`.gitignore`).
   - Run `python3 studio/status.py stage package done "Drive: H&W Daily/DATE (N scheduled, M banked)"`.
   - Run `python3 studio/status.py notify "Today's N videos are ready in Drive → H&W Daily/DATE (M more in the bank)" info "<folder link>"`.
