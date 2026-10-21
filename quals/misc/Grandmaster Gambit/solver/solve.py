#!/usr/bin/env python3
import argparse
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


MATCH_ID = "GM-2024-0847"
PAYLOAD = "39. Rd1+"


def solve(base_url: str) -> str:
    url = f"{base_url.rstrip('/')}/api/matches/{MATCH_ID}/verify"
    request = Request(
        url,
        data=json.dumps({"pgn": PAYLOAD}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(request, timeout=10) as response:
        data = json.load(response)
    if not data.get("ok") or "flag" not in data:
        raise RuntimeError(data.get("error", "server rejected the payload"))
    return data["flag"]


def main():
    parser = argparse.ArgumentParser(description="Solver The Last Move: Grandmaster's Gambit")
    parser.add_argument("url", nargs="?", default="http://127.0.0.1:5000")
    args = parser.parse_args()
    try:
        print(solve(args.url))
    except (HTTPError, URLError, RuntimeError) as error:
        raise SystemExit(f"solver gagal: {error}")


if __name__ == "__main__":
    main()
