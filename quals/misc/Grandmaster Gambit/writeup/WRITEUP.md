# WRITEUP &mdash; The Last Move: Grandmaster's Gambit (ChessVault)

**Author-only. Do not distribute to participants.**

## 1. Summary

ChessVault is a small chess-match archive. One match, `GM-2024-0847`
("Petrov vs. Volkov"), is marked disputed and locked. The page exposes a
"Match Integrity Review Console" that lets anyone submit a PGN continuation
to the server; if the server independently confirms the continuation ends
in checkmate, it returns the flag.

The vulnerability is a **server-side state-validation flaw**: the endpoint
that decides "is this really checkmate?" is not `python-chess`'s correct
`Board.is_checkmate()`, but a hand-rolled "fast" re-implementation
(`src/backend/checkmate.py::is_checkmate_fast`) that omits the
interposition (block) check for sliding-piece checks.

This matches the spec's alternative framing to a strict PGN parser
differential: "a flawed game authorization or state-validation decision."
We evaluated a literal PGN-parsing differential first and found it either
too easy to spot in the diff of two parsers, or unsound once both parsers
used the same underlying legality engine; the independent-verifier logic
bug gives a cleaner, more deterministic, and more clearly chess-skill-gated
challenge while still satisfying "the chess mechanics must be integral to
the exploitation path."

## 2. The vulnerable code

`src/backend/checkmate.py`:

```python
def is_checkmate_fast(board: chess.Board) -> bool:
    if not board.is_check():
        return False
    color = board.turn
    king_sq = board.king(color)
    # (1) can the king step to safety?
    for sq in chess.SquareSet(chess.BB_KING_ATTACKS[king_sq]):
        occupant = board.piece_at(sq)
        if occupant and occupant.color == color:
            continue
        if not board.is_attacked_by(not color, sq):
            return False
    # (2) can the checking piece be captured?
    for checker_sq in board.checkers():
        if board.is_attacked_by(color, checker_sq):
            return False
    # BUG: no interposition/block check
    return True
```

This is correct for knight checks, pawn checks, and any check delivered
from a square adjacent to the king (no interposition is ever possible in
those cases) &mdash; which is why ordinary play against this function
"looks fine." It is wrong whenever a rook/bishop/queen delivers check from
two or more squares away and a block exists.

Called from `src/backend/app.py::api_verify`, which is reached by:

```
POST /api/matches/<match_id>/verify
{"pgn": "<SAN move list>"}
```

The handler:
1. Loads the match's server-stored checkpoint FEN (never taken from the
   client &mdash; a forged `[FEN]`/`[SetUp]` PGN header is stripped by
   `pgn_parser.py` before any moves are read, and `tests/test_exploit.py`
   has a regression test for this).
2. Replays the client's SAN tokens on top of that FEN using
   `chess.Board.parse_san`/`push` &mdash; this part uses real
   `python-chess` legality checking, so illegal moves are always rejected.
3. Calls `is_checkmate_fast()` on the resulting position. If it returns
   `True`, the flag is released.

## 3. The crafted position

Checkpoint FEN (server-stored, after the "disputed" move 38, White to move):

```
2bkn3/2p1p3/8/7r/8/8/8/R5K1 w - - 0 39
```

Only one White move gives check: `Rd1+` (rook a1&ndash;d1 along the back
rank, opening a clear check on the d-file against the Black king on d8).

Black's king has no square to move to (c7/c8/e7/e8 are occupied by Black's
own pawns/bishop/knight, d7 is covered by the rook once it reaches d1), and
the rook on d1 cannot be captured by anything. By the normal rules of
chess this is **not** checkmate, because Black has three different legal
blocks: `Nd6`, `Bd7`, `Rd5` (confirmed with `python-chess`, the ground-truth
engine, in `tests/test_chess_logic.py`). The same position was also
exercised with `chess.js` on the frontend (the "Check locally" button),
which reports "check, not checkmate" as expected &mdash; this is the
player-visible proof that the client and the Match Integrity Service
disagree.

`is_checkmate_fast()` incorrectly returns `True` for the position after
`Rd1+`, because it only checks "king can't move" and "checker can't be
captured," never "checker can't be blocked."

