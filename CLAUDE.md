# Owner's set-up (read before planning anything)

The owner works almost entirely in **claude.ai in a browser on a Chromebook**. Plan everything around that:

- **Available:** claude.ai web chats and Projects; Claude in Chrome (browser extension) on the Chromebook; Google Drive in the browser; GitHub in the browser; Artifacts (the dashboard).
- **Not available — never suggest these:**
  - Claude desktop app, computer use, Remote Control, or local folders attached to cloud sessions
  - uploading skills in claude.ai settings (there is no Skills option)
  - installing software on the Chromebook
  - Metricool
  - Canva for posting (TikTok scheduling there needs a TikTok Business account)
- **Claude in Chrome cannot use the operating-system "Open file" window.** Anything that needs a file to go into a web page has to be fetched by the page itself, from a host that page's CSP allows. For TikTok Studio that host is `www.googleapis.com` (Drive API with the owner's saved API key on link-shared files, or a short-lived token as fallback); see `skills/hw-6-publish`.
- **Hand-offs to the owner** are links: Google Drive folders, GitHub file links, the dashboard (https://claude.ai/artifact/4NCShEKcrUrbQgYv7g2jie). For files to download on the Chromebook, use Drive or direct GitHub raw links.
- **Instructions for Chromebook-side work** live as `SKILL.md` files in this repo. The owner's claude.ai Project tells Claude to open the file from GitHub and follow it. Keep those files self-contained, and keep their paths stable.
- **Brand rules:** H&W only; never Gaffer Price. Keep the owner's email and personal details private.
