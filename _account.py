import os
from pathlib import Path

from flask import Flask, abort, redirect, send_file


ROOT = Path(__file__).resolve().parent
PAGES = {item.relative_to(ROOT).as_posix() for item in ROOT.glob("*.html") if not item.name.startswith("_")}
PAGES.add("space/index.html")
PAGES.update(item.relative_to(ROOT).as_posix() for item in (ROOT / "read").glob("*.html"))
ASSETS = {"logo.jpeg", "space.png", "assets/site.css", "assets/site.js", "assets/search.js",
          "assets/local-account.js", "assets/mark.svg", "assets/history-plate.svg",
          "assets/physics-plate.svg", "assets/backrooms-plate.svg"}
ASSETS.update({"assets/persian-tile.svg", "assets/timeline-objects.svg", "assets/reader.css", "assets/reader.js"})
ASSETS.update({"assets/chat.css", "assets/reading-notes.js"})
ASSETS.update({"assets/bridges.js", "assets/star-colours.svg", "assets/s2-orbit.svg"})
ASSETS.update(item.relative_to(ROOT).as_posix() for item in (ROOT / "assets/cards").glob("*.png"))
ASSETS.update({"assets/rip-out-your-eyes.mp3", "assets/rip-out-your-eyes-art.jpg",
               "assets/marino-portrait.jpg", "assets/music-player.css", "assets/music-player.js"})
ASSETS.update({"assets/im-sorry-mom.mp3", "assets/im-sorry-mom-art.jpg",
               "assets/devil-in-disguise.mp3", "assets/devil-in-disguise-art.jpg"})


def create_app():
    app = Flask(__name__, static_folder=None)

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
            "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        return response

    @app.get("/")
    @app.get("/<path:resource>")
    def site(resource="index.html"):
        if resource in {"account/login", "account/join", "account/logout"}:
            return redirect("/", 303)
        if resource == "space":
            return redirect("/space/", 308)
        if resource == "space/":
            resource = "space/index.html"
        if resource not in PAGES and resource not in ASSETS:
            abort(404)
        return send_file(ROOT / resource)

    return app


if __name__ == "__main__":
    from waitress import serve

    serve(create_app(), host=os.environ.get("TEAX_BIND", "127.0.0.1"),
          port=int(os.environ.get("PORT", "8116")))
