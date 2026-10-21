MATCHES = {
    "GM-2024-0847": {
        "id": "GM-2024-0847",
        "title": "Petrov vs. Volkov",
        "white": "V. Petrov (2714)",
        "black": "D. Volkov (2698)",
        "event": "ChessVault Grandmaster Invitational, Ronde 9",
        "status": "DIPERDEBATKAN — REVIEW TERKUNCI",
        "summary": (
            "Siaran arbiter terputus di langkah 38 dan hasilnya langsung "
            "ditulis remis. Beberapa penonton melihat Petrov masih punya "
            "jalan menang. ChessVault membuka review untuk siapa pun yang "
            "bisa mengirim kelanjutan permainan yang meyakinkan."
        ),
        "public_pgn": (
            '[Event "ChessVault Grandmaster Invitational"]\n'
            '[Round "9"]\n'
            '[White "V. Petrov"]\n'
            '[Black "D. Volkov"]\n'
            '[Result "1/2-1/2 (official, disputed)"]\n'
            "\n"
            "1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 "
            "7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Nd3 f5 11. Bd2 Nf6 "
            "12. f3 f4 13. c5 g5 14. Rc1 Ng6 15. cxd6 cxd6 16. Nb5 Rf7 "
            "17. Qc2 g4 18. Nf2 Bh6 19. Nc7 Rb8 20. Nb5 a6 21. Na3 h5 "
            "22. Rfd1 g3 23. h3 Nf8 24. Bf1 Ng6 25. Qd3 Qf6 26. Qc4 Kh8 "
            "27. Nc2 Bd7 28. Bb4 Rbf8 29. a4 Ne8 30. Bd2 Qg5 31. Kh1 Ng7 "
            "32. Rg1 Nh6 33. Rce1 Qf6 34. Qd3 Ng5 35. Be2 Rg7 36. Kg1... "
            "{siaran terputus — langkah 36–38 direkonstruksi dari catatan arbiter}\n"
            "1/2-1/2"
        ),
        "checkpoint_fen": "2bkn3/2p1p3/8/7r/8/8/8/R5K1 w - - 0 39",
        "checkpoint_note": (
            "Posisi setelah 38...Rh5, disusun ulang dari scoresheet arbiter. "
            "Putih jalan."
        ),
        "mated_color": "black",
    }
}


def get_match(match_id: str):
    return MATCHES.get(match_id)


def list_matches():
    return [
        {
            "id": m["id"],
            "title": m["title"],
            "white": m["white"],
            "black": m["black"],
            "event": m["event"],
            "status": m["status"],
        }
        for m in MATCHES.values()
    ]
