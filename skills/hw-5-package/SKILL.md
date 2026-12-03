---
name: hw-5-package
description: H&W packager. Puts the day's passed H&W videos into Google Drive (H&W Daily/<date>/) with a zip of the day, a schedule file (captions, UK post times, Drive file IDs) and a readme, ready for the Chromebook each morning. Use for "package today's videos", or as step 5 of the daily H&W run.
---

# Skill 5: Package for the morning

Run this only on videos whose final QA verdict is `pass` (or `fix` with cosmetic notes only).

1. **Schedule.**
   - Give each video a UK post time: 10 slots, at least 70 minutes apart, between 07:00 and 21:30, alternating health and wealth.
   - Start with the slot times from `data/playbook.json`, which come from analytics; otherwise use 07:00, 08:15, 09:30, 11:00, 12:30, 14:00, 15:30, 17:00, 18:30, 20:00.
   - Write `daily/DATE/schedule.json`:
     `[{"n":1,"id":…,"file":"01_0700_h_<slug>.mp4","theme":"health","post_uk":"DATE 07:00","caption":"…","ai_label":true,"product":"…"}]`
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
   - Run `python3 studio/status.py stage package done "Drive: H&W Daily/DATE (10 videos)"`.
   - Run `python3 studio/status.py notify "Today's 10 videos are ready in Drive → H&W Daily/DATE" info "<folder link>"`.
