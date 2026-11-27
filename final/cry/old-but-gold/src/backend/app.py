import os
from pathlib import Path
from secrets import token_bytes
from urllib.parse import urlsplit

from flask import Flask, Response, jsonify, redirect, request

from crypto_core import B_BITS, P_BITS, derive_parameters, encrypt_flag


class OriginalURLMiddleware:
    def __init__(self, app):
        self.app = app

    def __call__(self, environ, start_response):
        path = environ.get("PATH_INFO", "")
        header = environ.get("HTTP_X_ORIGINAL_URL", "")
        target = urlsplit(header)
        if path.startswith("/api/"):
            if not header:
                return error(400, "Bad Request", "Missing required header: X-Original-URL")(environ, start_response)
            if not target.path.startswith("/") or target.scheme or target.netloc or target.query or target.fragment:
                return error(400, "Bad Request", "Original URL Invalid")(environ, start_response)
            environ["PATH_INFO"] = target.path
        return self.app(environ, start_response)


def env(name):
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is required")
    return value


def text(body, status=200, mimetype="text/plain"):
    return Response(body, status, mimetype=mimetype)


def error(status, title, detail=""):
    detail = f"<p>{detail}</p>" if detail else ""
    return text(f"<html><head><title>{status} {title}</title></head><body><center><h1>{status} {title}</h1>{detail}</center><hr><center>nginx/1.31.9</center></body></html>\n", status, "text/html")


seed, flag = env("ORACLE_SEED"), env("FLAG").encode()
params = derive_parameters(seed)
flag_blob = encrypt_flag(flag, params.b, token_bytes(16))
source = (Path(__file__).with_name("reference") / "services.py").read_text()

app = Flask(__name__)
app.wsgi_app = OriginalURLMiddleware(app.wsgi_app)


@app.get("/")
def index():
    return text(
        """<title>Old But Gold?</title><h1>Old But Gold?</h1><a href="/params">Public parameters</a><br><a href="/flag">Encrypted flag</a><br><a href="/api/status">API status</a>""",
        mimetype="text/html",
    )


@app.get("/robots.txt")
def robots():
    return text("User-agent: *\nDisallow: /admin\n")


@app.get("/params")
def public_parameters():
    return jsonify(g=params.g, p_bits=P_BITS, b_bits=B_BITS)


@app.get("/flag")
def encrypted_flag():
    return text(flag_blob.hex() + "\n")


@app.get("/api/status")
def api_status():
    return jsonify(status="ok", build="2.4.1")


@app.get("/debug/source/services.py")
def source_reference():
    return text(source, mimetype="text/x-python")


@app.get("/admin")
def admin_root():
    return redirect("/admin/panel")


@app.get("/admin/panel")
def admin_panel():
    return text('<h1>Welcome admin</h1><a href="/admin/oracle">/admin/oracle</a>', mimetype="text/html")


@app.get("/admin/users")
def admin_users():
    return text("No users configured.\n")


@app.get("/admin/oracle")
def admin_oracle():
    raw = request.args.get("A")
    if raw is None:
        return text('<h1>Internal Server Error</h1><p>oracle: missing required parameter A</p><a href="/debug/source/services.py">source</a>', 500, "text/html")
    try:
        a = int(raw)
    except ValueError:
        return text("bad A\n", 400)
    if not 2 <= a < params.p:
        return text("bad A\n", 400)
    return text(f"{pow(a, params.b, params.p)}\n")


@app.errorhandler(404)
def not_found(_):
    if request.headers.get("X-Original-URL"):
        return error(400, "Bad Request", "Original URL Invalid")
    return error(404, "Not Found")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
