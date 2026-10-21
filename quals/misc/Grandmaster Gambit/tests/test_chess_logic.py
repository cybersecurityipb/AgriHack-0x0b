"""
Verifies the crafted checkpoint position and the buggy detector in
isolation, independent of the Flask app.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src", "backend"))

import chess
from checkmate import is_checkmate_fast
from game_store import get_match

CHECKPOINT = get_match("GM-2024-0847")["checkpoint_fen"]


def test_checkpoint_fen_is_valid():
    board = chess.Board(CHECKPOINT)
    assert board.is_valid()
    assert board.turn == chess.WHITE


def test_only_one_check_giving_move_exists():
    board = chess.Board(CHECKPOINT)
    checks = [m for m in board.legal_moves if board.gives_check(m)]
    assert len(checks) == 1
    assert board.san(checks[0]) == "Rd1+"


def test_rd1_is_not_real_checkmate():
    board = chess.Board(CHECKPOINT)
    board.push(board.parse_san("Rd1+"))
    assert board.is_check()
    assert board.is_checkmate() is False
    assert len(list(board.legal_moves)) >= 1  # Black has legal replies


def test_buggy_detector_reports_false_positive_on_rd1():
    board = chess.Board(CHECKPOINT)
    board.push(board.parse_san("Rd1+"))
    assert is_checkmate_fast(board) is True  # the exploited false positive


def test_buggy_detector_agrees_with_ground_truth_on_real_mate():
    board = chess.Board()
    for mv in ["f3", "e5", "g4", "Qh4"]:
        board.push_san(mv)
    assert board.is_checkmate() is True
    assert is_checkmate_fast(board) is True


def test_buggy_detector_agrees_with_ground_truth_on_open_king():
    board = chess.Board("4k3/8/8/8/8/8/4Q3/4K3 b - - 0 1")
    assert board.is_checkmate() is False
    assert is_checkmate_fast(board) is False
