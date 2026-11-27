"""Core alphametic solver utilities.

This module implements a column-wise backtracking solver for
equations of the form
A + B + ... = C in an arbitrary base.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Dict, List, Optional, Set


DIGIT_SYMBOLS = (
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/"
)


@dataclass(frozen=True)
class AlphameticSolution:
    """A solved assignment for an alphametic equation."""

    mapping: Dict[str, int]
    addends: List[str]
    result: str
    base: int

    def word_value(self, word: str) -> int:
        """Convert a word to its integer value using the current mapping."""
        value = 0
        for ch in word:
            value = value * self.base + self.mapping[ch]
        return value

    def format_digit(self, d: int) -> str:
        """Human-friendly digit formatting for bases up to 64."""
        if 0 <= d < len(DIGIT_SYMBOLS):
            return DIGIT_SYMBOLS[d]
        return str(d)

    def formatted_mapping(self) -> str:
        items = sorted(self.mapping.items())
        return ", ".join(f"{k}={self.format_digit(v)}" for k, v in items)


class _NodeLimitExceeded(Exception):
    pass


class _TimeLimitExceeded(Exception):
    pass


class _SolutionLimitReached(Exception):
    pass


class AlphameticSolver:
    """Solve alphametic addition equations via constrained backtracking.

    Equation format supported:
        addends[0] + addends[1] + ... = result
    """

    def __init__(
        self,
        addends: List[str],
        result: str,
        base: int = 10,
        rng: Optional[random.Random] = None,
        max_nodes: Optional[int] = None,
        preferred_digits: Optional[Dict[str, int]] = None,
        preferred_confidences: Optional[Dict[str, float]] = None,
        time_limit_s: Optional[float] = None,
        allowed_digits: Optional[Dict[str, Set[int]]] = None,
    ):
        if base < 2 or base > 64:
            raise ValueError("base must be between 2 and 64")
        if len(addends) < 2:
            raise ValueError("at least two addends are required")

        self.addends = [w.upper() for w in addends]
        self.result = result.upper()
        self.base = base

        all_letters = set("".join(self.addends) + self.result)
        if len(all_letters) > base:
            raise ValueError(
                "not enough digits in this base for"
                " the number of unique letters"
            )

        self.leading_letters: Set[str] = {
            w[0] for w in self.addends + [self.result] if len(w) > 1
        }

        self.max_len = max(max(len(w) for w in self.addends), len(self.result))
        self._rng = rng
        self._max_nodes = max_nodes
        self._time_limit_s = time_limit_s
        self._preferred_confidences: Dict[str, float] = preferred_confidences or {}
        self._deadline: Optional[float] = None
        self._nodes = 0
        self.node_limit_exceeded: bool = False
        self.time_limit_exceeded: bool = False
        # LLM-suggested assignments tried first to bias search ordering.
        self._preferred_digits: Dict[str, int] = preferred_digits or {}
        # LLM-derived domain restrictions (constraint injection).
        self._allowed_digits: Dict[str, Set[int]] = allowed_digits or {}

        # Mutable search state.
        self.assignment: Dict[str, int] = {}
        self.used_digits: Set[int] = set()

    def solve_one(self) -> Optional[AlphameticSolution]:
        """Return the first solution, or None if unsatisfiable/limit hit."""
        import time as _time
        self._nodes = 0
        self.node_limit_exceeded = False
        self.time_limit_exceeded = False
        self._deadline = (
            _time.perf_counter() + self._time_limit_s
            if self._time_limit_s is not None
            else None
        )
        try:
            found = self._search_column(0, 0)
        except _NodeLimitExceeded:
            self.node_limit_exceeded = True
            return None
        except _TimeLimitExceeded:
            self.time_limit_exceeded = True
            return None
        if not found:
            return None

        return AlphameticSolution(
            mapping=dict(self.assignment),
            addends=self.addends,
            result=self.result,
            base=self.base,
        )

    def _word_char_from_right(self, word: str, col: int) -> Optional[str]:
        """Get character at a right-indexed column.

        Return None if the column is beyond the word length.
        """
        idx = len(word) - 1 - col
        if idx < 0:
            return None
        return word[idx]

    def _candidate_digits(self, letter: str):
        if letter in self.assignment:
            yield self.assignment[letter]
            return

        start = 1 if letter in self.leading_letters else 0
        preferred = self._preferred_digits.get(letter)
        allowed = self._allowed_digits.get(letter)
        candidates = [
            d for d in range(start, self.base)
            if d not in self.used_digits
            and (allowed is None or d in allowed)
        ]
        if self._rng is not None:
            self._rng.shuffle(candidates)
        elif preferred is not None and preferred in candidates:
            confidence = self._preferred_confidences.get(letter, 0.8)
            if confidence >= 0.5:
                # Try the LLM-suggested digit first, then the rest.
                candidates = [preferred] + [
                    d for d in candidates if d != preferred
                ]
        yield from candidates

    def _assign(self, letter: str, digit: int) -> bool:
        """Assign a digit to a letter; return False if impossible."""
        if letter in self.assignment:
            return self.assignment[letter] == digit

        if digit in self.used_digits:
            return False

        if digit == 0 and letter in self.leading_letters:
            return False

        self.assignment[letter] = digit
        self.used_digits.add(digit)
        return True

    def _unassign(self, letter: str):
        """Remove an assignment created in this recursion branch."""
        if letter in self.assignment:
            digit = self.assignment.pop(letter)
            self.used_digits.remove(digit)

    def _search_column(self, col: int, carry: int) -> bool:
        # Process columns right-to-left.
        if col == self.max_len:
            return carry == 0

        add_letters = [
            self._word_char_from_right(w, col) for w in self.addends
        ]
        result_letter = self._word_char_from_right(self.result, col)

        if result_letter is None:
            return False

        return self._search_addends_in_column(
            col=col,
            carry=carry,
            add_letters=add_letters,
            result_letter=result_letter,
            idx=0,
            running_sum=0,
        )

    def _search_addends_in_column(
        self,
        col: int,
        carry: int,
        add_letters: List[Optional[str]],
        result_letter: str,
        idx: int,
        running_sum: int,
    ) -> bool:
        """Assign addend letters and enforce result digit for this column."""
        if idx == len(add_letters):
            total = running_sum + carry
            expected_digit = total % self.base
            next_carry = total // self.base

            created_result = False
            if result_letter in self.assignment:
                if self.assignment[result_letter] != expected_digit:
                    return False
            else:
                if not self._assign(result_letter, expected_digit):
                    return False
                created_result = True

            ok = self._search_column(col + 1, next_carry)
            if created_result and not ok:
                self._unassign(result_letter)
            return ok

        letter = add_letters[idx]
        if letter is None:
            return self._search_addends_in_column(
                col,
                carry,
                add_letters,
                result_letter,
                idx + 1,
                running_sum,
            )

        if letter in self.assignment:
            return self._search_addends_in_column(
                col,
                carry,
                add_letters,
                result_letter,
                idx + 1,
                running_sum + self.assignment[letter],
            )

        for d in self._candidate_digits(letter):
            if not self._assign(letter, d):
                continue

            self._nodes += 1
            if self._max_nodes is not None and self._nodes > self._max_nodes:
                self._unassign(letter)
                raise _NodeLimitExceeded()
            if (
                self._deadline is not None
                and self._nodes % 1000 == 0
                and __import__("time").perf_counter() > self._deadline
            ):
                self._unassign(letter)
                raise _TimeLimitExceeded()

            if self._search_addends_in_column(
                col,
                carry,
                add_letters,
                result_letter,
                idx + 1,
                running_sum + d,
            ):
                return True

            self._unassign(letter)

        return False

    # ------------------------------------------------------------------
    # Solution counting (for uniqueness verification)
    # ------------------------------------------------------------------

    def count_solutions(self, limit: int = 2) -> int:
        """Count distinct solutions, stopping as soon as *limit* is reached.

        Returns the exact count when fewer than *limit* solutions exist,
        or *limit* when at least that many exist.  Use limit=2 to cheaply
        test uniqueness: a return value of 1 means the puzzle has exactly
        one valid mapping.

        Resets solver state before counting, so this can be called on a
        solver that has already run solve_one().
        """
        import time as _time

        self._nodes = 0
        self.node_limit_exceeded = False
        self.time_limit_exceeded = False
        self._deadline = (
            _time.perf_counter() + self._time_limit_s
            if self._time_limit_s is not None
            else None
        )
        self.assignment = {}
        self.used_digits = set()
        self._solution_count = 0
        self._solution_limit = limit

        try:
            self._count_column(0, 0)
        except _SolutionLimitReached:
            pass
        except _NodeLimitExceeded:
            self.node_limit_exceeded = True
        except _TimeLimitExceeded:
            self.time_limit_exceeded = True

        return self._solution_count

    def _count_column(self, col: int, carry: int) -> None:
        """Counting analogue of _search_column — always backtracks."""
        if col == self.max_len:
            if carry == 0:
                self._solution_count += 1
                if self._solution_count >= self._solution_limit:
                    raise _SolutionLimitReached()
            return

        add_letters = [
            self._word_char_from_right(w, col) for w in self.addends
        ]
        result_letter = self._word_char_from_right(self.result, col)

        if result_letter is None:
            return

        self._count_addends_in_column(
            col=col,
            carry=carry,
            add_letters=add_letters,
            result_letter=result_letter,
            idx=0,
            running_sum=0,
        )

    def _count_addends_in_column(
        self,
        col: int,
        carry: int,
        add_letters: List[Optional[str]],
        result_letter: str,
        idx: int,
        running_sum: int,
    ) -> None:
        """Counting analogue of _search_addends_in_column."""
        if idx == len(add_letters):
            total = running_sum + carry
            expected_digit = total % self.base
            next_carry = total // self.base

            created_result = False
            if result_letter in self.assignment:
                if self.assignment[result_letter] != expected_digit:
                    return
            else:
                if not self._assign(result_letter, expected_digit):
                    return
                created_result = True

            self._count_column(col + 1, next_carry)
            if created_result:
                self._unassign(result_letter)
            return

        letter = add_letters[idx]
        if letter is None:
            self._count_addends_in_column(
                col, carry, add_letters, result_letter, idx + 1, running_sum
            )
            return

        if letter in self.assignment:
            self._count_addends_in_column(
                col,
                carry,
                add_letters,
                result_letter,
                idx + 1,
                running_sum + self.assignment[letter],
            )
            return

        for d in self._candidate_digits(letter):
            if not self._assign(letter, d):
                continue

            self._nodes += 1
            if self._max_nodes is not None and self._nodes > self._max_nodes:
                self._unassign(letter)
                raise _NodeLimitExceeded()
            if (
                self._deadline is not None
                and self._nodes % 1000 == 0
                and __import__("time").perf_counter() > self._deadline
            ):
                self._unassign(letter)
                raise _TimeLimitExceeded()

            self._count_addends_in_column(
                col,
                carry,
                add_letters,
                result_letter,
                idx + 1,
                running_sum + d,
            )
            self._unassign(letter)  # always backtrack in counting mode
