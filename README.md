# Corrib Canines

Website for a local dog walking and sitting business based in Galway.

(https://corribcanines.ie/)
## Tech Stack
- HTML/CSS/JS
- Netlify Functions (serverless)
- Nodemailer
- reCAPTCHA v3

## Features
- Contact form with server-side email handling
- Rate limiting and bot protection
- Security headers

## Setup
Clone the repo and create a `.env` file with the following variables:
EMAIL_USER=
EMAIL_PASS=
RECAPTCHA_SECRET=
DEMO_USER=
DEMO_PASS=

## Editing the content
The owner edits `content/` through [Pages CMS](https://app.pagescms.org). Each save is a commit, which Netlify builds and deploys.

The main site and both demos each have a content file and a layout in `templates/`. Use `npm run build`, `npm run dev` and `npm test`.
