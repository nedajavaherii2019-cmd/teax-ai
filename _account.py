import os
from pathlib import Path

from flask import Flask, abort, redirect, request, send_file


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
ASSETS.update({"assets/game.css", "assets/game-engine.js", "assets/game.js"})
ASSETS.update({"assets/arcade.css", "assets/pulse.js", "assets/pulse-art.js"})
ASSETS.update({"assets/web.css", "assets/web.js", "assets/sky.webp", "assets/library.json",
               "assets/edition.js", "assets/studio.js", "assets/desk.css", "assets/profile.css", "updates.json", "sitemap.xml", "robots.txt"})


def create_app():
    app = Flask(__name__, static_folder=None)

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        search_page = request.path == "/web.html"
        images = " https://upload.wikimedia.org https://thumb.wikimedia.org" if search_page else ""
        sources = (" https://api.mwmbl.org https://fa.wikipedia.org https://en.wikipedia.org"
                   " https://commons.wikimedia.org") if search_page else ""
        if request.path == "/admin.html":
            sources += " https://countapi.mileshilliard.com"
        response.headers["Content-Security-Policy"] = (
            f"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:{images}; "
            f"connect-src 'self'{sources}; "
            "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        return response

    @app.errorhandler(404)
    def missing(_error):
        return send_file(ROOT / "404.html"), 404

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
