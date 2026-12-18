# Corner Lane Digital website

The website for my web studio: websites for cafes, shops and local businesses, with online stores, social media and automation coming soon.

Plain HTML, CSS and JavaScript. No build step.

## Change the details

Everything you'll want to change is in `js/config.js`:

- `name`: the company name, shown everywhere on the site
- `email` and `whatsapp`: contact links, hidden while empty
- `services`: set each one to `"available"` or `"soon"`

The page title and description in `index.html` also contain the name. Update them when the name changes.

## Enquiry form

The form uses Netlify Forms. Submissions appear in Netlify under **Project configuration → Forms**. Turn on form detection there if it's off, then deploy again. A hidden extra field catches spam bots.

## Run locally

```
python -m http.server 8080
```

Then open http://localhost:8080. The form only sends once the site is on Netlify.

## Leads page and backend

Every enquiry is saved by a Netlify Function (`netlify/functions/submission-created.mjs`) into Netlify Blobs. You can see and manage enquiries at `/admin.html`, which needs a password.

One-time setup in Netlify:

1. **Project configuration → Environment variables:** add `ADMIN_PASSWORD` with a password of at least 8 characters. Changing it later signs everyone out.
2. **Project configuration → Notifications → Emails and webhooks → Form submission notifications:** add an email notification for the `enquiry` form so you get an email for each new lead.

The build copies only the website files into `dist/`, so the backend code is never published as public files. To try the backend locally, run `netlify dev`.
