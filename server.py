"""Serve the website and record contact messages in a private SQLite database."""
import argparse
from contextlib import closing
from io import BytesIO
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import sqlite3
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
PUBLIC_FILES = {
    "/", "/index.html", "/style.css", "/site.js", "/artwork.js", "/config.js",
    "/assets/mark.svg", "/assets/libre-baskerville.woff2", "/assets/OFL.txt",
    "/unsung-capital.zip",
}
MAX_BODY = 32_768
DOWNLOAD_PAGE = b"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Download UNSUNG CAPITAL</title>
<main>
<h1>UNSUNG CAPITAL source package</h1>
<p><a href="/unsung-capital.zip" download>Download source ZIP</a></p>
<p>Includes the website, contact server, and Render deployment configuration.</p>
</main>
</html>
"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/download" and (ROOT / "unsung-capital.zip").is_file():
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(DOWNLOAD_PAGE)))
            self.end_headers()
            return BytesIO(DOWNLOAD_PAGE)
        if path not in PUBLIC_FILES:
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        return super().send_head()

    def end_headers(self):
        if urlsplit(self.path).path == "/unsung-capital.zip" and (ROOT / "unsung-capital.zip").is_file():
            self.send_header("Content-Disposition", 'attachment; filename="unsung-capital.zip"')
        super().end_headers()

    def json_response(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def notify_contact_inbox(self, name, email, message):
        api_key = os.environ.get("RESEND_API_KEY", "").strip()
        sender = os.environ.get("CONTACT_EMAIL_FROM", "").strip()
        recipient = os.environ.get("CONTACT_EMAIL_TO", "").strip()
        if not all((api_key, sender, recipient)):
            if any((api_key, sender, recipient)):
                self.log_error("Contact email configuration is incomplete")
            return

        payload = {
            "from": sender,
            "to": [recipient],
            "reply_to": email,
            "subject": "New Unsung Capital website inquiry",
            "text": f"Name: {name}\nEmail: {email}\n\n{message}",
        }
        request = Request(
            "https://api.resend.com/emails",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": "UnsungCapital-Contact/1.0",
            },
            method="POST",
        )
        try:
            with urlopen(request, timeout=5):
                pass
        except HTTPError as error:
            error.close()
            self.log_error("Contact email rejected by Resend (HTTP %s)", error.code)
        except (OSError, ValueError):
            self.log_error("Contact email request to Resend failed")

    def do_POST(self):
        if urlsplit(self.path).path != "/api/messages":
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if self.headers.get_content_type() != "application/json":
            self.json_response(415, {"error": "Expected a message from the website form."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length < 1 or length > MAX_BODY:
            self.json_response(413, {"error": "The message is empty or too long."})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            fields = ("name", "email", "message")
            if not isinstance(payload, dict) or not all(isinstance(payload.get(field), str) for field in fields):
                raise ValueError
            name, email, message = (payload[field].strip() for field in fields)
            for value in (name, email, message):
                value.encode("utf-8")
        except ValueError:
            self.json_response(400, {"error": "Enter your name, email and message."})
            return
        if not (1 <= len(name) <= 120 and 1 <= len(message) <= 5000):
            self.json_response(400, {"error": "Enter a name and a message within the field limits."})
            return
        if len(email) > 254 or not re.fullmatch(r"[^\s@]+@[^\s@]+", email):
            self.json_response(400, {"error": "Enter a valid email address."})
            return
        try:
            with closing(sqlite3.connect(self.server.database)) as database, database:
                database.execute(
                    "INSERT INTO messages (received_at, name, email, message) VALUES (?, ?, ?, ?)",
                    (datetime.now(timezone.utc).isoformat(), name, email, message),
                )
        except sqlite3.Error as error:
            self.log_error("Could not save contact message: %s", error)
            self.json_response(503, {"error": "The message could not be saved. Please try again."})
            return
        self.notify_contact_inbox(name, email, message)
        self.json_response(201, {"received": True})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--data", type=Path, default=ROOT.parent / "unsung-capital-private")
    args = parser.parse_args()
    os.umask(0o077)
    args.data.mkdir(mode=0o700, parents=True, exist_ok=True)
    path = args.data / "messages.sqlite3"
    with closing(sqlite3.connect(path)) as database, database:
        database.execute(
            """CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY,
                received_at TEXT NOT NULL,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                message TEXT NOT NULL
            )"""
        )

    with ThreadingHTTPServer((args.bind, args.port), Handler) as server:
        server.database = path
        server.serve_forever()


if __name__ == "__main__":
    main()
