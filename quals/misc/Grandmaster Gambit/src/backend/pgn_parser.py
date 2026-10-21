import re

HEADER_RE = re.compile(r"\[[^\]]*\]")
COMMENT_RE = re.compile(r"\{[^}]*\}")
MOVE_NUMBER_RE = re.compile(r"\d+\.(\.\.)?")
RESULT_TOKENS = {"1-0", "0-1", "1/2-1/2", "*"}


def extract_movetext(raw_pgn: str) -> str:
    return COMMENT_RE.sub(" ", HEADER_RE.sub(" ", raw_pgn)).strip()


def tokenize_moves(raw_pgn: str) -> list[str]:
    movetext = MOVE_NUMBER_RE.sub(" ", extract_movetext(raw_pgn))
    return [token for token in movetext.split() if token not in RESULT_TOKENS]
