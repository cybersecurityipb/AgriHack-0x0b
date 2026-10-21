import { Chess } from "./vendor/chess.js";

const main = document.getElementById("main");
const matchId = new URLSearchParams(window.location.search).get("id");
const files = "abcdefgh";
let game;
let initialFen;
let moveHistory = [];
let selectedSquare = null;
let legalTargets = [];

if (!matchId) {
  main.innerHTML = '<p class="notice fail">Arsip pertandingan belum dipilih.</p>';
} else {
  loadMatch(matchId);
}

async function loadMatch(id) {
  try {
    const response = await fetch(`/api/matches/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch {
    main.innerHTML = '<p class="notice fail">Pertandingan tidak ditemukan.</p>';
  }
}

function render(match) {
  initialFen = match.checkpoint_fen;
  resetBoard();
  main.innerHTML = `
    <section class="match-heading">
      <div>
        <p class="eyebrow">Review desk / ${escapeHtml(match.id)}</p>
        <h1>${escapeHtml(match.white)}<span>vs</span>${escapeHtml(match.black)}</h1>
        <p class="muted">${escapeHtml(match.event)}</p>
      </div>
      <span class="status-pill">${escapeHtml(match.status)}</span>
    </section>

    <section class="review-grid">
      <div class="board-card">
        <div class="board-topline"><span>Posisi rekonstruksi</span><span class="side-to-move" id="turn-state">PUTIH JALAN</span></div>
        <div class="chessboard" id="chessboard" role="grid" aria-label="Papan catur interaktif"></div>
        <div class="board-controls">
          <span id="play-state">Klik bidak, lalu pilih kotak tujuan.</span>
          <button class="text-button" id="reset-board" type="button">Reset papan</button>
        </div>
        <div class="fen-readout"><span>FEN</span><code id="fen-readout">${escapeHtml(match.checkpoint_fen)}</code></div>
      </div>

      <aside class="case-card">
        <span class="case-number">MATCH / 0847</span>
        <h2>Keputusan yang diperdebatkan.</h2>
        <p>${escapeHtml(match.summary)}</p>
        <div class="checkpoint-note"><b>Catatan arbiter</b>${escapeHtml(match.checkpoint_note)}</div>
      </aside>
    </section>

    <section class="console-card">
      <div class="console-title"><div><p class="eyebrow">Integrity service</p><h2>Masukkan kelanjutan permainan</h2></div><span class="console-led">ONLINE</span></div>
      <p class="muted">Papan di atas bisa dimainkan untuk mencoba variasi. Saat memakai papan, notasi SAN akan terisi otomatis di sini. Keputusan akhir tetap ada di layanan verifikasi.</p>
      <label for="pgn-input">NOTASI LANGKAH</label>
      <textarea id="pgn-input" spellcheck="false" placeholder="Contoh: 39. Rd1+"></textarea>
      <div class="actions">
        <button class="button secondary" id="check-local" type="button">Muat notasi ke papan</button>
        <button class="button primary" id="submit-verify" type="button">Kirim ke verifikator <span>→</span></button>
      </div>
      <div id="local-result" aria-live="polite"></div>
      <div id="verify-result" aria-live="polite"></div>
    </section>

    <details class="record-card"><summary>Rekam permainan publik <span>+</span></summary><pre>${escapeHtml(match.public_pgn)}</pre></details>`;

  drawBoard();
  document.getElementById("chessboard").addEventListener("click", onBoardClick);
  document.getElementById("reset-board").addEventListener("click", () => {
    resetBoard();
    syncBoard();
    document.getElementById("pgn-input").value = "";
    document.getElementById("verify-result").textContent = "";
    document.getElementById("verify-result").className = "";
    showLocal("neutral", "Papan dikembalikan ke posisi rekonstruksi.");
  });
  document.getElementById("check-local").addEventListener("click", loadNotation);
  document.getElementById("submit-verify").addEventListener("click", () => submitVerify(match.id));
}

function resetBoard() {
  game = new Chess(initialFen);
  moveHistory = [];
  selectedSquare = null;
  legalTargets = [];
}

function onBoardClick(event) {
  const square = event.target.closest(".square")?.dataset.square;
  if (!square) return;

  const legalMove = legalTargets.find(move => move.to === square);
  if (selectedSquare && legalMove) {
    const move = game.move({ from: selectedSquare, to: square, promotion: "q" });
    moveHistory.push(move.san);
    selectedSquare = null;
    legalTargets = [];
    document.getElementById("pgn-input").value = moveHistory.join(" ");
    syncBoard(move);
    showPositionState();
    return;
  }

  const piece = game.get(square);
  if (piece && piece.color === game.turn()) {
    selectedSquare = square;
    legalTargets = game.moves({ square, verbose: true });
    drawBoard();
    document.getElementById("play-state").textContent = `${pieceName(piece)} di ${square}: pilih tujuan yang disorot.`;
    return;
  }

  selectedSquare = null;
  legalTargets = [];
  drawBoard();
  document.getElementById("play-state").textContent = "Pilih bidak dari sisi yang sedang jalan.";
}

function drawBoard(lastMove = null) {
  const board = document.getElementById("chessboard");
  if (!board || !game) return;
  const cells = [];
  game.board().forEach((rank, rankIndex) => rank.forEach((piece, fileIndex) => {
    const square = `${files[fileIndex]}${8 - rankIndex}`;
    const tone = (rankIndex + fileIndex) % 2 ? "dark" : "light";
    const isTarget = legalTargets.some(move => move.to === square);
    const isSelected = selectedSquare === square;
    const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
    const rankLabel = fileIndex === 0 ? `<small class="rank-label">${8 - rankIndex}</small>` : "";
    const fileLabel = rankIndex === 7 ? `<small class="file-label">${files[fileIndex]}</small>` : "";
    const pieceMarkup = piece ? pieceSvg(piece.type, piece.color) : "";
    const name = piece ? `, ${pieceName(piece)}` : ", kosong";
    cells.push(`<button class="square ${tone}${isTarget ? " legal-target" : ""}${isSelected ? " selected" : ""}${isLastMove ? " last-move" : ""}" type="button" role="gridcell" data-square="${square}" aria-label="${square}${name}">${rankLabel}${pieceMarkup}${fileLabel}</button>`);
  }));
  board.innerHTML = cells.join("");
}

function pieceSvg(type, color) {
  const fill = color === "w" ? "#fffdf5" : "#18342a";
  const stroke = color === "w" ? "#496354" : "#0c2119";
  const shapes = {
    p: '<circle cx="50" cy="30" r="14"/><path d="M33 66c2-13 8-22 17-22s15 9 17 22z"/><path d="M26 76h48l5 10H21z"/>',
    r: '<path d="M25 19h10v8h9v-8h12v8h9v-8h10v20H25z"/><path d="M32 42h36l-4 33H36z"/><path d="M23 76h54l4 10H19z"/>',
    n: '<path d="M31 75c2-19-1-34 6-49 6-13 18-17 29-14l-7 14c9 5 13 14 10 25l-9 25H31z"/><circle cx="57" cy="28" r="3" fill="#d9d2bd" stroke="none"/><path d="M25 76h51l5 10H20z"/>',
    b: '<path d="M50 13c13 11 15 25 7 36l-7 9-7-9c-8-11-6-25 7-36z"/><path d="M43 31h14"/><path d="M35 68c2-12 8-19 15-19s13 7 15 19z"/><path d="M24 76h52l5 10H19z"/>',
    q: '<path d="M25 39l3-22 15 15 7-20 7 20 15-15 3 22z"/><circle cx="28" cy="15" r="4"/><circle cx="50" cy="10" r="4"/><circle cx="72" cy="15" r="4"/><path d="M32 43h36l-5 32H37z"/><path d="M22 76h56l4 10H18z"/>',
    k: '<path d="M45 10h10v9h8v8h-8v11c9 7 12 17 8 29H37c-4-12-1-22 8-29V27h-8v-8h8z"/><path d="M24 76h52l5 10H19z"/>',
  };
  return `<svg class="piece ${color === "w" ? "white-piece" : "black-piece"}" viewBox="0 0 100 100" aria-hidden="true" fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round">${shapes[type]}</svg>`;
}

function syncBoard(lastMove = null) {
  drawBoard(lastMove);
  document.getElementById("fen-readout").textContent = game.fen();
  document.getElementById("turn-state").textContent = game.turn() === "w" ? "PUTIH JALAN" : "HITAM JALAN";
  document.getElementById("play-state").textContent = game.turn() === "w" ? "Giliran putih. Pilih bidak untuk bermain." : "Giliran hitam. Pilih bidak untuk bermain.";
}

function loadNotation() {
  const nextGame = new Chess(initialFen);
  const tokens = moveTokens(document.getElementById("pgn-input").value);
  if (!tokens.length) {
    showLocal("fail", "Masukkan minimal satu langkah terlebih dahulu.");
    return;
  }
  try {
    const moves = tokens.map(san => nextGame.move(san).san);
    game = nextGame;
    moveHistory = moves;
    selectedSquare = null;
    legalTargets = [];
    syncBoard();
    showPositionState();
  } catch {
    showLocal("fail", "Papan lokal menolak salah satu langkah tersebut.");
  }
}

function showPositionState() {
  if (game.isCheckmate()) {
    showLocal("mate", "Papan lokal: posisi ini skakmat.");
  } else if (game.isCheck()) {
    showLocal("check", "Papan lokal: ini hanya skak, masih ada pertahanan.");
  } else {
    showLocal("neutral", `Papan lokal: ${game.turn() === "w" ? "putih" : "hitam"} jalan.`);
  }
}

function showLocal(kind, message) {
  const result = document.getElementById("local-result");
  result.className = `notice ${kind}`;
  result.textContent = message;
}

async function submitVerify(id) {
  const result = document.getElementById("verify-result");
  const button = document.getElementById("submit-verify");
  button.disabled = true;
  result.className = "notice neutral";
  result.textContent = "Menghubungi Match Integrity Service…";
  try {
    const response = await fetch(`/api/matches/${encodeURIComponent(id)}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pgn: document.getElementById("pgn-input").value.trim() }),
    });
    const data = await response.json();
    if (data.ok) {
      result.className = "notice success";
      result.innerHTML = `${escapeHtml(data.result)}<code class="flag-box">${escapeHtml(data.flag)}</code>`;
    } else {
      result.className = "notice fail";
      result.textContent = data.error || "Verifikasi ditolak.";
    }
  } catch {
    result.className = "notice fail";
    result.textContent = "Layanan verifikasi tidak merespons.";
  } finally {
    button.disabled = false;
  }
}

function pieceName(piece) {
  const names = { p: "pion", r: "benteng", n: "kuda", b: "gajah", q: "menteri", k: "raja" };
  return `${names[piece.type]} ${piece.color === "w" ? "putih" : "hitam"}`;
}

function moveTokens(text) {
  return text.replace(/\{[^}]*\}/g, " ").replace(/\d+\.(\.\.)?/g, " ").split(/\s+/)
    .filter(token => token && !["1-0", "0-1", "1/2-1/2", "*"].includes(token));
}

function escapeHtml(value) {
  const node = document.createElement("span");
  node.textContent = value ?? "";
  return node.innerHTML;
}
