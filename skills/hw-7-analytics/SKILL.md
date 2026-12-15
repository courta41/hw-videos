---
name: hw-7-analytics
description: H&W analytics. Collects per-post stats for the H&W TikTok account from TikTok Studio (Chromebook, Claude in Chrome) into Google Drive, and analyses them in the cloud (follow rate, completion, best hooks, topics, products and post times) to feed the next day's research (skill 1). Use for "collect H&W analytics" (Chromebook, evening) or "analyse H&W analytics" (cloud, daily run).
---

# Skill 7: Analytics

## Part A: collect (Claude in Chrome, each evening about 21:00 UK, H&W account only)
1. Open TikTok Studio → **Analytics**.
   - **Overview (last 7 days):** total followers, net new followers, video views, profile views.
   - **Content:** for each post from the last 7 days, record:
     - post time and caption (first 40 characters)
     - views, likes, comments, shares, saves
     - average watch time, watched full video %
     - still watching at 0:01 and 0:03 (Retention rate slider), as `ret_1s` and `ret_3s`
     - new followers from the post, if shown
     - traffic source (For You %)
2. With the **Google Drive connector**, create `analytics_YYYY-MM-DD.json` in **H&W Analytics** (folder id `1odfGFTn9Aic08K2TkA7VG1ofj29M4v2g`):
   `{"date":…,"followers":N,"followers_gained_7d":N,"profile_views":N,"posts":[{"caption":"…","posted":"…","views":…,"likes":…,"comments":…,"shares":…,"saves":…,"avg_watch_s":…,"completion_pct":…,"new_followers":…,"fyp_pct":…}]}`
3. Read the numbers off the screen; never estimate. If a number isn't shown, use `null`.

## Part B: analyse (cloud, start of the daily run, before skill 1)
1. Use the Google Drive connector to list **H&W Analytics** (`1odfGFTn9Aic08K2TkA7VG1ofj29M4v2g`), then read any new `analytics_*.json` and `publish_*.json` files.
2. Match each post to its video id through `daily/*/schedule.json`, using the caption and post time.
3. Calculate, per post:
   - `follow_rate = new_followers / views` (or the day's share of followers gained)
   - `engagement = (likes + comments + shares + saves) / views`
   - `share_rate`
   - completion
   - **3-second retention** (on each post's analytics page, move the Retention rate slider to 0:01 and 0:03). This is the main score for hooks. Compare it by opening shot and by voice (ElevenLabs or backup, see `data/changelog.md`).
4. Group the results by theme, series, hook pattern, product category, palette or set, and post hour.
5. Write `data/analytics/DATE.json` containing: totals, per-post table, top 3 and bottom 3 posts with reasons, the `followers` trend, and a projection to day 7.
   - Projection = current followers + (average daily gain of the last 2 days × days left). Mark it "low confidence" if fewer than 2 days of data.
6. Then run:
   - `python3 studio/status.py followers <N>`
   - `python3 studio/status.py stage analytics done "<followers> followers · best: <hook>"`
   - For failed schedules from `publish_*.json`, run `python3 studio/status.py problem "<n> posts failed to schedule: <error>" block publish`.