Sanity checks (also in `tests/test_chess_logic.py`) confirm the detector is
not simply broken in general: it correctly agrees with `python-chess` on
Fool's Mate (a genuine checkmate) and on an open king position (clearly not
checkmate). The bug is narrowly scoped to exactly the "blockable sliding
check" case, which is what makes the challenge fair and skill-gated rather
than a coin flip.

## 4. Intended solve path

1. Browse to the match page, read the disputed-match narrative.
2. Open browser DevTools &rarr; Network, reload, and inspect the response
   of `GET /api/matches/GM-2024-0847`. Note the `checkpoint_fen` field
   (also rendered on the page under "Engine Reconstruction").
3. Load that FEN into any chess tool (or just read the board by eye) and
   find the only checking move for White: `Rd1+`.
4. Notice it is not actually mate &mdash; Black has legal blocks. (The page's
   own "Check locally" button, built on real `chess.js`, says exactly
   this, which is the narrative/UX hint that the frontend's opinion and
   the backend's "official ruling" might differ.)
5. Realize the "Match Integrity Service" is a separate, server-side
   re-validation (`POST /api/matches/<id>/verify`), not just a UI
   convenience, and that it is reachable directly regardless of what the
   client-side board thinks.
6. Submit `{"pgn": "Rd1+"}` (or `"39. Rd1+"`, headers/move numbers are
   stripped) to that endpoint directly (via the Review Console UI, or curl,
   or DevTools replay).
7. The server's buggy fast-path checkmate check accepts it and returns the
   flag.

```bash
curl -s -X POST https://<host>/api/matches/GM-2024-0847/verify \
  -H "Content-Type: application/json" \
  -d '{"pgn": "39. Rd1+"}'
```

## 5. Why this isn't a shortcut / unintended-solution risk

- The checkpoint FEN is the only legal starting point the server will ever
  replay from; a submitted `[FEN]`/`[SetUp]` header is stripped before
  parsing (regression-tested).
- Move legality itself is fully delegated to `python-chess`: illegal or
  ambiguous SAN is always rejected with HTTP 400, so there is no way to
  "talk the parser into" an illegal final position.
- The position was hand-verified to have exactly one check-giving move
  (`tests/test_chess_logic.py::test_only_one_check_giving_move_exists`),
  so there is a single, unambiguous intended payload.
- The flag is never present in any static frontend file, JS bundle, HTML
  comment, or public API response (`grep -r` over `src/frontend/` in
  authoring was clean; also checked live over HTTP during authoring).
- No admin account, secret identifier, or guessable success parameter
  exists; the only "parameter" is the chess continuation itself, and it
  must be chess-legal from the real checkpoint.

## 6. Validation performed during authoring

All run against the real application code (not just inspected):

- `pytest tests/` &rarr; **13 passed** (chess-logic unit tests + full
  Flask-app end-to-end exploit test + forged-FEN-header regression test).
- Live HTTP smoke test against the actual Flask app (`/healthz`, `/`,
  `/match.html`, `/app.js`, `/vendor/chess.js`, `GET /api/matches`,
  `GET /api/matches/<id>`, and both a failing and a successful
  `POST /api/matches/<id>/verify`) &mdash; all returned expected status
  codes and payloads, flag only present on the successful verify call.
- `grep -ril` over `src/frontend/` for the flag string &mdash; no matches.
- Restarted the app process and re-ran the exploit call &mdash; identical,
  deterministic result.
- **Not** performed in this sandbox (no Docker daemon available here):
  the actual `docker build`/`docker run`/container-restart cycle. The
  `Dockerfile` was written to mirror exactly what was already verified
  working under the plain `python3 app.py` / `gunicorn` entrypoint it
  invokes, but the organizer should run the Docker build/run/restart
  cycle once before marking the challenge deployed (commands are in
  `README.md`).

## 7. Flag

Default flag: `agrihack{696969_3l0_n1_b0s_sp4mm3r_1t4l14n_g4m3ss}`.
It can still be overridden with the `FLAG` environment variable at deployment.

## 8. AI need / Solver need (for internal metadata)

- **AI need:** No. The intended solve requires chess understanding (reading
  a FEN, recognizing that a check can be blocked) and basic API
  investigation (DevTools Network tab, sending a JSON POST). No AI
  assistance is required or expected; a competent human solver can do this
  entirely by hand.
- **Solver need:** No external solver/service is required. The challenge is
  a single self-contained HTTP service.
