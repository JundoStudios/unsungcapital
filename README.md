# UNSUNG CAPITAL

A single-page website with a contact endpoint powered by the Python standard library and SQLite. All fonts and artwork are served locally. No analytics scripts, cookies, or frontend build step are required.

## Preview locally

From this directory, run:

```sh
python3 server.py
```

Open http://localhost:3000/. Use the included server to enable message submissions.

## Configure

Edit `config.js` before publication.

- `foundingDate` uses `YYYY-MM-DD`. The provisional value is January 1, 2027. Inception starts with 45 layers and adds one at midnight UTC on each completed anniversary. A February 29 founding observes March 1 in other years.
- `portfolioStats` sets the published investment count, category names and investment range in US dollars. Set `investmentRangeUsd` to `[minimum, maximum]`. Use `null` for a figure that is pending confirmation.
- `holdings` is an optional array of publicly approved company names.

Review the section copy in `site.js`.

## Deploy

Run `python3 server.py --data /path/to/private-durable-directory` as a managed service behind an HTTPS reverse proxy on a host with Python 3.10 or later. Proxy the whole site, including `POST /api/messages`, to the local listener. Configure request timeouts, a request body limit of at least 32 KiB, and an appropriate submission rate limit on that endpoint. Preserve the site directory structure. A static-only host can serve the pages but requires a separate implementation of the message endpoint.

The server only serves listed site assets. Keep the SQLite database outside the served directory, restrict filesystem access to authorized operators, and back up the private data directory. Messages are saved immediately. Email notifications require the Resend settings below. Read them on the server with:

```sh
sqlite3 -readonly /path/to/private-durable-directory/messages.sqlite3 \
  'SELECT received_at, name, email, message FROM messages ORDER BY id DESC;'
```

Test all links, a direct visit to `#get-in-touch`, and one form submission after deploying. Libre Baskerville is distributed under the SIL Open Font License included in `assets/OFL.txt`.

## Deploy on Render with a GoDaddy domain

1. Put the extracted source in a private GitHub repository, with `render.yaml` at the root. In Render, choose **New → Blueprint** and select the repository. Review the web service and persistent disk costs before deploying.
2. Once the Render URL works, open the service's **Settings → Custom Domains** and add `www.unsungcapital.com`. Confirm that the bare domain is configured to redirect to it.
3. In GoDaddy DNS, apply the exact records shown by Render. Update the existing records for the website hostnames where necessary, and preserve any mail and verification records. Return to Render to verify. Render provisions HTTPS after successful DNS verification.
4. Check both domain variants over HTTPS. Submit a clearly labeled test message and verify that it appears in the private database at `/var/data/messages.sqlite3`. Production starts with an empty database.


## Contact form email

Verify `notify.unsungcapital.com` in Resend. In the Render service's environment, set `RESEND_API_KEY` to a Resend sending key, `CONTACT_EMAIL_FROM` to `forms@notify.unsungcapital.com`, and `CONTACT_EMAIL_TO` to the inbox that should receive inquiries.

The form saves each submission before requesting an email notification. The visitor's email is the Reply-To address. If Resend is unavailable or rejects the request, the submission remains in SQLite and the server logs the notification failure. Deploy the updated server and submit a test to confirm inbox delivery.
