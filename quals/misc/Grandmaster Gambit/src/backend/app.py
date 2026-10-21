import os
import logging

import chess
from flask import Flask, jsonify, request, send_from_directory

from game_store import get_match, list_matches
from pgn_parser import tokenize_moves
from checkmate import is_checkmate_fast

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("chessvault")

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

DEFAULT_FLAG = "agrihack{696969_3l0_n1_b0s_sp4mm3r_1t4l14n_g4m3ss}"
FLAG = os.environ.get("FLAG", DEFAULT_FLAG)

MAX_PGN_LEN = 4000
MAX_MOVES = 40

app = Flask(__name__, static_folder=None)


@app.get("/healthz")
def healthz():
    return jsonify(status="ok")


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/match.html")
def match_page():
    return send_from_directory(FRONTEND_DIR, "match.html")


@app.get("/<path:path>")
def static_files(path):
    return send_from_directory(FRONTEND_DIR, path)


@app.get("/api/matches")
def api_list_matches():
    return jsonify(matches=list_matches())


@app.get("/api/matches/<match_id>")
def api_match_detail(match_id):
    match = get_match(match_id)
    if not match:
        return jsonify(error="match not found"), 404
    return jsonify(
        id=match["id"],
        title=match["title"],
        white=match["white"],
        black=match["black"],
        event=match["event"],
        status=match["status"],
        summary=match["summary"],
        public_pgn=match["public_pgn"],
        checkpoint_fen=match["checkpoint_fen"],
        checkpoint_note=match["checkpoint_note"],
    )


@app.post("/api/matches/<match_id>/verify")
def api_verify(match_id):
    match = get_match(match_id)
    if not match:
        return jsonify(error="match not found"), 404

    body = request.get_json(silent=True) or {}
    raw_pgn = body.get("pgn", "")

    if not isinstance(raw_pgn, str) or not raw_pgn.strip():
        return jsonify(ok=False, error="pgn field is required"), 400
    if len(raw_pgn) > MAX_PGN_LEN:
        return jsonify(ok=False, error="pgn too long"), 400

    board, error = replay_moves(match, raw_pgn)
    if error:
        return jsonify(ok=False, error=error), 400

    mated_color = chess.BLACK if match["mated_color"] == "black" else chess.WHITE

    if board.turn != mated_color:
        return jsonify(
            ok=False,
            error="submitted continuation does not end with the claimed "
                  "side to move",
        ), 400

    if not is_checkmate_fast(board):
        return jsonify(
            ok=False,
            error="ChessVault Match Integrity Service could not confirm "
                  "checkmate in the submitted continuation.",
        ), 200

    log.info("Match %s verified as checkmate via submitted PGN.", match_id)
    return jsonify(
        ok=True,
        result=f"Checkmate confirmed for {match['title']}.",
        flag=FLAG,
    )


def replay_moves(match, raw_pgn):
    moves = tokenize_moves(raw_pgn)
    if not moves:
        return None, "no moves found in submitted pgn"
    if len(moves) > MAX_MOVES:
        return None, "too many moves"

    board = chess.Board(match["checkpoint_fen"])
    for i, san in enumerate(moves, start=1):
        try:
            board.push(board.parse_san(san))
        except ValueError:
            return None, f"illegal or unparseable move #{i} ('{san}')"
    return board, None


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
