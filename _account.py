import hashlib
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

from flask import Flask, abort, g, make_response, redirect, render_template, request, send_file, url_for
from werkzeug.security import check_password_hash, generate_password_hash


ROOT = Path(__file__).resolve().parent
PAGES = {"/": ROOT / "index.html", "/space/": ROOT / "space" / "index.html"}
PAGES.update({"/" + item.relative_to(ROOT).as_posix(): item for item in
              [*ROOT.glob("*.html"), ROOT / "space" / "index.html"] if not item.name.startswith("_")})
PUBLIC = {"/account.css", "/assets/site.css", "/assets/site.js", "/assets/mark.svg", "/assets/history-plate.svg",
          "/assets/physics-plate.svg", "/assets/backrooms-plate.svg", "/logo.jpeg", "/space.png"}
SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS visits (
    user_id INTEGER NOT NULL REFERENCES users(id), event TEXT NOT NULL,
    occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (
    digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS attempts (
    bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
"""


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def create_app(database, origin):
    database = Path(database).resolve()
    if database == ROOT or ROOT in database.parents:
        raise ValueError("Keep the private database outside the published site folder.")
    address = urlsplit(origin)
    secure = address.scheme == "https"
    if (not address.hostname or address.username or address.password or address.path or
            address.query or address.fragment or (not secure and not
            (address.scheme == "http" and address.hostname in {"localhost", "127.0.0.1"}))):
        raise ValueError("Set TEAX_ORIGIN to a single HTTPS origin (or HTTP loopback for preview).")
    database.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(database)) as initial:
        initial.execute("PRAGMA journal_mode=WAL")
        initial.executescript(SCHEMA)
    app = Flask(__name__, static_folder=None, template_folder=str(ROOT))
    app.config.update(MAX_CONTENT_LENGTH=8192, TRUSTED_HOSTS=[address.hostname])
    cookie = "__Host-teax" if secure else "teax-preview"
    dummy_hash = generate_password_hash(secrets.token_urlsafe(32))

    def db():
        if "db" not in g:
            g.db = sqlite3.connect(database, timeout=8)
            g.db.row_factory = sqlite3.Row
            g.db.execute("PRAGMA foreign_keys=ON")
        return g.db

    @app.teardown_appcontext
    def close_db(error=None):
        if "db" in g:
            g.db.close()

    def current_user():
        token = request.cookies.get(cookie, "")
        if not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
            return None
        return db().execute("SELECT users.id, username FROM sessions JOIN users ON users.id=user_id "
                            "WHERE digest=? AND expires>?", (digest(token), int(time.time()))).fetchone()

    @app.before_request
    def check_source():
        if request.method == "POST":
            source = request.headers.get("Origin")
            if not source:
                referring = urlsplit(request.referrer or "")
                source = f"{referring.scheme}://{referring.netloc}"
            if source != origin:
                abort(403)

    @app.after_request
    def headers(response):
        response.headers["Cache-Control"] = "private, no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
            "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        return response

    def take_attempt(name):
        now = int(time.time())
        network = request.remote_addr or "unknown"
        buckets = [("client:" + digest(network), 45), ("name:" + digest(name.lower()), 12)]
        with db() as conn:
            conn.execute("DELETE FROM attempts WHERE expires<=?", (now,))
            for bucket, limit in buckets:
                row = conn.execute("SELECT count FROM attempts WHERE bucket=?", (bucket,)).fetchone()
                if row and row[0] >= limit:
                    return False
            for bucket, limit in buckets:
                conn.execute("INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) "
                             "DO UPDATE SET count=count+1", (bucket, now + 300))
        return True

    @app.route("/account/<mode>", methods=["GET", "POST"])
    def account(mode):
        if mode not in {"join", "login"}:
            abort(404)
        target = request.values.get("next", "/")
        if target not in PAGES:
            target = "/"
        if current_user():
            return redirect(target, 303)
        name = request.form.get("username", "")

        def form(message="", status=200, english=""):
            return render_template("_account.html", join=mode == "join", target=target,
                                   name=name, error=message, error_en=english), status

        if request.method == "GET":
            return form()
        password = request.form.get("password", "")
        if not re.fullmatch(r"[A-Za-z]{6,32}", name):
            return form("نام کاربری باید ۶ تا ۳۲ حرف انگلیسی باشد؛ بدون فاصله، عدد یا نشانه.", 400, "Use 6 to 32 English letters, without spaces, digits or symbols.")
        if not 12 <= len(password) <= 128:
            return form("گذرواژه باید بین ۱۲ تا ۱۲۸ نویسه باشد.", 400, "Use a password of 12 to 128 characters.")
        if not take_attempt(name):
            return form("تلاش‌های زیادی ثبت شده. پنج دقیقهٔ دیگر دوباره امتحان کن.", 429, "Too many attempts. Please try again in five minutes.")
        if mode == "join":
            hashed = generate_password_hash(password)
        else:
            user = db().execute("SELECT id,password_hash FROM users WHERE username=?", (name,)).fetchone()
            if not check_password_hash(user["password_hash"] if user else dummy_hash, password) or not user:
                return form("نام کاربری یا گذرواژه درست نیست.", 401, "Incorrect username or password.")
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        with db() as conn:
            if mode == "join":
                try:
                    user_id = conn.execute("INSERT INTO users(username,password_hash) VALUES(?,?)",
                                           (name, hashed)).lastrowid
                except sqlite3.IntegrityError:
                    return form("این نام قبلاً ثبت شده. نام دیگری انتخاب کن یا وارد حسابت شو.", 409, "That name is taken. Choose another name or sign in.")
            else:
                user_id = user["id"]
            conn.execute("DELETE FROM sessions WHERE expires<=?", (now,))
            conn.execute("INSERT INTO sessions VALUES(?,?,?)", (digest(token), user_id, now + 43200))
            conn.execute("INSERT INTO visits(user_id,event) VALUES(?,?)", (user_id, mode))
            conn.execute("DELETE FROM attempts WHERE bucket=?", ("name:" + digest(name.lower()),))
        response = redirect(target, 303)
        response.set_cookie(cookie, token, httponly=True, secure=secure, samesite="Lax", path="/")
        return response

    @app.post("/account/logout")
    def logout():
        with db() as conn:
            conn.execute("DELETE FROM sessions WHERE digest=?", (digest(request.cookies.get(cookie, "")),))
        response = redirect(url_for("account", mode="login"), 303)
        response.delete_cookie(cookie, path="/", secure=secure, httponly=True, samesite="Lax")
        return response

    @app.get("/")
    @app.get("/<path:resource>")
    def site(resource=""):
        path = "/" + resource
        if path == "/space":
            return redirect("/space/", 308)
        if path in PUBLIC:
            return send_file(ROOT / resource)
        if path not in PAGES:
            abort(404)
        user = current_user()
        if not user:
            return redirect(url_for("account", mode="login", next=path), 303)
        page = PAGES[path].read_text(encoding="utf-8")
        toolbar = render_template("_account-bar.html", name=user["username"])
        page = page.replace("</head>", '<link rel="stylesheet" href="/account.css"></head>', 1)
        return make_response(page.replace('<!--account-controls-->', toolbar, 1))

    return app


if __name__ == "__main__":
    import argparse
    from waitress import serve

    parser = argparse.ArgumentParser()
    parser.add_argument("--visits", action="store_true", help="Print the private UTC sign-in report.")
    args = parser.parse_args()
    if args.visits:
        filename = Path(os.environ["TEAX_DATABASE"]).resolve()
        with closing(sqlite3.connect(filename.as_uri() + "?mode=ro", uri=True)) as reporting:
            print("username\tevent\ttime_utc")
            for username, event, timestamp in reporting.execute(
                "SELECT username,event,occurred_at FROM visits JOIN users ON users.id=user_id "
                "ORDER BY visits.rowid DESC"
            ):
                print(username, event, timestamp, sep="\t")
        raise SystemExit(0)
    application = create_app(os.environ["TEAX_DATABASE"], os.environ["TEAX_ORIGIN"])
    proxy = os.environ.get("TEAX_PROXY")
    serve(application, host=os.environ.get("TEAX_BIND", "127.0.0.1"),
          port=int(os.environ.get("PORT", "8116")), max_request_body_size=8192,
          **({"trusted_proxy": proxy, "trusted_proxy_headers": {"x-forwarded-for"}} if proxy else {}))
