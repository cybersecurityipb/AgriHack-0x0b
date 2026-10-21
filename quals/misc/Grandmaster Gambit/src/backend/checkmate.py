import chess


def is_checkmate_fast(board: chess.Board) -> bool:
    if not board.is_check():
        return False

    color = board.turn
    king_sq = board.king(color)
    for sq in chess.SquareSet(chess.BB_KING_ATTACKS[king_sq]):
        occupant = board.piece_at(sq)
        if occupant and occupant.color == color:
            continue
        if not board.is_attacked_by(not color, sq):
            return False

    for checker_sq in board.checkers():
        if board.is_attacked_by(color, checker_sq):
            return False
    return True
