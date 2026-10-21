import * as THREE from '/vendor/three.module.js';
import {
  START3,
  ROOMS3,
  OBSTACLES3,
  FURNITURE3,
  NOTE_SPOTS,
  FINAL_SPOT,
} from './world.js';

const $ = id => document.getElementById(id);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const arrivedFromDoor = params.get('from') === 'unsent-07';

const scene2d = $('scene2d');
const ctx2d = scene2d.getContext('2d');
const scene3d = $('scene3d');
ctx2d.imageSmoothingEnabled = false;

const ui = {
  hud: $('hud'),
  roomLabel: $('room-label'),
  objective: $('objective'),
  notesCount: $('notes-count'),
  mute: $('mute'),
  fullscreen: $('fullscreen'),
  crosshair: $('crosshair'),
  prompt: $('prompt'),
  toast: $('toast'),
  controls: $('controls'),
  controlsText: $('controls-text'),
  staminaWrap: $('stamina-wrap'),
  staminaBar: $('stamina-bar'),
  dialogue: $('dialogue'),
  dialogueName: $('dialogue-name'),
  dialogueText: $('dialogue-text'),
  note: $('note'),
  noteKicker: $('note-kicker'),
  noteTitle: $('note-title'),
  noteBody: $('note-body'),
  noteExtra: $('note-extra'),
  noteHint: $('note-hint'),
  pause: $('pause'),
  fade: $('fade'),
  fadeText: $('fade-text'),
  start: $('start'),
  startSub: $('start-sub'),
  startButton: $('start-button'),
  startNote: $('start-note'),
  focusLost: $('focus-lost'),
  focusReturn: $('focus-return'),
};

const state = {
  phase: 'start',
  started: false,
  paused: false,
  dialogueOpen: false,
  noteOpen: false,
  transitioning: false,
  muted: false,
  talked: new Set(),
  looked: new Set(),
  notes: new Set(),
  room: 'the small room',
  visitedRooms: new Set(),
  nextCreak: 0,
  nextKnock: 0,
  figureSeen: false,
  near2d: null,
  nearDoor: false,
  near3d: null,
  finalSpawned: false,
  finalRead: false,
  resetInProgress: false,
  resetDone: false,
  lastFrame: 0,
  time: 0,
};

let requests = Promise.resolve();
let movementPath = [];
let syncing = false;
function gameRequest(endpoint, data = {}) {
  const request = requests.then(async () => {
    const response = await fetch('/api/game/' + endpoint, { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The room could not be reached.');
    return result;
  });
  requests = request.catch(() => {});
  return request;
}
function syncMovement() {
  if (!movementPath.length) return requests;
  const path = movementPath;
  movementPath = [];
  return gameRequest('progress', { action: 'move', path });
}
function queuePosition(force = false) {
  if (!state.started || state.transitioning || (state.paused && !force)) return;
  let x;
  let z;
  if (state.phase === '2d') {
    x = player2.x;
    z = player2.y;
  } else if (state.phase === '3d') {
    x = player3.pos.x;
    z = player3.pos.z;
  } else {
    return;
  }
  const last = movementPath[movementPath.length - 1];
  if (!last || Math.hypot(x - last.x, z - last.z) > 0.0001) {
    movementPath.push({ x, z });
    if (movementPath.length > 240) movementPath.shift();
  }
}
async function gameAction(action, id) {
  queuePosition(true);
  await syncMovement();
  return gameRequest('progress', { action, id });
}
setInterval(async () => {
  if (!state.started || syncing || state.transitioning || state.paused) return;
  queuePosition();
  syncing = true;
  try { await syncMovement(); } catch (error) { toast(error.message); }
  finally { syncing = false; }
}, 500);

const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  shift: false,
};

/* ------------------------------------------------------------------ */
/* sound                                                              */
/* ------------------------------------------------------------------ */

class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambient = [];
    this.muted = false;
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.22;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.05);
    }
  }

  tone(freq, duration = 0.08, type = 'sine', volume = 0.05, when = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  noise(duration = 0.08, volume = 0.035, cutoff = 1200) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t);
    source.stop(t + duration + 0.02);
  }

  blip() {
    this.tone(410 + Math.random() * 40, 0.035, 'square', 0.016);
  }

  chime() {
    this.tone(523.25, 0.5, 'sine', 0.045);
    this.tone(659.25, 0.6, 'sine', 0.03, 0.08);
    this.tone(783.99, 0.8, 'sine', 0.022, 0.16);
  }

  step() {
    this.noise(0.055, 0.022, 700);
  }

  transition() {
    this.tone(110, 1.4, 'sine', 0.035);
    this.tone(164.81, 1.2, 'triangle', 0.018, 0.1);
  }

  stopAmbient() {
    if (!this.ctx) return;
    for (const node of this.ambient) {
      try { node.stop(); } catch { /* already stopped */ }
      try { node.disconnect(); } catch { /* already disconnected */ }
    }
    this.ambient = [];
  }

  ambient2D() {
    this.start();
    this.stopAmbient();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [
      { freq: 130.81, type: 'triangle', gain: 0.014 },
      { freq: 196.0, type: 'sine', gain: 0.011 },
      { freq: 261.63, type: 'sine', gain: 0.007 },
    ];
    for (const note of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      osc.type = note.type;
      osc.frequency.value = note.freq;
      gain.gain.value = note.gain;
      lfo.frequency.value = 0.07 + Math.random() * 0.05;
      lfoGain.gain.value = note.gain * 0.35;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      lfo.start(now);
      this.ambient.push(osc, lfo, gain);
    }
  }

  ambient3D() {
    this.start();
    this.stopAmbient();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [
      { freq: 55.0, type: 'sine', gain: 0.022 },
      { freq: 82.41, type: 'triangle', gain: 0.012 },
      { freq: 110.0, type: 'sine', gain: 0.008 },
      { freq: 164.81, type: 'sine', gain: 0.0045 },
    ];
    for (const note of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      osc.type = note.type;
      osc.frequency.value = note.freq;
      osc.detune.value = (Math.random() - 0.5) * 7;
      gain.gain.value = note.gain;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      this.ambient.push(osc, gain, filter);
    }
    // Room tone: a slow, filtered brown-noise bed under the drone.
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * 4));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    filter.Q.value = 0.65;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    this.ambient.push(source, filter, gain);
  }

  creak() {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(86 + Math.random() * 30, t);
    osc.frequency.exponentialRampToValueAtTime(42 + Math.random() * 18, t + 1.4);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, t);
    filter.frequency.exponentialRampToValueAtTime(130, t + 1.3);
    filter.Q.value = 2.2;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.035, t + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  knock() {
    if (!this.ctx || !this.master || this.muted) return;
    this.tone(52, 0.22, 'sine', 0.05);
    this.tone(43, 0.3, 'sine', 0.028, 0.08);
    this.noise(0.16, 0.018, 340);
  }

  whisper() {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * 1.8));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.5;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, t);
    filter.frequency.linearRampToValueAtTime(720, t + 1.4);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.022;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t);
    source.stop(t + 1.8);
  }
}

const sound = new Sound();

/* ------------------------------------------------------------------ */
/* tiny UI helpers                                                    */
/* ------------------------------------------------------------------ */

function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }

let toastTimer = 0;
function toast(message, length = 2300) {
  ui.toast.textContent = message;
  ui.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove('show'), length);
}

function setPrompt(text) {
  if (!text) {
    hide(ui.prompt);
    ui.prompt.textContent = '';
    return;
  }
  ui.prompt.textContent = text;
  show(ui.prompt);
}

function requestGameFullscreen() {
  if (document.fullscreenElement) return Promise.resolve();
  const target = document.getElementById('game-root');
  if (!target || !target.requestFullscreen) return Promise.resolve();
  try {
    const request = target.requestFullscreen({ navigationUI: 'hide' });
    return request && typeof request.catch === 'function' ? request.catch(() => {}) : Promise.resolve();
  } catch {
    return Promise.resolve();
  }
}

async function lockGameKeyboard() {
  if (!document.fullscreenElement || !navigator.keyboard?.lock) return;
  try {
    await navigator.keyboard.lock([
      'Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF',
      'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    ]);
  } catch {
    // Keyboard lock is an enhancement. Holding Esc still leaves fullscreen
    // normally where the browser does not support it.
  }
}

async function toggleGameFullscreen() {
  try {
    if (document.fullscreenElement) {
      navigator.keyboard?.unlock?.();
      await document.exitFullscreen?.();
    } else {
      await requestGameFullscreen();
    }
  } catch {
    // Browsers can refuse fullscreen outside a gesture. The button is a gesture.
  }
}

function updateFullscreenUi() {
  const active = Boolean(document.fullscreenElement);
  if (!ui.fullscreen) return;
  ui.fullscreen.textContent = active ? 'exit fullscreen' : 'fullscreen';
  ui.fullscreen.setAttribute('aria-pressed', String(active));
  if (active) lockGameKeyboard();
  else navigator.keyboard?.unlock?.();
}

function updateHud() {
  if (state.phase === '2d') {
    ui.notesCount.textContent = `${state.talked.size} / 3`;
    ui.objective.textContent = state.talked.size < 3 ? 'talk to your friends · look around' : 'the small door is open';
  } else if (state.phase === '3d') {
    ui.notesCount.textContent = `${state.notes.size} / 10`;
    ui.objective.textContent = state.notes.size < 10 ? 'find the things she left behind' : 'the last page is by the door';
  }
}

function resetKeys() {
  keys.up = false;
  keys.down = false;
  keys.left = false;
  keys.right = false;
  keys.shift = false;
}

/* ------------------------------------------------------------------ */
/* input                                                              */
/* ------------------------------------------------------------------ */

document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();

  if (key === 'w' || key === 'arrowup') keys.up = true;
  if (key === 's' || key === 'arrowdown') keys.down = true;
  if (key === 'a' || key === 'arrowleft') keys.left = true;
  if (key === 'd' || key === 'arrowright') keys.right = true;
  if (key === 'shift') keys.shift = true;

  if (key === 'f' && !event.repeat) {
    event.preventDefault();
    toggleGameFullscreen();
  }

  if (key === 'e') {
    if (state.dialogueOpen) { advanceDialogue(); return; }
    if (state.noteOpen) { closeNote(); return; }
    if (state.phase === '2d') interact2D();
    if (state.phase === '3d') interact3D();
  }

  if (key === 'escape' && state.noteOpen) closeNote();
});

document.addEventListener('keyup', event => {
  const key = event.key.toLowerCase();
  if (key === 'w' || key === 'arrowup') keys.up = false;
  if (key === 's' || key === 'arrowdown') keys.down = false;
  if (key === 'a' || key === 'arrowleft') keys.left = false;
  if (key === 'd' || key === 'arrowright') keys.right = false;
  if (key === 'shift') keys.shift = false;
});

window.addEventListener('blur', () => {
  resetKeys();
  scheduleFocusReset();
});

window.addEventListener('focus', () => {
  if (state.phase !== '3d' && state.started && !state.resetInProgress && !state.resetDone) {
    state.paused = false;
  }
});

let focusResetTimer = 0;
function scheduleFocusReset() {
  window.clearTimeout(focusResetTimer);
  focusResetTimer = window.setTimeout(() => {
    if (document.hidden || !document.hasFocus()) resetLostFocus();
  }, 280);
}

async function resetLostFocus() {
  if (!state.started || state.resetInProgress || state.resetDone) return;
  // Only the 3D house is the fullscreen-locked, no-skipping room this guards.
  // Losing focus in the 2D lobby (chatting to friends) shouldn't wipe the run.
  if (state.phase !== '3d') { state.paused = true; resetKeys(); return; }
  state.resetInProgress = true;
  state.paused = true;
  resetKeys();
  setPrompt('');
  sound.stopAmbient();
  if (ui.focusLost) show(ui.focusLost);
  try { await gameRequest('reset'); } catch { /* keep the black screen regardless */ }
  state.resetDone = true;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetLostFocus();
});

if (ui.focusReturn) {
  ui.focusReturn.addEventListener('click', () => {
    navigator.keyboard?.unlock?.();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    location.reload();
  });
}

/* ------------------------------------------------------------------ */
/* dialogue                                                           */
/* ------------------------------------------------------------------ */

let dialogueState = null;

function startDialogue(name, lines, onEnd) {
  if (state.dialogueOpen) return;
  state.dialogueOpen = true;
  state.paused = true;
  ui.dialogueName.textContent = name;
  ui.dialogueText.textContent = '';
  show(ui.dialogue);
  dialogueState = {
    lines,
    index: 0,
    typing: false,
    full: '',
    shown: 0,
    timer: 0,
    onEnd,
  };
  showDialogueLine();
}

function showDialogueLine() {
  if (!dialogueState) return;
  const line = dialogueState.lines[dialogueState.index] || '';
  window.clearInterval(dialogueState.timer);
  dialogueState.full = line;
  dialogueState.shown = 0;
  dialogueState.typing = true;
  ui.dialogueText.textContent = '';
  dialogueState.timer = window.setInterval(() => {
    if (!dialogueState) return;
    dialogueState.shown += 1;
    ui.dialogueText.textContent = line.slice(0, dialogueState.shown);
    if (dialogueState.shown % 4 === 0) sound.blip();
    if (dialogueState.shown >= line.length) {
      window.clearInterval(dialogueState.timer);
      dialogueState.typing = false;
    }
  }, 24);
}

function advanceDialogue() {
  if (!dialogueState) return;
  if (dialogueState.typing) {
    window.clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    dialogueState.shown = dialogueState.full.length;
    ui.dialogueText.textContent = dialogueState.full;
    return;
  }
  dialogueState.index += 1;
  if (dialogueState.index >= dialogueState.lines.length) {
    endDialogue();
    return;
  }
  showDialogueLine();
}

function endDialogue() {
  if (!dialogueState) return;
  window.clearInterval(dialogueState.timer);
  const callback = dialogueState.onEnd;
  dialogueState = null;
  state.dialogueOpen = false;
  hide(ui.dialogue);
  state.paused = false;
  if (callback) callback();
}

ui.dialogue.addEventListener('click', advanceDialogue);

/* ------------------------------------------------------------------ */
/* note overlay                                                       */
/* ------------------------------------------------------------------ */

function noteParagraphs(container, paragraphs) {
  container.replaceChildren();
  for (const paragraph of paragraphs) {
    const p = document.createElement('p');
    p.textContent = paragraph;
    container.append(p);
  }
}

function showNoteCard({ kicker, title, body, extra, hint = 'E / click to close' }) {
  ui.noteKicker.textContent = kicker;
  ui.noteTitle.textContent = title;
  noteParagraphs(ui.noteBody, body);
  ui.noteExtra.replaceChildren();
  if (extra) {
    const line = document.createElement('div');
    line.textContent = extra.label || '';
    ui.noteExtra.append(line);
    if (extra.code) {
      const code = document.createElement('code');
      code.textContent = extra.code;
      ui.noteExtra.append(code);
    }
    if (extra.note) {
      const note = document.createElement('div');
      note.textContent = extra.note;
      ui.noteExtra.append(note);
    }
  }
  ui.noteHint.textContent = hint;
  show(ui.note);
}

function closeNote() {
  if (!state.noteOpen) return;
  const note = activeNote3;
  activeNote3 = null;
  state.noteOpen = false;
  hide(ui.note);
  state.paused = false;
  if (!note) return;
  if (note.userData.final) {
    state.finalRead = true;
    toast('you read the last page.');
  } else {
    collectNote(note);
  }
}

function openNote(note) {
  if (state.noteOpen || state.dialogueOpen) return;
  state.noteOpen = true;
  state.paused = true;
  activeNote3 = note;
  setPrompt('');
  if (note.userData.final) {
    openFinalNote(note);
    return;
  }
  showNoteCard({
    kicker: 'for mau',
    title: note.userData.title,
    body: note.userData.body,
    extra: { note: '— ley' },
  });
}

async function collectNote(note) {
  if (note.userData.collected) return;
  try { await gameAction('note', note.userData.id); }
  catch (error) { toast(error.message); return; }
  note.userData.collected = true;
  note.visible = false;
  state.notes.add(note.userData.id);
  sound.chime();
  updateHud();
  toast(`one small thing remembered · ${state.notes.size} / 10`);
  if (state.notes.size >= 10 && !state.finalSpawned) {
    window.setTimeout(spawnFinalNote, 500);
  }
}

ui.note.addEventListener('click', event => {
  if (event.target.closest('.note-paper') && !event.target.closest('.note-footer')) return;
  closeNote();
});
ui.noteHint.addEventListener('click', closeNote);

/* ------------------------------------------------------------------ */
/* 2D room                                                            */
/* ------------------------------------------------------------------ */

const W2 = 640;
const H2 = 360;
const room2 = { left: 38, right: 602, top: 88, bottom: 338 };
const door2 = { x: 314, y: 70 };
const player2 = { x: 342, y: 300, dir: 1, walk: 0, moving: false };

const people2 = {
  ley: {
    name: 'ley',
    label: 'ley',
    x: 510,
    y: 178,
    dir: -1,
    lines: [
      'mau. you came.',
      "i wasn't sure you'd open it.",
      'i made this room the size i remember. before everything got big.',
      "there's a door i want to show you. it's small. you have to look.",
    ],
    again: [
      'you found the small things. now look at the wall.',
      "i'll be right here. i'm not going anywhere.",
    ],
  },
  joe: {
    name: 'joe',
    label: 'joe',
    x: 244,
    y: 244,
    dir: 1,
    lines: [
      'mau! you found it. she has been weird all week.',
      'she kept asking if i remembered the photo. the one with my eyes closed and cing as a blur.',
      "if she shows you something, don't make a big deal. just look. that's what she needs.",
    ],
    again: [
      'i brought snacks. they are in the other room. probably.',
      "the tiny door is behind you. or in front of you. i forget. that's kind of the point.",
    ],
  },
  cing: {
    name: 'cing',
    label: 'cing',
    x: 186,
    y: 122,
    dir: 1,
    lines: [
      'mrrp. you smell like the archive.',
      'she has been sleeping on the keyboard. the screen still says 2024.',
      'the small door smells like paper. old paper. the kind she keeps.',
    ],
    again: [
      'mrrp.',
      'you are taking too long. i have important business.',
    ],
  },
};

// The small room is a miniature of the big room. These are the things Mau
// remembers first; the notes in the 3D room are the same objects, years later.
const objects2 = {
  window: {
    label: 'the window',
    x: 112,
    y: 204,
    lines: [
      'the window is open. it is always open.',
      "ley says a room should be able to breathe. i think she means her.",
    ],
  },
  photo: {
    label: 'the photo',
    x: 246,
    y: 150,
    lines: [
      "the group photo from joe's birthday. i took this one.",
      "joe's eyes are closed. cing is a blur. ley is doing a peace sign, obviously.",
      "she said it was the best one because it looked real.",
    ],
  },
  calendar: {
    label: 'the calendar',
    x: 414,
    y: 150,
    lines: [
      'a paper calendar. some days are circled in yellow. some are crossed out in black.',
      'i never asked about the black ones. i just kept showing up.',
    ],
  },
  cup: {
    label: 'the cups',
    x: 574,
    y: 176,
    lines: [
      'two cups on the desk. one is still warm.',
      'ley always makes tea for two and then remembers i only drink coffee.',
      'she drinks both. she says it is a waste to let it go cold.',
    ],
  },
  speaker: {
    label: 'the speaker',
    x: 342,
    y: 220,
    lines: [
      "a small speaker with a tape in it. joe's handwriting on the label.",
      'the label says: ley — 2:16 AM — do not post.',
      'i have not listened to it. i think i am supposed to say that.',
    ],
  },
};

const furniture2 = [
  { x: 44, y: 96, w: 150, h: 86, kind: 'bed' },
  { x: 470, y: 96, w: 132, h: 62, kind: 'desk' },
];

const motes2 = Array.from({ length: 28 }, () => ({
  x: 20 + Math.random() * 600,
  y: 100 + Math.random() * 230,
  speed: 3 + Math.random() * 7,
  phase: Math.random() * Math.PI * 2,
  size: Math.random() > 0.75 ? 2 : 1,
}));

function rect(x, y, w, h, color) {
  ctx2d.fillStyle = color;
  ctx2d.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxRect(x, y, w, h, color) {
  rect(x, y, w, h, color);
}

function drawMau2D(x, y, dir, walk) {
  ctx2d.save();
  ctx2d.translate(Math.round(x), Math.round(y));
  ctx2d.fillStyle = 'rgba(0,0,0,.28)';
  ctx2d.beginPath();
  ctx2d.ellipse(0, 1, 11, 3.5, 0, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.scale(dir < 0 ? -1 : 1, 1);
  const bob = walk ? Math.round(Math.sin(walk * 9) * 1.5) : 0;

  pxRect(-7, -10 + bob, 4, 9, '#1a1a24');
  pxRect(3, -10 + bob, 4, 9, '#1a1a24');
  pxRect(-9, -2 + bob, 6, 3, '#e0e0ea');
  pxRect(3, -2 + bob, 6, 3, '#e0e0ea');
  pxRect(-8, 0 + bob, 5, 2, '#4361ee');
  pxRect(3, 0 + bob, 5, 2, '#4361ee');

  pxRect(-8, -28 + bob, 16, 18, '#0d0d14');
  pxRect(-10, -27 + bob, 3, 12, '#0d0d14');
  pxRect(7, -27 + bob, 3, 12, '#0d0d14');
  pxRect(-10, -15 + bob, 3, 4, '#fedbc7');
  pxRect(7, -15 + bob, 3, 4, '#fedbc7');
  pxRect(-4, -23 + bob, 8, 2, '#f5f5fa');
  pxRect(-1, -21 + bob, 2, 6, '#f5f5fa');
  pxRect(-4, -18 + bob, 8, 2, '#ff3366');

  pxRect(-7, -38 + bob, 14, 12, '#fedbc7');
  pxRect(-9, -41 + bob, 18, 8, '#f5f5fa');
  pxRect(-10, -36 + bob, 3, 11, '#f5f5fa');
  pxRect(7, -36 + bob, 3, 11, '#f5f5fa');
  pxRect(-8, -43 + bob, 16, 4, '#ffffff');
  pxRect(-6, -41 + bob, 3, 3, '#ececf8');
  pxRect(3, -41 + bob, 3, 3, '#ececf8');

  pxRect(-4, -33 + bob, 3, 3, '#1e3a8a');
  pxRect(-3, -32 + bob, 1, 1, '#f59e0b');
  pxRect(2, -33 + bob, 3, 3, '#1e3a8a');
  pxRect(3, -32 + bob, 1, 1, '#f59e0b');
  pxRect(-1, -29 + bob, 3, 1, '#b91c1c');
  ctx2d.restore();
}

function drawLey2D(x, y, dir, walk) {
  ctx2d.save();
  ctx2d.translate(Math.round(x), Math.round(y));
  ctx2d.fillStyle = 'rgba(0,0,0,.26)';
  ctx2d.beginPath();
  ctx2d.ellipse(0, 1, 10, 3.5, 0, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.scale(dir < 0 ? -1 : 1, 1);
  const bob = walk ? Math.round(Math.sin(walk * 8) * 1.3) : 0;

  pxRect(-6, -10 + bob, 4, 9, '#f2d3b8');
  pxRect(3, -10 + bob, 4, 9, '#f2d3b8');
  pxRect(-8, -2 + bob, 5, 3, '#c94848');
  pxRect(3, -2 + bob, 5, 3, '#c94848');

  pxRect(-7, -25 + bob, 14, 17, '#f6cc5f');
  pxRect(-9, -24 + bob, 3, 13, '#f6cc5f');
  pxRect(6, -24 + bob, 3, 13, '#f6cc5f');
  pxRect(-8, -9 + bob, 16, 5, '#fffdf7');
  pxRect(-9, -14 + bob, 3, 4, '#f2d3b8');
  pxRect(6, -14 + bob, 3, 4, '#f2d3b8');
  pxRect(-3, -24 + bob, 7, 2, '#fffdf7');
  pxRect(-1, -22 + bob, 2, 8, '#fffdf7');
  pxRect(-5, -18 + bob, 2, 2, '#e8a93e');
  pxRect(3, -18 + bob, 2, 2, '#e8a93e');

  pxRect(-7, -37 + bob, 14, 13, '#f2d3b8');
  pxRect(-9, -39 + bob, 18, 7, '#e89a72');
  pxRect(-10, -35 + bob, 3, 13, '#e89a72');
  pxRect(7, -35 + bob, 3, 13, '#e89a72');
  pxRect(-8, -42 + bob, 16, 4, '#f0aa82');
  pxRect(-11, -24 + bob, 3, 11, '#d98663');
  pxRect(8, -24 + bob, 3, 11, '#d98663');
  pxRect(-10, -15 + bob, 2, 4, '#b96b4f');
  pxRect(8, -15 + bob, 2, 4, '#b96b4f');
  pxRect(-9, -40 + bob, 4, 4, '#ffd36e');
  pxRect(5, -40 + bob, 4, 4, '#ffd36e');

  pxRect(-4, -32 + bob, 3, 3, '#4a2e3e');
  pxRect(2, -32 + bob, 3, 3, '#4a2e3e');
  pxRect(-3, -31 + bob, 1, 1, '#ffffff');
  pxRect(3, -31 + bob, 1, 1, '#ffffff');
  pxRect(-5, -28 + bob, 2, 1, '#ef8fa7');
  pxRect(4, -28 + bob, 2, 1, '#ef8fa7');
  pxRect(-1, -27 + bob, 3, 1, '#b94f60');

  // one hand held up in a peace sign
  pxRect(8, -23 + bob, 2, 6, '#f2d3b8');
  pxRect(7, -29 + bob, 1, 5, '#f2d3b8');
  pxRect(10, -29 + bob, 1, 5, '#f2d3b8');
  ctx2d.restore();
}

function drawJoe2D(x, y, dir, walk) {
  ctx2d.save();
  ctx2d.translate(Math.round(x), Math.round(y));
  ctx2d.fillStyle = 'rgba(0,0,0,.26)';
  ctx2d.beginPath();
  ctx2d.ellipse(0, 1, 11, 3.5, 0, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.scale(dir < 0 ? -1 : 1, 1);
  const bob = walk ? Math.round(Math.sin(walk * 8.5) * 1.4) : 0;

  pxRect(-7, -10 + bob, 4, 9, '#27272a');
  pxRect(3, -10 + bob, 4, 9, '#27272a');
  pxRect(-8, -2 + bob, 5, 3, '#09090b');
  pxRect(3, -2 + bob, 5, 3, '#09090b');

  pxRect(-8, -27 + bob, 16, 17, '#f4f4f5');
  pxRect(-10, -26 + bob, 3, 12, '#f4f4f5');
  pxRect(7, -26 + bob, 3, 12, '#f4f4f5');
  pxRect(-4, -22 + bob, 8, 4, '#38bdf8');
  pxRect(-5, -20 + bob, 10, 3, '#38bdf8');
  pxRect(2, -18 + bob, 5, 3, '#7dd3fc');
  pxRect(-10, -14 + bob, 3, 4, '#fed7aa');
  pxRect(7, -14 + bob, 3, 4, '#fed7aa');

  pxRect(-7, -37 + bob, 14, 12, '#fed7aa');
  pxRect(-9, -40 + bob, 18, 8, '#ffffff');
  pxRect(-10, -35 + bob, 3, 9, '#ffffff');
  pxRect(7, -35 + bob, 3, 9, '#ffffff');
  pxRect(-8, -42 + bob, 16, 4, '#e4e4e7');
  pxRect(8, -22 + bob, 4, 6, '#ffffff');
  pxRect(9, -16 + bob, 3, 5, '#e4e4e7');
  pxRect(10, -11 + bob, 2, 3, '#38bdf8');

  pxRect(-4, -32 + bob, 3, 2, '#38bdf8');
  pxRect(-4, -33 + bob, 3, 1, '#18181b');
  pxRect(2, -32 + bob, 3, 2, '#38bdf8');
  pxRect(2, -33 + bob, 3, 1, '#18181b');
  pxRect(-1, -28 + bob, 3, 1, '#b45309');
  pxRect(-10, -30 + bob, 1, 2, '#eab308');
  pxRect(-10, -28 + bob, 1, 4, '#facc15');
  ctx2d.restore();
}

function drawCing2D(x, y, dir, walk) {
  ctx2d.save();
  ctx2d.translate(Math.round(x), Math.round(y));
  ctx2d.fillStyle = 'rgba(0,0,0,.22)';
  ctx2d.beginPath();
  ctx2d.ellipse(0, 1, 13, 3, 0, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.scale(0.9, 0.9);
  const bob = walk ? Math.round(Math.sin(walk * 3) * 1) : 0;

  pxRect(-12, -12 + bob, 24, 12, '#0f1016');
  pxRect(-10, -18 + bob, 20, 10, '#0f1016');
  pxRect(-9, -22 + bob, 5, 6, '#0f1016');
  pxRect(4, -22 + bob, 5, 6, '#0f1016');
  pxRect(-8, -20 + bob, 3, 4, '#f472b6');
  pxRect(5, -20 + bob, 3, 4, '#f472b6');
  pxRect(-8, -15 + bob, 5, 5, '#ea580c');
  pxRect(3, -15 + bob, 5, 5, '#ea580c');
  pxRect(-7, -14 + bob, 3, 3, '#fbbf24');
  pxRect(4, -14 + bob, 3, 3, '#fbbf24');
  pxRect(-6, -13 + bob, 1, 2, '#111827');
  pxRect(5, -13 + bob, 1, 2, '#111827');
  pxRect(-1, -10 + bob, 2, 1, '#fb7185');
  pxRect(-6, -8 + bob, 4, 2, '#151520');
  pxRect(2, -8 + bob, 4, 2, '#151520');
  // lightning tail
  pxRect(12, -9 + bob, 4, 3, '#fde047');
  pxRect(15, -13 + bob, 3, 4, '#fde047');
  pxRect(17, -18 + bob, 3, 5, '#fde047');
  ctx2d.restore();
}

function drawWindow2D() {
  const x = 64, y = 14, w = 96, h = 56;
  const sky = ctx2d.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, '#16233d');
  sky.addColorStop(1, '#28304f');
  ctx2d.fillStyle = sky;
  ctx2d.fillRect(x, y, w, h);
  ctx2d.fillStyle = '#f5e6b0';
  ctx2d.beginPath();
  ctx2d.arc(x + 73, y + 18, 9, 0, Math.PI * 2);
  ctx2d.fill();
  for (let i = 0; i < 7; i += 1) {
    pxRect(x + 8 + ((i * 17) % 77), y + 7 + ((i * 11) % 40), 2, 2, '#dce9ff');
  }
  ctx2d.strokeStyle = '#6b4a3c';
  ctx2d.lineWidth = 4;
  ctx2d.strokeRect(x, y, w, h);
  ctx2d.strokeStyle = '#9c7762';
  ctx2d.lineWidth = 2;
  ctx2d.beginPath();
  ctx2d.moveTo(x + w / 2, y);
  ctx2d.lineTo(x + w / 2, y + h);
  ctx2d.moveTo(x, y + h / 2);
  ctx2d.lineTo(x + w, y + h / 2);
  ctx2d.stroke();
  // curtains
  ctx2d.fillStyle = '#a95d72';
  ctx2d.fillRect(x - 10, y - 4, 12, h + 12);
  ctx2d.fillRect(x + w - 2, y - 4, 12, h + 12);
  ctx2d.fillStyle = '#c47b8e';
  ctx2d.fillRect(x - 8, y - 2, 4, h + 8);
  ctx2d.fillRect(x + w + 2, y - 2, 4, h + 8);
}

function drawPoster2D() {
  const x = 432, y = 12, w = 54, h = 62;
  rect(x - 2, y - 2, w + 4, h + 4, '#2b2133');
  rect(x, y, w, h, '#f3d7a5');
  rect(x + 5, y + 6, w - 10, 3, '#6b3552');
  rect(x + 7, y + 13, w - 14, 2, '#9a6b72');
  // tiny door drawing
  rect(x + 19, y + 23, 16, 25, '#8d5d8f');
  rect(x + 22, y + 26, 10, 19, '#c79bd1');
  rect(x + 29, y + 35, 2, 2, '#ffe58a');
  rect(x + 18, y + 48, 18, 2, '#6b3552');
  ctx2d.fillStyle = '#6b3552';
  ctx2d.font = '7px "Courier New", monospace';
  ctx2d.textAlign = 'center';
  ctx2d.fillText('SMALL', x + w / 2, y + 55);
  ctx2d.fillText('DOORS', x + w / 2, y + 61);
  ctx2d.textAlign = 'left';
}

function drawTinyDoor2D() {
  const x = 300, y = 34, w = 28, h = 54;
  const allTalked = state.talked.size >= 3;
  if (allTalked) {
    ctx2d.save();
    const glow = ctx2d.createRadialGradient(x + w / 2, y + h, 4, x + w / 2, y + h, 48);
    glow.addColorStop(0, 'rgba(255, 216, 138, .42)');
    glow.addColorStop(1, 'rgba(255, 216, 138, 0)');
    ctx2d.fillStyle = glow;
    ctx2d.fillRect(x - 40, y - 20, w + 80, h + 60);
    ctx2d.restore();
  }
  rect(x - 3, y - 2, w + 6, h + 2, '#5c3c62');
  rect(x, y, w, h, '#7f517f');
  rect(x + 4, y + 4, w - 8, h - 6, '#a66ea7');
  rect(x + 6, y + 6, 2, h - 10, '#c58fc5');
  rect(x + 20, y + 27, 3, 3, '#ffe58a');
  rect(x - 5, y + h, w + 10, 3, '#3b263e');
  if (allTalked) {
    ctx2d.fillStyle = '#ffe58a';
    ctx2d.font = '6px "Courier New", monospace';
    ctx2d.textAlign = 'center';
    ctx2d.fillText('open?', x + w / 2, y + h + 12);
    ctx2d.textAlign = 'left';
  }
}

function drawBed2D() {
  const x = 44, y = 96, w = 150, h = 86;
  ctx2d.fillStyle = 'rgba(0,0,0,.22)';
  ctx2d.fillRect(x + 5, y + h - 2, w - 4, 7);
  rect(x - 3, y - 4, w + 6, h + 8, '#5c3c2f');
  rect(x, y, w, h, '#8a5a45');
  rect(x + 5, y + 5, w - 10, h - 10, '#c79a8f');
  rect(x + 5, y + 5, w - 10, 22, '#f2d9cf');
  rect(x + 12, y + 10, 42, 13, '#fff5ec');
  rect(x + 16, y + 13, 34, 6, '#e8c9bf');
  rect(x + 5, y + 27, w - 10, h - 32, '#a65b76');
  rect(x + 9, y + 31, 18, 2, '#c47b92');
  rect(x + 15, y + 36, 20, 2, '#c47b92');
  rect(x + 44, y + 31, 18, 2, '#c47b92');
  rect(x + 70, y + 36, 16, 2, '#c47b92');
  // plush cat-ish lump on blanket
  rect(x + 102, y + 44, 26, 19, '#6d4350');
  rect(x + 108, y + 39, 14, 10, '#6d4350');
  rect(x + 110, y + 35, 4, 6, '#6d4350');
  rect(x + 118, y + 35, 4, 6, '#6d4350');
}

function drawDesk2D() {
  const x = 470, y = 96, w = 132, h = 62;
  ctx2d.fillStyle = 'rgba(0,0,0,.22)';
  ctx2d.fillRect(x + 4, y + h - 2, w - 4, 7);
  rect(x, y, w, 9, '#6c4939');
  rect(x + 4, y + 7, 8, h - 8, '#5c3c2f');
  rect(x + w - 12, y + 7, 8, h - 8, '#5c3c2f');
  rect(x + 16, y + 9, w - 32, h - 14, '#7b5544');
  // monitor
  rect(x + 28, y + 13, 52, 31, '#1b1b22');
  rect(x + 32, y + 17, 44, 23, '#243c58');
  rect(x + 36, y + 21, 17, 2, '#8ec6ff');
  rect(x + 36, y + 26, 26, 2, '#8ec6ff');
  rect(x + 36, y + 31, 21, 2, '#ffb0c8');
  rect(x + 49, y + 44, 10, 4, '#1b1b22');
  rect(x + 53, y + 48, 2, 7, '#1b1b22');
  rect(x + 45, y + 55, 18, 2, '#1b1b22');
  // keyboard
  rect(x + 32, y + 58, 42, 5, '#d7c6b8');
  for (let i = 0; i < 7; i += 1) rect(x + 34 + i * 5, y + 59, 3, 1, '#7b6e6b');
  // lamp
  rect(x + 96, y + 28, 3, 22, '#3b2e3a');
  rect(x + 90, y + 50, 15, 3, '#3b2e3a');
  ctx2d.fillStyle = '#ffcf7a';
  ctx2d.beginPath();
  ctx2d.moveTo(x + 88, y + 30);
  ctx2d.lineTo(x + 106, y + 30);
  ctx2d.lineTo(x + 101, y + 20);
  ctx2d.lineTo(x + 93, y + 20);
  ctx2d.closePath();
  ctx2d.fill();
  // cup
  // chair
  rect(x + 44, y + h + 4, 34, 4, '#4a3028');
  rect(x + 46, y + h + 8, 4, 13, '#4a3028');
  rect(x + 72, y + h + 8, 4, 13, '#4a3028');
  rect(x + 43, y + h - 4, 36, 6, '#5c3c2f');
}

function drawGroupPhoto2D() {
  const x = 214, y = 20, w = 46, h = 36;
  rect(x - 2, y - 2, w + 4, h + 4, '#2b2133');
  rect(x, y, w, h, '#f3e6d0');
  rect(x + 5, y + 7, 8, 10, '#f5f5fa');
  rect(x + 6, y + 17, 6, 8, '#0d0d14');
  rect(x + 16, y + 8, 8, 10, '#e89a72');
  rect(x + 17, y + 18, 6, 8, '#f6cc5f');
  rect(x + 28, y + 7, 8, 10, '#ffffff');
  rect(x + 29, y + 17, 6, 8, '#f4f4f5');
  rect(x + 38, y + 14, 6, 6, '#0f1016');
  rect(x + 4, y + h - 6, w - 8, 2, '#c94848');
}

function drawCalendar2D() {
  const x = 392, y = 28, w = 32, h = 42;
  rect(x - 1, y - 1, w + 2, h + 2, '#2b2133');
  rect(x, y, w, h, '#fff8e8');
  rect(x, y, w, 6, '#c94848');
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const filled = (row + col) % 4 === 0;
      rect(x + 3 + col * 6, y + 9 + row * 8, 4, 4, filled ? '#6b3552' : '#e8dcc8');
    }
  }
}

function drawCups2D() {
  // One cup belongs to ley. The other one is still waiting.
  rect(566, 142, 8, 9, '#f2d7c4');
  rect(567, 143, 6, 2, '#8f4b5d');
  rect(575, 144, 2, 4, '#f2d7c4');
  rect(586, 142, 8, 9, '#e8c7b6');
  rect(587, 143, 6, 2, '#8f4b5d');
}

function drawSpeaker2D() {
  const x = 330, y = 196, w = 26, h = 18;
  rect(x, y, w, h, '#151520');
  rect(x + 3, y + 3, 8, 8, '#2a2a3a');
  rect(x + 15, y + 3, 7, 4, '#3a3a4a');
  rect(x + 15, y + 9, 7, 4, '#3a3a4a');
  rect(x + 2, y + h - 3, 22, 2, '#0a0a10');
  rect(x + 22, y + 2, 2, 2, '#66c9ff');
}

function drawObjects2D() {
  drawGroupPhoto2D();
  drawCalendar2D();
  drawCups2D();
  drawSpeaker2D();
}

function drawRoom2D() {
  ctx2d.clearRect(0, 0, W2, H2);
  const wall = ctx2d.createLinearGradient(0, 0, 0, 90);
  wall.addColorStop(0, '#21182b');
  wall.addColorStop(1, '#3a263c');
  ctx2d.fillStyle = wall;
  ctx2d.fillRect(0, 0, W2, 92);

  rect(0, 0, W2, 7, '#120e19');
  for (let x = 0; x < W2; x += 40) {
    rect(x, 7, 1, 77, 'rgba(255, 255, 255, .035)');
  }
  rect(0, 82, W2, 10, '#4b3249');
  rect(0, 82, W2, 2, '#7c5678');

  const floor = ctx2d.createLinearGradient(0, 92, 0, H2);
  floor.addColorStop(0, '#573a32');
  floor.addColorStop(1, '#2f2020');
  ctx2d.fillStyle = floor;
  ctx2d.fillRect(0, 92, W2, H2 - 92);
  for (let y = 102; y < H2; y += 18) {
    rect(0, y, W2, 1, 'rgba(20, 11, 16, .28)');
    for (let x = (y % 36) * 2; x < W2; x += 74) {
      rect(x, y, 1, 18, 'rgba(20, 11, 16, .18)');
    }
  }
  // rug
  rect(210, 196, 230, 110, '#6d3048');
  rect(216, 202, 218, 98, '#8f405f');
  rect(224, 210, 202, 82, 'transparent');
  ctx2d.strokeStyle = 'rgba(255, 214, 191, .18)';
  ctx2d.lineWidth = 2;
  ctx2d.strokeRect(228, 214, 194, 74);
  for (let i = 0; i < 6; i += 1) {
    rect(242 + i * 29, 238 + (i % 2) * 18, 8, 2, 'rgba(255, 214, 191, .22)');
  }

  drawWindow2D();
  drawPoster2D();
  drawBed2D();
  drawDesk2D();
  drawTinyDoor2D();
  drawObjects2D();

  // string lights
  ctx2d.strokeStyle = 'rgba(255, 226, 184, .2)';
  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  ctx2d.moveTo(16, 24);
  ctx2d.quadraticCurveTo(320, 48, 624, 22);
  ctx2d.stroke();
  const bulbColors = ['#ffd28a', '#ff9fc2', '#a99bff', '#ffd28a', '#9ed4ff'];
  for (let i = 0; i < 11; i += 1) {
    const t = i / 10;
    const x = 20 + t * 596;
    const y = 25 + Math.sin(t * Math.PI) * 15;
    ctx2d.fillStyle = bulbColors[i % bulbColors.length];
    ctx2d.beginPath();
    ctx2d.arc(x, y + 4, 2.4, 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.fillStyle = 'rgba(255, 210, 138, .12)';
    ctx2d.beginPath();
    ctx2d.arc(x, y + 4, 7, 0, Math.PI * 2);
    ctx2d.fill();
  }

  // warm lamp glow
  const glow = ctx2d.createRadialGradient(542, 116, 8, 542, 116, 150);
  glow.addColorStop(0, 'rgba(255, 193, 106, .28)');
  glow.addColorStop(0.45, 'rgba(255, 193, 106, .09)');
  glow.addColorStop(1, 'rgba(255, 193, 106, 0)');
  ctx2d.fillStyle = glow;
  ctx2d.fillRect(0, 0, W2, H2);

  // actors, sorted by foot position
  const actors = [
    { key: 'cing', draw: () => drawCing2D(people2.cing.x, people2.cing.y, 1, 0), y: people2.cing.y },
    { key: 'joe', draw: () => drawJoe2D(people2.joe.x, people2.joe.y, people2.joe.dir, player2.walk), y: people2.joe.y },
    { key: 'ley', draw: () => drawLey2D(people2.ley.x, people2.ley.y, people2.ley.dir, player2.walk), y: people2.ley.y },
    { key: 'mau', draw: () => drawMau2D(player2.x, player2.y, player2.dir, player2.walk), y: player2.y },
  ];
  actors.sort((a, b) => a.y - b.y).forEach(actor => actor.draw());

  // dust motes
  for (const mote of motes2) {
    const twinkle = 0.35 + Math.sin(state.time * 1.4 + mote.phase) * 0.25;
    ctx2d.fillStyle = `rgba(255, 222, 172, ${Math.max(0.08, twinkle)})`;
    ctx2d.fillRect(Math.round(mote.x), Math.round(mote.y), mote.size, mote.size);
  }
}

function canMove2D(x, y) {
  const padding = 8;
  if (x < room2.left + padding || x > room2.right - padding) return false;
  if (y < room2.top + 18 || y > room2.bottom - 2) return false;
  for (const f of furniture2) {
    if (x > f.x - padding && x < f.x + f.w + padding && y > f.y - padding && y < f.y + f.h + padding) {
      return false;
    }
  }
  return true;
}

function updateMotes2D(dt) {
  for (const mote of motes2) {
    mote.y -= mote.speed * dt;
    if (mote.y < 96) {
      mote.y = 330;
      mote.x = 20 + Math.random() * 600;
    }
  }
}

function nearest2D() {
  let best = null;
  let bestDistance = 999;
  for (const [key, person] of Object.entries(people2)) {
    const d = Math.hypot(player2.x - person.x, player2.y - person.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = { type: 'person', key, label: person.label, distance: d };
    }
  }
  for (const [key, object] of Object.entries(objects2)) {
    const d = Math.hypot(player2.x - object.x, player2.y - object.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = { type: 'object', key, label: object.label, distance: d };
    }
  }
  const doorDistance = Math.hypot(player2.x - door2.x, player2.y - door2.y);
  if (doorDistance < 48 && doorDistance < bestDistance) {
    best = { type: 'door', distance: doorDistance };
  }
  return best;
}

function updatePrompt2D() {
  if (state.dialogueOpen || state.noteOpen || state.paused) {
    setPrompt('');
    state.near2d = null;
    state.nearDoor = false;
    return;
  }
  const near = nearest2D();
  state.near2d = near && near.type === 'person' ? near.key : null;
  state.nearDoor = Boolean(near && near.type === 'door');
  if (near && near.type === 'person' && near.distance < 38) {
    setPrompt(`E - talk to ${near.label}`);
  } else if (near && near.type === 'object' && near.distance < 40) {
    setPrompt(`E - look at ${near.label}`);
  } else if (near && near.type === 'door') {
    setPrompt(state.talked.size >= 3 ? 'E - open the small door' : 'E - look at the small door');
  } else {
    setPrompt('');
  }
}

function update2D(dt) {
  updateMotes2D(dt);
  if (state.paused || state.dialogueOpen || state.noteOpen) return;

  let dx = 0;
  let dy = 0;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;

  player2.moving = dx !== 0 || dy !== 0;
  if (player2.moving) {
    const length = Math.hypot(dx, dy) || 1;
    const speed = keys.shift ? 132 : 82;
    const nextX = player2.x + (dx / length) * speed * dt;
    const nextY = player2.y + (dy / length) * speed * dt;
    if (canMove2D(nextX, player2.y)) player2.x = nextX;
    if (canMove2D(player2.x, nextY)) player2.y = nextY;
    if (dx !== 0) player2.dir = dx > 0 ? 1 : -1;
    player2.walk += dt * (keys.shift ? 12 : 8);
  }
}

function talkTo2D(key) {
  const person = people2[key];
  if (!person || state.dialogueOpen) return;
  const already = state.talked.has(key);
  const lines = already ? person.again : person.lines;
  startDialogue(person.label, lines, async () => {
    if (!already) {
      try { await gameAction('talk', key); }
      catch (error) { toast(error.message); return; }
      state.talked.add(key);
      sound.chime();
      updateHud();
      if (state.talked.size >= 3) {
        toast('the small door is open. ley is waiting.');
      }
    }
  });
}

function lookAt2D(key) {
  const object = objects2[key];
  if (!object || state.dialogueOpen) return;
  const first = !state.looked.has(key);
  startDialogue('mau', object.lines, () => {
    if (!first) return;
    state.looked.add(key);
    if (state.looked.size >= Object.keys(objects2).length) {
      toast('you know this room by heart.');
    }
    updateHud();
  });
}

function interact2D() {
  if (state.phase !== '2d' || state.paused || state.dialogueOpen || state.noteOpen) return;
  const near = nearest2D();
  if (!near) return;
  if (near.type === 'person' && near.distance < 38) {
    talkTo2D(near.key);
    return;
  }
  if (near.type === 'object' && near.distance < 40) {
    lookAt2D(near.key);
    return;
  }
  if (near.type === 'door') {
    if (state.talked.size < 3) {
      startDialogue('ley', [
        'not yet, mau.',
        'talk to joe and cing first. i want you to hear it from them.',
      ]);
      return;
    }
    beginTransition();
  }
}

async function beginTransition() {
  if (state.transitioning) return;
  state.transitioning = true;
  state.paused = true;
  // This call happens inside the door interaction, so the browser still has a
  // user gesture. The whole final sequence opens in fullscreen when allowed.
  requestGameFullscreen();
  try { await gameAction('enter'); }
  catch (error) {
    state.transitioning = false;
    state.paused = false;
    toast(error.message);
    return;
  }
  movementPath = [];
  setPrompt('');
  sound.stopAmbient();
  sound.transition();
  ui.fadeText.textContent = 'the room stretches.';
  ui.fade.classList.add('visible');
  window.setTimeout(() => {
    const started = start3D();
    if (!started) {
      state.transitioning = false;
      ui.fadeText.textContent = 'this room needs webgl.';
      return;
    }
    ui.fadeText.textContent = 'the big room.';
    window.setTimeout(() => {
      ui.fade.classList.remove('visible');
      ui.fadeText.textContent = '';
      state.paused = false;
      state.transitioning = false;
    }, 1250);
  }, 1250);
}

async function startGame() {
  if (state.started || ui.startButton.disabled) return;
  ui.startButton.disabled = true;
  try { await gameRequest('start'); }
  catch (error) {
    ui.startNote.textContent = error.message;
    ui.startButton.disabled = false;
    return;
  }
  state.started = true;
  state.phase = '2d';
  state.paused = false;
  state.resetInProgress = false;
  state.resetDone = false;
  hide(ui.start);
  show(ui.hud);
  show(ui.controls);
  show(ui.staminaWrap);
  ui.staminaBar.style.width = '100%';
  ui.roomLabel.textContent = 'the small room';
  ui.controlsText.textContent = 'WASD / arrows move · E talk · Shift run';
  updateHud();
  sound.start();
  sound.ambient2D();
  drawRoom2D();
}

if (arrivedFromDoor) {
  ui.startSub.textContent = 'You are Mau. She left the link in a letter she never sent.';
  ui.startNote.textContent = 'WASD / arrows move. E to talk. Shift to run. F fullscreen. Hold Esc to leave. Look at the small things.';
} else {
  ui.startSub.textContent = 'You are Mau. Someone left a door open.';
  ui.startNote.textContent = 'WASD / arrows move. E to talk. Shift to run. F fullscreen. Hold Esc to leave. Look at the small things.';
}
ui.startButton.addEventListener('click', startGame);
drawRoom2D();

/* ------------------------------------------------------------------ */
/* 3D room setup                                                      */
/* ------------------------------------------------------------------ */

let scene3 = null;
let camera3 = null;
let renderer3 = null;
let notes3 = [];
let finalNote3 = null;
let dust3 = null;
let noteTexture = null;
let glowTexture = null;
let floorTexture = null;
let floorBump = null;
let wallTexture = null;
let wallBump = null;
let concreteTexture = null;
let concreteBump = null;
let carpetTexture = null;
let woodTexture = null;
let stainTexture = null;
let posterTexture = null;
let groupPhotoTexture = null;
let playerLight = null;
let finalDoorLight = null;
let figure3 = null;
const flickerLights = [];

const player3 = {
  pos: new THREE.Vector3(START3.x, 0, START3.z),
  yaw: 0,
  pitch: -0.03,
  stamina: 100,
  bob: 0,
  step: 0,
  moving: false,
};

let pointerLocked = false;
let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

function makeCanvasTexture(w, h, draw, srgb = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  draw(c, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function tiled(texture, rx, ry) {
  const copy = texture.clone();
  copy.wrapS = THREE.RepeatWrapping;
  copy.wrapT = THREE.RepeatWrapping;
  copy.repeat.set(rx, ry);
  copy.needsUpdate = true;
  return copy;
}

function surfaced(map, bump, rx, ry, bumpScale = 0.06, roughness = 0.94) {
  return new THREE.MeshStandardMaterial({
    map: tiled(map, rx, ry),
    bumpMap: tiled(bump, rx, ry),
    bumpScale,
    roughness,
    metalness: 0,
  });
}

function addGrain(c, w, h, strength = 14) {
  const image = c.getImageData(0, 0, w, h);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * strength;
    data[i] = clamp(data[i] + n, 0, 255);
    data[i + 1] = clamp(data[i + 1] + n, 0, 255);
    data[i + 2] = clamp(data[i + 2] + n, 0, 255);
  }
  c.putImageData(image, 0, 0);
}

function buildTextures() {
  // Floorboards: dark, smoke-stained, scratched, with visible gaps.
  floorTexture = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#1d1210';
    c.fillRect(0, 0, w, h);
    const plank = 128;
    for (let row = 0; row < h / plank; row += 1) {
      const y = row * plank;
      const shift = row % 2 ? 128 : 0;
      for (let col = -1; col < 5; col += 1) {
        const x = col * 256 + shift;
        const base = 42 + Math.floor(Math.random() * 18);
        c.fillStyle = `rgb(${base + 20}, ${base}, ${base - 8})`;
        c.fillRect(x + 2, y + 2, 252, plank - 5);
        for (let i = 0; i < 26; i += 1) {
          c.strokeStyle = `rgba(18, 9, 7, ${0.04 + Math.random() * 0.12})`;
          c.lineWidth = 0.6 + Math.random() * 1.1;
          c.beginPath();
          const gy = y + 8 + Math.random() * (plank - 18);
          c.moveTo(x + 4, gy);
          c.bezierCurveTo(x + 70, gy - 4 + Math.random() * 8, x + 160, gy + 4 - Math.random() * 8, x + 250, gy);
          c.stroke();
        }
        if (Math.random() < 0.28) {
          const kx = x + 40 + Math.random() * 170;
          const ky = y + 22 + Math.random() * 80;
          const knot = c.createRadialGradient(kx, ky, 1, kx, ky, 18);
          knot.addColorStop(0, 'rgba(20, 9, 7, .7)');
          knot.addColorStop(0.4, 'rgba(35, 17, 12, .35)');
          knot.addColorStop(1, 'rgba(35, 17, 12, 0)');
          c.fillStyle = knot;
          c.beginPath();
          c.ellipse(kx, ky, 20, 8, Math.random() * Math.PI, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.fillStyle = '#0d0706';
      c.fillRect(0, y + plank - 4, w, 4);
    }
    for (let i = 0; i < 70; i += 1) {
      c.strokeStyle = `rgba(8, 5, 4, ${0.1 + Math.random() * 0.2})`;
      c.lineWidth = 0.5 + Math.random() * 1.4;
      c.beginPath();
      const x = Math.random() * w;
      const y = Math.random() * h;
      c.moveTo(x, y);
      c.lineTo(x + 12 + Math.random() * 90, y + (Math.random() - 0.5) * 16);
      c.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const stain = c.createRadialGradient(x, y, 4, x, y, 30 + Math.random() * 70);
      stain.addColorStop(0, 'rgba(8, 4, 4, .38)');
      stain.addColorStop(1, 'rgba(8, 4, 4, 0)');
      c.fillStyle = stain;
      c.fillRect(x - 100, y - 100, 200, 200);
    }
    addGrain(c, w, h, 18);
  });
  floorBump = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#888';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 128) {
      c.fillStyle = '#222';
      c.fillRect(0, y + 123, w, 5);
      for (let x = 0; x < w; x += 256) {
        c.fillStyle = '#6b6b6b';
        c.fillRect(x + 2, y + 2, 252, 120);
      }
    }
    addGrain(c, w, h, 26);
  }, false);

  // Aged wallpaper with damp, peeled patches, cracks and a faded pattern.
  wallTexture = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#33282e';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      c.fillStyle = x % 128 === 0 ? 'rgba(84, 65, 74, .35)' : 'rgba(48, 36, 43, .3)';
      c.fillRect(x, 0, 54, h);
      c.fillStyle = 'rgba(12, 8, 11, .18)';
      c.fillRect(x + 54, 0, 10, h);
    }
    for (let y = 80; y < h; y += 170) {
      for (let x = 32; x < w; x += 128) {
        c.strokeStyle = 'rgba(120, 93, 105, .12)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 27, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(x, y, 15, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.stroke();
      }
    }
    for (let i = 0; i < 18; i += 1) {
      c.strokeStyle = `rgba(10, 7, 9, ${0.25 + Math.random() * 0.35})`;
      c.lineWidth = 0.7 + Math.random() * 1.3;
      c.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      c.moveTo(x, y);
      for (let step = 0; step < 5; step += 1) {
        x += (Math.random() - 0.5) * 34;
        y += 8 + Math.random() * 26;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 8; i += 1) {
      const x = Math.random() * w;
      const y = h * 0.55 + Math.random() * h * 0.4;
      const damp = c.createRadialGradient(x, y, 10, x, y, 90 + Math.random() * 120);
      damp.addColorStop(0, 'rgba(8, 6, 8, .5)');
      damp.addColorStop(0.55, 'rgba(20, 14, 17, .3)');
      damp.addColorStop(1, 'rgba(20, 14, 17, 0)');
      c.fillStyle = damp;
      c.fillRect(x - 220, y - 180, 440, 360);
    }
    for (let i = 0; i < 5; i += 1) {
      const x = 40 + Math.random() * (w - 80);
      const y = 30 + Math.random() * (h * 0.55);
      const pw = 30 + Math.random() * 85;
      const ph = 20 + Math.random() * 55;
      c.fillStyle = '#1b1418';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + pw, y + 8);
      c.lineTo(x + pw - 8, y + ph);
      c.lineTo(x + 7, y + ph - 9);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(190, 157, 145, .15)';
      c.lineWidth = 2;
      c.stroke();
    }
    const bottom = c.createLinearGradient(0, h * 0.7, 0, h);
    bottom.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bottom.addColorStop(1, 'rgba(0, 0, 0, .42)');
    c.fillStyle = bottom;
    c.fillRect(0, 0, w, h);
    addGrain(c, w, h, 16);
  });
  wallBump = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#777';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      c.fillStyle = '#4a4a4a';
      c.fillRect(x + 54, 0, 10, h);
    }
    addGrain(c, w, h, 32);
  }, false);

  concreteTexture = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#3b393d';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 8 + Math.random() * 80;
      const shade = 30 + Math.floor(Math.random() * 30);
      c.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade + 1}, ${0.05 + Math.random() * 0.15})`;
      c.beginPath();
      c.ellipse(x, y, r, r * (0.4 + Math.random()), Math.random() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 14; i += 1) {
      c.strokeStyle = `rgba(8, 7, 9, ${0.25 + Math.random() * 0.35})`;
      c.lineWidth = 0.7 + Math.random() * 1.8;
      c.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      c.moveTo(x, y);
      for (let step = 0; step < 6; step += 1) {
        x += (Math.random() - 0.5) * 50;
        y += 12 + Math.random() * 34;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 8; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const damp = c.createRadialGradient(x, y, 10, x, y, 100 + Math.random() * 120);
      damp.addColorStop(0, 'rgba(12, 12, 14, .35)');
      damp.addColorStop(1, 'rgba(12, 12, 14, 0)');
      c.fillStyle = damp;
      c.fillRect(x - 220, y - 220, 440, 440);
    }
    addGrain(c, w, h, 24);
  });
  concreteBump = makeCanvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#777';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i += 1) {
      c.fillStyle = `rgba(${Math.random() * 80 + 70}, ${Math.random() * 80 + 70}, ${Math.random() * 80 + 70}, .35)`;
      c.beginPath();
      c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 16, 0, Math.PI * 2);
      c.fill();
    }
    addGrain(c, w, h, 38);
  }, false);

  carpetTexture = makeCanvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#482238';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i += 1) {
      c.fillStyle = `rgba(${80 + Math.random() * 30}, ${35 + Math.random() * 20}, ${55 + Math.random() * 20}, .13)`;
      c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    for (let y = 0; y < h; y += 6) {
      c.fillStyle = 'rgba(0, 0, 0, .1)';
      c.fillRect(0, y, w, 1);
    }
    addGrain(c, w, h, 12);
  });

  woodTexture = makeCanvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#4b2e22';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) {
      c.fillStyle = x % 256 === 0 ? '#573727' : '#42281e';
      c.fillRect(x, 0, 120, h);
      c.fillStyle = '#21130f';
      c.fillRect(x + 120, 0, 8, h);
      for (let i = 0; i < 18; i += 1) {
        c.strokeStyle = `rgba(18, 8, 5, ${0.08 + Math.random() * 0.12})`;
        c.beginPath();
        c.moveTo(x + 3, Math.random() * h);
        c.bezierCurveTo(x + 35, Math.random() * h, x + 80, Math.random() * h, x + 117, Math.random() * h);
        c.stroke();
      }
    }
    addGrain(c, w, h, 12);
  });

  stainTexture = makeCanvasTexture(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 5; i += 1) {
      const x = 100 + Math.random() * 312;
      const y = 80 + Math.random() * 300;
      const r = 50 + Math.random() * 120;
      const stain = c.createRadialGradient(x, y, 1, x, y, r);
      stain.addColorStop(0, 'rgba(8, 5, 6, .42)');
      stain.addColorStop(0.6, 'rgba(20, 12, 15, .22)');
      stain.addColorStop(1, 'rgba(20, 12, 15, 0)');
      c.fillStyle = stain;
      c.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 6; i += 1) {
      c.fillStyle = 'rgba(10, 6, 8, .22)';
      c.fillRect(150 + Math.random() * 210, 100 + Math.random() * 260, 2 + Math.random() * 3, 20 + Math.random() * 90);
    }
  });

  posterTexture = makeCanvasTexture(512, 640, (c, w, h) => {
    c.fillStyle = '#e9c98e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a2f4b';
    c.fillRect(26, 26, w - 52, 12);
    c.fillStyle = '#8b5a6e';
    c.fillRect(38, 56, w - 76, 5);
    c.fillRect(38, 72, w - 130, 5);
    c.fillStyle = '#6a3c6a';
    c.fillRect(170, 170, 172, 260);
    c.fillStyle = '#a36da6';
    c.fillRect(188, 190, 136, 220);
    c.fillStyle = '#d4a6d2';
    c.fillRect(202, 204, 22, 190);
    c.fillStyle = '#ffd68a';
    c.beginPath();
    c.arc(302, 306, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#5a2f4b';
    c.font = 'bold 52px monospace';
    c.textAlign = 'center';
    c.fillText('SMALL', w / 2, 500);
    c.fillText('DOORS', w / 2, 558);
    c.font = '22px monospace';
    c.fillStyle = '#8b5a6e';
    c.fillText('a room ley made', w / 2, 602);
    c.textAlign = 'left';
  });

  groupPhotoTexture = makeCanvasTexture(280, 196, (c, w, h) => {
    c.fillStyle = '#f3e6d0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d8c3ac';
    c.fillRect(0, h - 22, w, 22);
    c.fillStyle = '#c94848';
    c.fillRect(14, h - 10, w - 28, 2);

    c.fillStyle = '#f5f5fa';
    c.fillRect(34, 44, 40, 22);
    c.fillStyle = '#fedbc7';
    c.fillRect(42, 66, 24, 26);
    c.fillStyle = '#0d0d14';
    c.fillRect(36, 92, 36, 50);

    c.fillStyle = '#e89a72';
    c.fillRect(90, 48, 38, 22);
    c.fillStyle = '#fedbc7';
    c.fillRect(96, 70, 26, 24);
    c.fillStyle = '#f6cc5f';
    c.fillRect(88, 94, 44, 48);
    c.fillStyle = '#ffd68a';
    c.fillRect(136, 82, 7, 14);

    c.fillStyle = '#ffffff';
    c.fillRect(158, 42, 42, 24);
    c.fillStyle = '#fedbc7';
    c.fillRect(166, 66, 26, 26);
    c.fillStyle = '#f4f4f5';
    c.fillRect(154, 92, 50, 50);
    c.fillStyle = '#9ed4ff';
    c.fillRect(164, 104, 30, 8);

    c.fillStyle = '#0f1016';
    c.fillRect(224, 104, 34, 26);
    c.fillRect(252, 96, 10, 18);
    c.fillStyle = '#ff9f43';
    c.fillRect(232, 110, 4, 4);
    c.fillRect(246, 110, 4, 4);
    c.fillStyle = '#ff3366';
    c.fillRect(12, 12, 9, 9);
    c.fillStyle = '#8a6a5a';
    c.font = '14px monospace';
    c.fillText('01.08.26', 24, 25);
  });

  noteTexture = makeCanvasTexture(256, 352, (c, w, h) => {
    c.fillStyle = '#fff5dc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(151, 101, 121, .18)';
    c.fillRect(0, 0, 22, h);
    for (let y = 62; y < h; y += 30) {
      c.fillStyle = 'rgba(109, 86, 76, .25)';
      c.fillRect(28, y, w - 44, 1);
    }
    c.fillStyle = 'rgba(86, 54, 73, .55)';
    c.font = '18px monospace';
    c.fillText('for mau,', 42, 44);
    c.fillStyle = 'rgba(86, 54, 73, .34)';
    for (let i = 0; i < 6; i += 1) {
      const y = 90 + i * 30;
      c.fillRect(42, y, 110 + (i % 3) * 28, 2);
      c.fillRect(42, y + 8, 72 + (i % 2) * 35, 2);
    }
    c.fillStyle = 'rgba(177, 73, 107, .62)';
    c.font = '30px monospace';
    c.fillText('~ ley', 182, 322);
  });

  glowTexture = makeCanvasTexture(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.25, 'rgba(255,230,180,.42)');
    g.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
}

function addBox3(w, h, d, material, x, y, z, rotY = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene3.add(mesh);
  return mesh;
}

function addFloor3(x1, x2, z1, z2, material, y = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  mesh.receiveShadow = true;
  scene3.add(mesh);
  return mesh;
}

function addPlane3(w, h, material, x, y, z, rotY = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  scene3.add(mesh);
  return mesh;
}

function addCeiling3(x1, x2, z1, z2, material, y) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  mesh.receiveShadow = true;
  scene3.add(mesh);
  return mesh;
}

function addWallZ3(z, x1, x2, height, material, y0 = 0) {
  if (x2 - x1 < 0.02) return null;
  return addBox3(x2 - x1, height, 0.6, material, (x1 + x2) / 2, y0 + height / 2, z);
}

function addWallX3(x, z1, z2, height, material, y0 = 0) {
  if (z2 - z1 < 0.02) return null;
  return addBox3(0.6, height, z2 - z1, material, x, y0 + height / 2, (z1 + z2) / 2);
}

function doorWallZ3(z, x1, x2, height, material, door1, door2, doorHeight) {
  addWallZ3(z, x1, door1, height, material);
  addWallZ3(z, door2, x2, height, material);
  addWallZ3(z, door1, door2, height - doorHeight, material, doorHeight);
}

function doorWallX3(x, z1, z2, height, material, door1, door2, doorHeight) {
  addWallX3(x, z1, door1, height, material);
  addWallX3(x, door2, z2, height, material);
  addWallX3(x, door1, door2, height - doorHeight, material, doorHeight);
}

function addDoorFrameZ3(z, x1, x2, height, material) {
  addBox3(0.3, height, 0.8, material, x1 - 0.15, height / 2, z);
  addBox3(0.3, height, 0.8, material, x2 + 0.15, height / 2, z);
  addBox3(x2 - x1 + 0.6, 0.3, 0.8, material, (x1 + x2) / 2, height, z);
}

function addDoorFrameX3(x, z1, z2, height, material) {
  addBox3(0.8, height, 0.3, material, x, height / 2, z1 - 0.15);
  addBox3(0.8, height, 0.3, material, x, height / 2, z2 + 0.15);
  addBox3(0.8, 0.3, z2 - z1 + 0.6, material, x, height, (z1 + z2) / 2);
}

function addStain3(x, y, z, rotY, scale = 1) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2 * scale, 2.2 * scale),
    new THREE.MeshBasicMaterial({ map: stainTexture, transparent: true, opacity: 0.55, depthWrite: false })
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  scene3.add(mesh);
  return mesh;
}

function addTinyDoor3(x, y, z, rotY, color) {
  const group = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a1a15, roughness: 0.9 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.42, 0.14), panelMat);
  panel.position.y = 0.71;
  group.add(panel);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.18), frameMat);
  top.position.y = 1.46;
  group.add(top);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.18), frameMat);
  left.position.set(-0.5, 0.73, 0);
  group.add(left);
  const right = left.clone();
  right.position.x = 0.5;
  group.add(right);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9b36f, metalness: 0.6, roughness: 0.35 }));
  knob.position.set(0.34, 0.8, 0.11);
  group.add(knob);
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  scene3.add(group);
  return group;
}

function addShaft3(x, y, z, height, radius, color, opacity = 0.035) {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  cone.position.set(x, y - height / 2, z);
  scene3.add(cone);
  return cone;
}

function addBulb3(x, y, z, color, intensity, range, options = {}) {
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(options.size || 0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color })
  );
  bulb.position.set(x, y, z);
  scene3.add(bulb);
  const light = new THREE.PointLight(color, intensity, range, 2);
  light.position.set(x, y - 0.18, z);
  scene3.add(light);
  if (options.shaft !== false) addShaft3(x, y - 0.2, z, Math.max(1.2, y - 0.4), options.shaftRadius || 2.3, color, options.opacity || 0.028);
  if (options.cable) {
    addBox3(0.035, options.cable, 0.035, new THREE.MeshStandardMaterial({ color: 0x0b090b, roughness: 1 }), x, y + options.cable / 2, z);
  }
  if (options.flicker) {
    flickerLights.push({ light, base: intensity, phase: Math.random() * Math.PI * 2, speed: options.speed || 6.5, broken: Boolean(options.broken) });
  }
  return light;
}

function addWindowX3(x, z, width, height, y, material) {
  addBox3(0.25, height + 0.8, width + 0.8, material, x + 0.08, y, z);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: 0x0b1730 }));
  glass.rotation.y = -Math.PI / 2;
  glass.position.set(x - 0.06, y, z);
  scene3.add(glass);
  addBox3(0.18, height, 0.18, material, x - 0.1, y, z);
  addBox3(0.18, 0.18, width, material, x - 0.1, y, z);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.9, 22), new THREE.MeshBasicMaterial({ color: 0xdce9ff }));
  moon.rotation.y = -Math.PI / 2;
  moon.position.set(x - 0.1, y + height * 0.22, z - width * 0.2);
  scene3.add(moon);
  for (let i = 0; i < 10; i += 1) {
    const star = new THREE.Mesh(new THREE.CircleGeometry(0.035 + Math.random() * 0.04, 6),
      new THREE.MeshBasicMaterial({ color: 0xbfd7ff }));
    star.rotation.y = -Math.PI / 2;
    star.position.set(x - 0.11, y - height * 0.36 + Math.random() * height * 0.7, z - width * 0.4 + Math.random() * width * 0.8);
    scene3.add(star);
  }
}

function addFigure3() {
  const material = new THREE.MeshBasicMaterial({ color: 0x050508, transparent: true, opacity: 0.58, depthWrite: false });
  const group = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), material);
  head.position.y = 2.2;
  group.add(head);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, 1.5, 8), material);
  torso.position.y = 1.25;
  group.add(torso);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.45, 6), material);
    arm.position.set(side * 0.42, 1.22, 0);
    arm.rotation.z = side * 0.08;
    group.add(arm);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.22, 6), material);
    leg.position.set(side * 0.2, 0.2, 0);
    group.add(leg);
  }
  group.position.set(0, 0, -47.0);
  group.rotation.y = Math.PI;
  scene3.add(group);
  figure3 = group;
}

function buildRoom3D() {
  const floorBedroom = surfaced(floorTexture, floorBump, 6, 4, 0.05, 0.9);
  const floorHallA = surfaced(floorTexture, floorBump, 1.3, 4.5, 0.05, 0.92);
  const floorDining = surfaced(floorTexture, floorBump, 7, 5, 0.05, 0.9);
  const floorHallB = surfaced(concreteTexture, concreteBump, 1.2, 4, 0.06, 0.96);
  const floorLast = surfaced(concreteTexture, concreteBump, 9, 6, 0.06, 0.94);

  const wallBedroom = surfaced(wallTexture, wallBump, 4, 2.2, 0.07, 0.96);
  const wallHallA = surfaced(wallTexture, wallBump, 1.6, 1.2, 0.08, 0.97);
  const wallDining = surfaced(wallTexture, wallBump, 5, 2.2, 0.07, 0.96);
  const wallHallB = surfaced(concreteTexture, concreteBump, 1.2, 1.2, 0.08, 0.98);
  const wallLast = surfaced(concreteTexture, concreteBump, 7, 3.2, 0.07, 0.97);

  const ceiling = new THREE.MeshStandardMaterial({ map: tiled(concreteTexture, 4, 3), color: 0x39333b, roughness: 1 });
  const ceilingDark = new THREE.MeshStandardMaterial({ map: tiled(concreteTexture, 2, 2), color: 0x27232a, roughness: 1 });
  const darkWood = new THREE.MeshStandardMaterial({ map: tiled(woodTexture, 1, 1), color: 0x4a2d21, roughness: 0.9 });
  const midWood = new THREE.MeshStandardMaterial({ map: tiled(woodTexture, 1, 1), color: 0x74503a, roughness: 0.92 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x16151a, roughness: 0.5, metalness: 0.5 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xbda995, roughness: 0.96 });
  const fabricPink = new THREE.MeshStandardMaterial({ color: 0x783c55, roughness: 1 });
  const fabricDark = new THREE.MeshStandardMaterial({ color: 0x2e1d2b, roughness: 1 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0b1f33, emissive: 0x1b4a6b, emissiveIntensity: 0.55, roughness: 0.4 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffd39a });
  const carpetMat = new THREE.MeshStandardMaterial({ map: tiled(carpetTexture, 2, 2), roughness: 1 });
  const runnerMat = new THREE.MeshStandardMaterial({ map: tiled(carpetTexture, 1, 5), roughness: 1 });

  // Bedroom.
  addFloor3(-18, 18, 5, 30, floorBedroom);
  addCeiling3(-18, 18, 5, 30, ceiling, 7.2);
  addWallX3(-18.25, 5, 30, 7.2, wallBedroom);
  addWallX3(18.25, 5, 30, 7.2, wallBedroom);
  addWallZ3(30.25, -18, 18, 7.2, wallBedroom);
  doorWallZ3(5, -18, 18, 7.2, wallBedroom, -4, 4, 3.4);
  addDoorFrameZ3(5, -4, 4, 3.4, darkWood);
  addBox3(8, 0.12, 0.9, darkWood, 0, 0.06, 5.05);
  addBox3(36, 0.34, 0.5, darkWood, 0, 0.17, 5.25);
  addBox3(36, 0.34, 0.5, darkWood, 0, 0.17, 29.75);
  addBox3(0.5, 0.34, 24.4, darkWood, -17.75, 0.17, 17.5);
  addBox3(0.5, 0.34, 24.4, darkWood, 17.75, 0.17, 17.5);

  addFloor3(-12, 12, 9.5, 25.5, carpetMat, 0.025);
  addFloor3(-10, 10, 11.5, 23.5, new THREE.MeshStandardMaterial({ map: tiled(carpetTexture, 1.5, 1.5), color: 0x8c526a, roughness: 1 }), 0.035);

  // The window is open a little.
  addBox3(0.3, 7.0, 9.0, darkWood, -17.9, 4.3, 18);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(8, 5.6), new THREE.MeshBasicMaterial({ color: 0x0b1730 }));
  glass.rotation.y = Math.PI / 2;
  glass.position.set(-17.68, 4.3, 18);
  scene3.add(glass);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), new THREE.MeshBasicMaterial({ color: 0xdce9ff }));
  moon.rotation.y = Math.PI / 2;
  moon.position.set(-17.58, 5.6, 15.4);
  scene3.add(moon);
  for (let i = 0; i < 18; i += 1) {
    const star = new THREE.Mesh(new THREE.CircleGeometry(0.04 + Math.random() * 0.055, 6),
      new THREE.MeshBasicMaterial({ color: 0xbfd7ff }));
    star.rotation.y = Math.PI / 2;
    star.position.set(-17.57, 1.8 + Math.random() * 5.6, 14.3 + Math.random() * 7.4);
    scene3.add(star);
  }
  addBox3(0.18, 5.6, 0.18, darkWood, -17.6, 4.3, 18);
  addBox3(0.18, 0.18, 8, darkWood, -17.6, 4.3, 18);
  addBox3(0.5, 7.1, 1.4, fabricPink, -17.45, 4.25, 13.8);
  addBox3(0.5, 7.1, 1.4, fabricPink, -17.45, 4.25, 22.2);
  addBox3(1.4, 0.65, 4.0, midWood, -16.7, 0.33, 18);
  addBox3(1.25, 0.22, 3.75, cream, -16.7, 0.75, 18);
  addStain3(-17.4, 4.6, 21.2, Math.PI / 2, 1.3);

  // Bed.
  addBox3(11, 0.8, 10, darkWood, 11, 0.4, 8.5);
  addBox3(10.4, 0.7, 9.4, cream, 11, 1.15, 8.5);
  addBox3(9.4, 0.5, 5.2, fabricPink, 11, 1.55, 9.3);
  addBox3(3.1, 1.1, 2.2, cream, 7.0, 1.7, 4.4);
  addBox3(3.1, 1.1, 2.2, cream, 14.8, 1.7, 4.4);
  addBox3(11, 2.4, 0.8, midWood, 11, 1.2, 13.5);
  addBox3(0.5, 2.4, 0.5, darkWood, 5.6, 1.2, 13.1);
  addBox3(0.5, 2.4, 0.5, darkWood, 16.4, 1.2, 13.1);

  // Photo table beside the bed.
  addBox3(1.8, 0.16, 1.8, midWood, 2.2, 1.02, 8.2);
  for (const [x, z] of [[1.5, 7.5], [2.9, 7.5], [1.5, 8.9], [2.9, 8.9]]) {
    addBox3(0.12, 1.0, 0.12, darkWood, x, 0.5, z);
  }
  addBox3(1.0, 0.06, 1.4, cream, 2.2, 1.14, 8.2);

  // Desk and chair.
  addBox3(8, 0.35, 4, midWood, -12.5, 3.0, 9);
  for (const [x, z] of [[-16, 7.3], [-9, 7.3], [-16, 10.7], [-9, 10.7]]) {
    addBox3(0.3, 3.0, 0.3, darkWood, x, 1.5, z);
  }
  addBox3(4.5, 0.3, 2.3, blackMetal, -12.5, 3.35, 9.4);
  addBox3(0.5, 2.3, 0.5, blackMetal, -12.5, 4.55, 9.4);
  const monitor = addBox3(7.2, 4.2, 0.35, screenMat, -12.5, 6.4, 9.4);
  monitor.rotation.x = -0.05;
  addBox3(5.4, 0.2, 1.6, cream, -12.5, 3.33, 8.0);
  for (let i = 0; i < 7; i += 1) {
    addBox3(0.45, 0.06, 0.2, darkWood, -14.8 + i * 0.7, 3.48, 8.0);
  }
  addBox3(2.2, 1.0, 0.3, midWood, -12.0, 3.0, 11.8);
  addBox3(0.8, 0.25, 0.8, darkWood, -15.2, 3.72, 7.3);
  addBox3(0.22, 3.6, 0.22, blackMetal, -15.2, 5.55, 7.3);
  const deskShade = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.0, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xc99a59, roughness: 0.7, side: THREE.DoubleSide }));
  deskShade.position.set(-15.2, 7.35, 7.3);
  scene3.add(deskShade);
  const deskLight = new THREE.PointLight(0xffc478, 20, 16, 2);
  deskLight.position.set(-15.2, 6.8, 7.3);
  deskLight.castShadow = true;
  deskLight.shadow.mapSize.set(512, 512);
  scene3.add(deskLight);
  addBox3(2.0, 0.8, 2.1, fabricDark, -12.2, 0.4, 13.0);
  addBox3(2.0, 2.0, 0.3, midWood, -12.2, 1.4, 14.0);
  addBox3(0.3, 1.2, 0.3, darkWood, -13.0, 0.6, 13.0);
  addBox3(0.3, 1.2, 0.3, darkWood, -11.4, 0.6, 13.0);

  // Wardrobe and poster.
  addBox3(4.4, 5.4, 3.5, midWood, -15, 2.7, 26);
  addBox3(0.08, 4.7, 3.1, darkWood, -15, 2.8, 24.2);
  addBox3(0.12, 0.7, 0.12, blackMetal, -14.8, 2.8, 24.0);
  addBox3(0.12, 0.7, 0.12, blackMetal, -15.2, 2.8, 24.0);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.5), new THREE.MeshStandardMaterial({ map: posterTexture, roughness: 0.92 }));
  poster.position.set(8, 4.7, 29.92);
  poster.rotation.y = Math.PI;
  scene3.add(poster);
  addBox3(5.8, 0.22, 0.3, darkWood, 8, 8.1, 29.75);
  addBox3(5.8, 0.22, 0.3, darkWood, 8, 1.35, 29.75);
  addBox3(0.22, 7.0, 0.3, darkWood, 5.1, 4.7, 29.75);
  addBox3(0.22, 7.0, 0.3, darkWood, 10.9, 4.7, 29.75);
  addStain3(17.4, 3.2, 20.0, -Math.PI / 2, 1.5);
  addStain3(-9, 2.2, 29.4, Math.PI, 1.2);

  addBulb3(0, 6.25, 20, 0xffd28a, 9, 15, { cable: 0.9, flicker: false, shaftRadius: 2.8, opacity: 0.02 });
  const windowLight = new THREE.PointLight(0x88a8ff, 12, 22, 2);
  windowLight.position.set(-14.5, 4.8, 18);
  scene3.add(windowLight);

  // Long hall.
  addFloor3(-3.5, 3.5, -19.5, 7, floorHallA);
  addCeiling3(-3.5, 3.5, -19.5, 7, ceilingDark, 3.4);
  addWallX3(-3.75, -19.5, 7, 3.4, wallHallA);
  addWallX3(3.75, -19.5, 7, 3.4, wallHallA);
  addDoorFrameZ3(5, -4, 4, 3.4, darkWood);
  addDoorFrameZ3(-18, -4, 4, 3.4, darkWood);
  addFloor3(-1.5, 1.5, -18.5, 6.5, runnerMat, 0.03);
  addBox3(7, 0.25, 0.45, darkWood, 0, 0.12, -19.4);
  addBox3(7, 0.25, 0.45, darkWood, 0, 0.12, 6.8);

  // A console with the calendar.
  addBox3(0.7, 0.18, 5.4, midWood, 3.1, 1.1, -10);
  for (const z of [-12.5, -7.5]) {
    addBox3(0.12, 1.1, 0.12, darkWood, 2.9, 0.55, z);
    addBox3(0.12, 1.1, 0.12, darkWood, 3.3, 0.55, z);
  }
  addBox3(0.5, 0.05, 1.8, cream, 3.1, 1.22, -10);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      addBox3(0.12, 0.02, 0.18, new THREE.MeshStandardMaterial({ color: (row + col) % 3 === 0 ? 0x6b3552 : 0xd8c6ad, roughness: 0.8 }), 2.95 + col * 0.16, 1.25, -10.7 + row * 0.24);
    }
  }
  addStain3(3.62, 1.8, -4.5, -Math.PI / 2, 0.8);
  addStain3(-3.62, 2.1, -13.0, Math.PI / 2, 0.9);

  // A chair facing the wall.
  addBox3(1.1, 0.18, 1.1, midWood, -2.8, 0.9, -15.4);
  addBox3(1.1, 1.7, 0.16, midWood, -2.8, 1.65, -15.9);
  for (const [x, z] of [[-3.25, -15.85], [-2.35, -15.85], [-3.25, -14.95], [-2.35, -14.95]]) {
    addBox3(0.11, 0.9, 0.11, darkWood, x, 0.45, z);
  }

  for (const z of [1.0, -2.0, -6.0, -14.0]) {
    addTinyDoor3(3.64, 0, z, -Math.PI / 2, 0x6b4855);
    addTinyDoor3(-3.64, 0, z - 1.5, Math.PI / 2, 0x4e3f5e);
  }
  addBulb3(0, 3.15, 2.0, 0xffd08a, 10, 12, { cable: 0.15, flicker: true, speed: 2.1, shaftRadius: 1.8, opacity: 0.035 });
  addBulb3(0, 3.15, -5.0, 0xffd08a, 10, 12, { cable: 0.15, flicker: true, speed: 1.3, shaftRadius: 1.8, opacity: 0.035 });
  addBulb3(0, 3.15, -12.0, 0xffd08a, 9, 11, { cable: 0.15, flicker: true, broken: true, speed: 9.0, shaftRadius: 1.6, opacity: 0.02 });
  addBulb3(0, 3.15, -18.0, 0xffd08a, 8, 11, { cable: 0.15, flicker: false, shaftRadius: 1.6, opacity: 0.025 });

  // Dining room.
  addFloor3(-22, 22, -48.5, -18, floorDining);
  addCeiling3(-22, 22, -48.5, -18, ceiling, 6.8);
  doorWallX3(-22.25, -48.5, -18, 6.8, wallDining, -33, -29, 3.4);
  doorWallX3(22.25, -48.5, -18, 6.8, wallDining, -33, -29, 3.4);
  addDoorFrameX3(-22.25, -33, -29, 3.4, darkWood);
  addDoorFrameX3(22.25, -33, -29, 3.4, darkWood);
  doorWallZ3(-18, -22, 22, 6.8, wallDining, -4, 4, 3.4);
  doorWallZ3(-48, -22, 22, 6.8, wallDining, -3, 3, 3.0);
  addDoorFrameZ3(-18, -4, 4, 3.4, darkWood);
  addDoorFrameZ3(-48, -3, 3, 3.0, darkWood);
  addBox3(8, 0.12, 0.9, darkWood, 0, 0.06, -18.05);
  addBox3(6, 0.12, 0.9, darkWood, 0, 0.06, -47.95);

  addFloor3(7, 25, -45, -33, carpetMat, 0.025);
  addBox3(8, 0.35, 6, midWood, 16, 1.05, -39);
  for (const [x, z] of [[12.5, -42], [19.5, -42], [12.5, -36], [19.5, -36]]) {
    addBox3(0.35, 1.0, 0.35, darkWood, x, 0.5, z);
  }
  for (const z of [-42.2, -39, -35.8]) {
    for (const x of [10.5, 21.5]) {
      addBox3(1.1, 0.16, 1.1, darkWood, x, 0.9, z);
      addBox3(1.1, 1.5, 0.14, midWood, x + (x < 16 ? -0.48 : 0.48), 1.65, z);
      addBox3(0.12, 0.9, 0.12, darkWood, x - 0.4, 0.45, z - 0.4);
      addBox3(0.12, 0.9, 0.12, darkWood, x + 0.4, 0.45, z - 0.4);
    }
  }

  // Sofa and coffee table.
  addBox3(10, 0.8, 6, fabricDark, -14, 0.4, -38);
  addBox3(10, 2.0, 0.8, fabricDark, -14, 1.4, -40.7);
  addBox3(4.0, 0.18, 2.2, midWood, -16, 0.9, -24);
  addBox3(0.18, 0.9, 0.18, darkWood, -17.6, 0.45, -24.8);
  addBox3(0.18, 0.9, 0.18, darkWood, -14.4, 0.45, -24.8);
  addBox3(3.2, 2.2, 4.0, midWood, -19, 1.1, -44);
  addBox3(0.2, 1.6, 3.2, darkWood, -19, 1.8, -44);

  addWindowX3(22.1, -26, 5.2, 4.6, 3.5, darkWood);
  addWindowX3(22.1, -36, 5.2, 4.6, 3.5, darkWood);
  addWindowX3(22.1, -44, 5.2, 4.6, 3.5, darkWood);
  const diningMoon = new THREE.PointLight(0x7898ff, 16, 30, 2);
  diningMoon.position.set(19, 4.2, -35);
  scene3.add(diningMoon);

  // A chandelier with too many bulbs.
  addBox3(0.12, 2.2, 0.12, blackMetal, 0, 5.7, -33);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.06, 6, 32), blackMetal);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 4.7, -33);
  scene3.add(ring);
  for (let i = 0; i < 8; i += 1) {
    const angle = i / 8 * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
    bulb.position.set(Math.cos(angle) * 2.1, 4.6, -33 + Math.sin(angle) * 2.1);
    scene3.add(bulb);
  }
  const chandelier = new THREE.PointLight(0xffc27a, 30, 34, 2);
  chandelier.position.set(0, 4.6, -33);
  chandelier.castShadow = true;
  chandelier.shadow.mapSize.set(1024, 1024);
  scene3.add(chandelier);

  addStain3(-21.9, 3.2, -25, Math.PI / 2, 1.4);
  addStain3(21.9, 2.4, -30, -Math.PI / 2, 1.1);
  addStain3(4, 3.2, -18.2, Math.PI, 1.0);
  addFigure3();

  // Narrow hall.
  addFloor3(-2.5, 2.5, -66, -46.5, floorHallB);
  addCeiling3(-2.5, 2.5, -66, -46.5, ceilingDark, 3.0);
  addWallX3(-2.75, -66, -46.5, 3.0, wallHallB);
  addWallX3(2.75, -66, -46.5, 3.0, wallHallB);
  addDoorFrameZ3(-48, -3, 3, 3.0, darkWood);
  addDoorFrameZ3(-64, -3, 3, 3.0, darkWood);
  addBox3(5, 0.12, 0.9, darkWood, 0, 0.06, -47.95);
  addBox3(5, 0.12, 0.9, darkWood, 0, 0.06, -64.05);
  for (const z of [-51, -57, -62]) {
    addTinyDoor3(2.64, 0, z, -Math.PI / 2, 0x3f3946);
    addTinyDoor3(-2.64, 0, z - 1.2, Math.PI / 2, 0x4a3b43);
  }
  for (const x of [-2.0, 2.0]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 19.2, 8), blackMetal);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, 2.75, -56.2);
    scene3.add(pipe);
  }
  addBulb3(0, 2.78, -51, 0xffc678, 7, 9, { cable: 0.12, flicker: true, speed: 3.3, shaftRadius: 1.4, opacity: 0.03 });
  addBulb3(0, 2.78, -59, 0xffc678, 7, 9, { cable: 0.12, flicker: true, broken: true, speed: 11, shaftRadius: 1.3, opacity: 0.015 });
  addBulb3(0, 2.78, -65, 0xffc678, 6, 8, { cable: 0.12, flicker: false, shaftRadius: 1.3, opacity: 0.02 });
  addStain3(2.62, 1.6, -54, -Math.PI / 2, 0.9);
  addStain3(-2.62, 1.9, -61, Math.PI / 2, 0.8);

  // The last room.
  addFloor3(-30, 30, -105, -64, floorLast);
  addCeiling3(-30, 30, -105, -64, ceiling, 12);
  doorWallX3(-30.25, -105, -64, 12, wallLast, -89, -85, 3.0);
  doorWallX3(30.25, -105, -64, 12, wallLast, -89, -85, 3.0);
  addDoorFrameX3(-30.25, -89, -85, 3.0, darkWood);
  addDoorFrameX3(30.25, -89, -85, 3.0, darkWood);
  doorWallZ3(-64, -30, 30, 12, wallLast, -3, 3, 3.0);
  addWallZ3(-105.25, -30, 30, 12, wallLast);
  addDoorFrameZ3(-64, -3, 3, 3.0, darkWood);
  addFloor3(-3.5, 3.5, -104.5, -63.5, runnerMat, 0.03);

  // The big door at the end.
  addBox3(13, 11.5, 0.7, darkWood, 0, 5.75, -104.85);
  addBox3(10.4, 10.4, 0.5, new THREE.MeshStandardMaterial({ map: tiled(woodTexture, 1, 2), color: 0x4c2f25, roughness: 0.82 }), 0, 5.2, -104.45);
  for (const x of [-3.4, 0, 3.4]) {
    addBox3(0.18, 10.0, 0.18, darkWood, x, 5.2, -104.15);
  }
  addBox3(10.0, 0.2, 0.2, darkWood, 0, 2.8, -104.15);
  addBox3(10.0, 0.2, 0.2, darkWood, 0, 7.6, -104.15);
  const giantKnob = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xcfa96b, metalness: 0.7, roughness: 0.28 }));
  giantKnob.position.set(4.1, 5.2, -104.08);
  scene3.add(giantKnob);
  addBox3(0.24, 0.24, 0.4, blackMetal, 4.1, 5.2, -104.3);
  finalDoorLight = new THREE.PointLight(0xffc27a, 12, 28, 2);
  finalDoorLight.position.set(0, 3.4, -102.8);
  scene3.add(finalDoorLight);
  addBox3(10.2, 0.12, 0.5, new THREE.MeshBasicMaterial({ color: 0xffb96d }), 0, 0.16, -104.05);

  // A single bulb above the long walk.
  addBox3(0.04, 5.0, 0.04, blackMetal, 0, 9.5, -84);
  addBulb3(0, 6.9, -84, 0xffc678, 13, 24, { cable: 0, flicker: true, speed: 1.7, shaftRadius: 3.4, opacity: 0.025 });

  // Tiny doors, hundreds of them.
  for (let i = 0; i < 13; i += 1) {
    const z = -68 - i * 2.7;
    if (z > -92 && z < -82) continue;
    const y = i % 3 === 0 ? 0 : (i % 3 === 1 ? 2.2 : 4.1);
    addTinyDoor3(-29.9, y, z, Math.PI / 2, [0x5c3b48, 0x3f4d5c, 0x66513d][i % 3]);
    addTinyDoor3(29.9, y, z - 1.1, -Math.PI / 2, [0x4b3c5c, 0x60414b, 0x3f514a][i % 3]);
  }
  addStain3(-29.9, 5.2, -76, Math.PI / 2, 1.6);
  addStain3(29.9, 3.8, -92, -Math.PI / 2, 1.4);
  addStain3(-5, 2.4, -104.7, 0, 1.1);

  // The tape recorder and the last thing she recorded.
  addBox3(1.8, 1.6, 1.1, new THREE.MeshStandardMaterial({ color: 0x151520, roughness: 0.8 }), -22, 0.8, -92);
  const speakerCone = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 1 }));
  speakerCone.position.set(-22, 0.85, -91.42);
  scene3.add(speakerCone);
  const speakerLight = new THREE.PointLight(0x66c9ff, 5, 7, 2);
  speakerLight.position.set(-22, 1.3, -92);
  scene3.add(speakerLight);
  addFloor3(-23, -18, -94, -90, carpetMat, 0.025);

  // Boxes and a chair facing the door.
  addBox3(4.0, 3.0, 7.0, new THREE.MeshStandardMaterial({ color: 0x4b3a30, roughness: 1 }), -25.5, 1.5, -92);
  addBox3(4.5, 3.6, 6.0, new THREE.MeshStandardMaterial({ color: 0x554136, roughness: 1 }), 24.8, 1.8, -71);
  addBox3(1.2, 0.16, 1.2, midWood, 4.2, 0.9, -95.5);
  addBox3(1.2, 1.7, 0.16, midWood, 4.2, 1.65, -96.0);
  for (const [x, z] of [[3.7, -95.9], [4.7, -95.9], [3.7, -95.1], [4.7, -95.1]]) {
    addBox3(0.1, 0.9, 0.1, darkWood, x, 0.45, z);
  }

  // East and west wings. The geometry here is deliberately data-driven so the
  // walkable rectangles and furniture in world.js stay authoritative.
  buildWings3D({
    floorDining,
    floorLast,
    wallDining,
    wallLast,
    ceiling,
    ceilingDark,
    darkWood,
    midWood,
    blackMetal,
    cream,
    fabricPink,
    fabricDark,
    carpetMat,
    runnerMat,
  });

  // Atmosphere.
  scene3.add(new THREE.AmbientLight(0x77718b, 0.62));
  scene3.add(new THREE.HemisphereLight(0x8797c9, 0x1b1018, 0.34));
  const moonLight = new THREE.DirectionalLight(0x9fb8ff, 0.42);
  moonLight.position.set(-14, 14, -16);
  scene3.add(moonLight);
  const fill = new THREE.PointLight(0x8f7fbf, 8, 80, 2);
  fill.position.set(0, 10, -30);
  scene3.add(fill);

  // Dust across every room.
  const spans = ROOMS3.map(room => [
    room.minX, room.maxX, room.minZ, room.maxZ, 0.2, room.height,
  ]);
  const dustCount = 1800;
  const positions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const span = spans[Math.floor(Math.random() * spans.length)];
    positions[i * 3] = span[0] + Math.random() * (span[1] - span[0]);
    positions[i * 3 + 1] = span[4] + Math.random() * (span[5] - span[4]);
    positions[i * 3 + 2] = span[2] + Math.random() * (span[3] - span[2]);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMaterial = new THREE.PointsMaterial({
    color: 0xffd9a0,
    size: 0.075,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  dust3 = new THREE.Points(dustGeometry, dustMaterial);
  scene3.add(dust3);
}

function buildWings3D(m) {
  const byId = id => ROOMS3.find(room => room.id === id);
  const shell = (id, floorMat, wallMat, ceilingMat, doors = []) => {
    const room = byId(id);
    addFloor3(room.minX, room.maxX, room.minZ, room.maxZ, floorMat, 0.002);
    addCeiling3(room.minX, room.maxX, room.minZ, room.maxZ, ceilingMat, room.height);
    const door = side => doors.find(entry => entry.side === side);
    const west = door('west');
    const east = door('east');
    const north = door('north');
    const south = door('south');

    if (west) {
      doorWallX3(room.minX - 0.25, room.minZ, room.maxZ, room.height, wallMat, west.z1, west.z2, west.height || 3.4);
      addDoorFrameX3(room.minX - 0.25, west.z1, west.z2, west.height || 3.4, m.darkWood);
    } else addWallX3(room.minX - 0.25, room.minZ, room.maxZ, room.height, wallMat);
    if (east) {
      doorWallX3(room.maxX + 0.25, room.minZ, room.maxZ, room.height, wallMat, east.z1, east.z2, east.height || 3.4);
      addDoorFrameX3(room.maxX + 0.25, east.z1, east.z2, east.height || 3.4, m.darkWood);
    } else addWallX3(room.maxX + 0.25, room.minZ, room.maxZ, room.height, wallMat);
    if (north) {
      doorWallZ3(room.minZ - 0.25, room.minX, room.maxX, room.height, wallMat, north.x1, north.x2, north.height || 3.4);
      addDoorFrameZ3(room.minZ - 0.25, north.x1, north.x2, north.height || 3.4, m.darkWood);
    } else addWallZ3(room.minZ - 0.25, room.minX, room.maxX, room.height, wallMat);
    if (south) {
      doorWallZ3(room.maxZ + 0.25, room.minX, room.maxX, room.height, wallMat, south.x1, south.x2, south.height || 3.4);
      addDoorFrameZ3(room.maxZ + 0.25, south.x1, south.x2, south.height || 3.4, m.darkWood);
    } else addWallZ3(room.maxZ + 0.25, room.minX, room.maxX, room.height, wallMat);

    addBox3(room.maxX - room.minX, 0.26, 0.32, m.darkWood, (room.minX + room.maxX) / 2, 0.13, room.minZ + 0.16);
    addBox3(room.maxX - room.minX, 0.26, 0.32, m.darkWood, (room.minX + room.maxX) / 2, 0.13, room.maxZ - 0.16);
  };

  const roomLights = (id, points) => {
    const room = byId(id);
    for (const [x, z, y, intensity, range, color] of points) {
      addBulb3(x, y ?? room.height - 0.55, z, color || 0xffd28a, intensity || 11, range || 24, {
        cable: 0.9,
        shaftRadius: 3.2,
        opacity: 0.025,
      });
    }
  };

  const stains = (id, entries) => {
    for (const [x, y, z, rot, scale] of entries) addStain3(x, y, z, rot, scale);
  };

  // East wing: library and study.
  shell('library', m.floorDining, m.wallDining, m.ceiling, [
    { side: 'west', z1: -33, z2: -29 },
    { side: 'east', z1: -33, z2: -29 },
  ]);
  addWindowX3(100.1, -15, 5.2, 4.8, 3.7, m.darkWood);
  addWindowX3(100.1, -42, 5.2, 4.8, 3.7, m.darkWood);
  roomLights('library', [[58, -18, 7.1, 12, 26], [84, -38, 7.1, 12, 26]]);
  addBulb3(70, 3.4, -26, 0xffc478, 9, 13, { cable: 0.5, shaft: false, size: 0.08 });
  stains('library', [[99.9, 3.1, -10, -Math.PI / 2, 1.2], [41, 2.3, -45, Math.PI / 2, 0.9]]);

  shell('study', m.floorDining, m.wallDining, m.ceilingDark, [
    { side: 'west', z1: -33, z2: -29 },
  ]);
  addWindowX3(170.1, -18, 5.0, 4.2, 3.4, m.darkWood);
  addWindowX3(170.1, -40, 5.0, 4.2, 3.4, m.darkWood);
  roomLights('study', [[138, -16, 5.8, 10, 21], [158, -38, 5.8, 9, 21]]);
  addBulb3(145, 2.4, -27, 0xffc478, 8, 12, { cable: 0, shaft: false, size: 0.08 });
  stains('study', [[169.9, 2.8, -12, -Math.PI / 2, 1.0], [121, 2.0, -44, Math.PI / 2, 0.8]]);

  // West wing: chapel and conservatory.
  shell('chapel', m.floorLast, m.wallLast, m.ceiling, [
    { side: 'east', z1: -33, z2: -29 },
    { side: 'west', z1: -33, z2: -29 },
  ]);
  addWindowX3(-39.9, -15, 5.4, 6.4, 5.0, m.darkWood);
  addWindowX3(-39.9, -44, 5.4, 6.4, 5.0, m.darkWood);
  roomLights('chapel', [[-70, -20, 9.2, 15, 32], [-70, -40, 9.2, 13, 30]]);
  stains('chapel', [[-40.1, 3.6, -10, -Math.PI / 2, 1.3], [-99.9, 2.6, -45, Math.PI / 2, 1.0]]);

  shell('conservatory', m.floorLast, m.wallLast, m.ceiling, [
    { side: 'east', z1: -33, z2: -29 },
  ]);
  addWindowX3(-109.9, -15, 5.4, 5.8, 4.2, m.darkWood);
  addWindowX3(-109.9, -44, 5.4, 5.8, 4.2, m.darkWood);
  const conservatoryMoon = new THREE.PointLight(0x9fb8ff, 24, 38, 2);
  conservatoryMoon.position.set(-150, 6.5, -28);
  scene3.add(conservatoryMoon);
  roomLights('conservatory', [[-155, -18, 7.4, 11, 26, 0xcfe0ff], [-126, -38, 7.4, 10, 25, 0xcfe0ff]]);
  stains('conservatory', [[-169.9, 2.7, -12, -Math.PI / 2, 1.1], [-111, 2.2, -45, Math.PI / 2, 0.8]]);

  // South wings: mirror room and nursery.
  shell('mirrorRoom', m.floorLast, m.wallLast, m.ceiling, [
    { side: 'west', z1: -89, z2: -85 },
  ]);
  addWindowX3(110.1, -72, 5.0, 5.4, 4.0, m.darkWood);
  addWindowX3(110.1, -100, 5.0, 5.4, 4.0, m.darkWood);
  roomLights('mirrorRoom', [[68, -72, 7.3, 12, 26], [96, -98, 7.3, 12, 26]]);
  addBulb3(80, 3.1, -90, 0xffe0bd, 9, 14, { cable: 0.3, shaft: false, size: 0.08 });
  stains('mirrorRoom', [[109.9, 3.8, -64, -Math.PI / 2, 1.3], [51, 2.2, -108, Math.PI / 2, 0.9]]);

  shell('nursery', m.floorLast, m.wallLast, m.ceilingDark, [
    { side: 'east', z1: -89, z2: -85 },
  ]);
  addWindowX3(-49.9, -68, 4.8, 4.4, 3.2, m.darkWood);
  addWindowX3(-49.9, -101, 4.8, 4.4, 3.2, m.darkWood);
  roomLights('nursery', [[-84, -74, 5.8, 9, 20], [-68, -100, 5.8, 8, 20]]);
  addBulb3(-80, 2.0, -92, 0xffc9a0, 5, 9, { cable: 0, shaft: false, size: 0.07 });
  stains('nursery', [[-109.9, 2.2, -62, -Math.PI / 2, 0.9], [-51, 1.8, -108, Math.PI / 2, 0.7]]);

  // Halls. They overlap the rooms at both ends so the collision radius never
  // catches on a doorway.
  for (const id of ['eastHall1', 'eastHall2', 'westHall1', 'westHall2', 'eastLastHall', 'westLastHall']) {
    const hall = byId(id);
    addFloor3(hall.minX, hall.maxX, hall.minZ, hall.maxZ, m.floorDining, 0.004);
    addCeiling3(hall.minX, hall.maxX, hall.minZ, hall.maxZ, m.ceilingDark, hall.height);
    addWallZ3(hall.minZ - 0.25, hall.minX, hall.maxX, hall.height, m.wallDining);
    addWallZ3(hall.maxZ + 0.25, hall.minX, hall.maxX, hall.height, m.wallDining);
    addBulb3((hall.minX + hall.maxX) / 2, hall.height - 0.3, (hall.minZ + hall.maxZ) / 2,
      0xffc678, 7, 12, { cable: 0.1, flicker: id !== 'eastHall2', shaftRadius: 1.4, opacity: 0.03 });
  }

  // Tiny doors, because the house keeps making more rooms.
  for (const [x, z, rot, color] of [
    [26, -32.9, 0, 0x5c3b48], [34, -29.1, Math.PI, 0x3f4d5c],
    [105, -32.9, 0, 0x66513d], [115, -29.1, Math.PI, 0x4b3c5c],
    [-26, -32.9, 0, 0x60414b], [-34, -29.1, Math.PI, 0x3f514a],
    [-102, -32.9, 0, 0x5c3b48], [-108, -29.1, Math.PI, 0x4b3c5c],
    [34, -88.9, 0, 0x66513d], [46, -85.1, Math.PI, 0x3f4d5c],
    [-34, -88.9, 0, 0x60414b], [-46, -85.1, Math.PI, 0x4b3c5c],
  ]) addTinyDoor3(x, 0, z, rot, color);

  addWingFurniture3(m);
}

function addWingFurniture3(m) {
  const cache = new Map();
  const mat = (color, roughness = 0.9, metalness = 0) => {
    const key = `${color}/${roughness}/${metalness}`;
    if (!cache.has(key)) {
      cache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    }
    return cache.get(key);
  };
  const cyl = (rt, rb, h, segments, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene3.add(mesh);
    return mesh;
  };
  const sph = (r, material, x, y, z, segments = 12) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, segments, segments), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene3.add(mesh);
    return mesh;
  };
  const bookColors = [0x6b3552, 0x8c526a, 0x3f514a, 0x4b3c5c, 0x9a6b4b, 0x4d5c6b];
  const bookMats = bookColors.map(color => mat(color, 0.95));

  for (const piece of FURNITURE3) {
    const { kind, x, z, w, d, h } = piece;
    const wood = m.midWood;
    const dark = m.darkWood;
    const metal = m.blackMetal;

    if (kind === 'rug') {
      addBox3(w, 0.02, d, m.carpetMat, x, 0.035, z);
      continue;
    }

    if (kind === 'bookshelf') {
      addBox3(w, h, d, wood, x, h / 2, z);
      addBox3(w - 0.3, h - 0.3, d + 0.04, dark, x, h / 2, z - 0.03);
      const rows = 5;
      for (let row = 0; row < rows; row += 1) {
        const shelfY = 0.45 + row * (h - 0.7) / rows;
        addBox3(w - 0.35, 0.1, d + 0.08, m.cream, x, shelfY, z);
        for (let i = 0; i < 12; i += 1) {
          const bx = x - w / 2 + 0.35 + i * (w - 0.7) / 12;
          const bh = 0.55 + ((i * 7 + row * 3) % 5) * 0.11;
          addBox3((w - 0.7) / 13, bh, d * 0.6, bookMats[(i + row) % bookMats.length], bx, shelfY + 0.05 + bh / 2, z + d * 0.12);
        }
      }
      continue;
    }

    if (kind === 'table' || kind === 'desk' || kind === 'console' || kind === 'sideTable') {
      const top = kind === 'desk' ? 0.2 : 0.16;
      addBox3(w, top, d, wood, x, h, z);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox3(0.16, h, 0.16, dark, x + sx * (w / 2 - 0.25), h / 2, z + sz * (d / 2 - 0.22));
        }
      }
      if (kind === 'desk') {
        addBox3(w * 0.34, h * 0.55, d * 0.8, dark, x + w * 0.22, h * 0.42, z);
        for (let i = 0; i < 3; i += 1) {
          addBox3(w * 0.2, 0.05, 0.06, metal, x + w * 0.22, h * 0.28 + i * h * 0.14, z + d * 0.41);
        }
        addBox3(w * 0.36, 0.05, d * 0.55, m.cream, x - w * 0.16, h + 0.04, z);
      }
      continue;
    }

    if (kind === 'chair' || kind === 'rockingChair') {
      addBox3(w, 0.16, d, wood, x, h * 0.58, z);
      addBox3(w, h * 0.62, 0.16, wood, x, h * 0.78, z + d / 2 - 0.1);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox3(0.12, h * 0.58, 0.12, dark, x + sx * (w / 2 - 0.18), h * 0.29, z + sz * (d / 2 - 0.18));
        }
      }
      if (kind === 'rockingChair') {
        for (const sx of [-1, 1]) {
          const rocker = addBox3(w * 0.9, 0.12, 0.18, dark, x, 0.12, z + sx * d * 0.35);
          rocker.rotation.z = sx * 0.12;
        }
      }
      continue;
    }

    if (kind === 'armchair' || kind === 'chaise') {
      addBox3(w, h * 0.55, d, m.fabricDark, x, h * 0.32, z);
      addBox3(w, h * 0.75, d * 0.26, m.fabricDark, x, h * 0.62, z + d * 0.35);
      for (const sx of [-1, 1]) {
        addBox3(w * 0.18, h * 0.5, d, m.fabricDark, x + sx * w * 0.41, h * 0.45, z);
      }
      if (kind === 'chaise') addBox3(w * 0.7, h * 0.45, d * 0.3, m.fabricPink, x - w * 0.1, h * 0.58, z + d * 0.28);
      continue;
    }

    if (kind === 'pew') {
      addBox3(w, 0.18, d, wood, x, h * 0.58, z);
      addBox3(w, h * 0.7, 0.18, wood, x, h * 0.78, z + d / 2 - 0.1);
      for (const sx of [-1, 1]) {
        addBox3(0.18, h * 0.58, d * 0.8, dark, x + sx * (w / 2 - 0.15), h * 0.29, z);
      }
      addBox3(w * 0.9, 0.08, 0.5, m.carpetMat, x, h * 0.68, z + d * 0.1);
      continue;
    }

    if (kind === 'bench') {
      addBox3(w, 0.16, d, wood, x, h * 0.55, z);
      addBox3(w, h * 0.55, 0.14, wood, x, h * 0.72, z + d / 2 - 0.08);
      for (const sx of [-1, 1]) {
        addBox3(0.16, h * 0.55, d * 0.75, dark, x + sx * (w / 2 - 0.2), h * 0.28, z);
      }
      continue;
    }

    if (kind === 'cabinet' || kind === 'dresser' || kind === 'fileCabinet' || kind === 'toyChest' || kind === 'wardrobe') {
      addBox3(w, h, d, kind === 'toyChest' ? dark : wood, x, h / 2, z);
      const drawers = kind === 'fileCabinet' ? 3 : (kind === 'wardrobe' ? 1 : 2);
      for (let i = 0; i < drawers; i += 1) {
        const dy = h * (0.25 + i * 0.32);
        addBox3(w * 0.82, h * 0.22, 0.08, kind === 'toyChest' ? wood : dark, x, dy, z + d / 2 + 0.02);
        addBox3(0.18, 0.06, 0.08, metal, x, dy, z + d / 2 + 0.08);
      }
      continue;
    }

    if (kind === 'shelves') {
      addBox3(w, h, d, wood, x, h / 2, z);
      for (let i = 1; i < 5; i += 1) addBox3(w + 0.06, 0.1, d - 0.2, dark, x, i * h / 5, z);
      continue;
    }

    if (kind === 'crib' || kind === 'smallBed') {
      const base = kind === 'crib' ? 0.5 : 0.38;
      addBox3(w, base, d, dark, x, base / 2, z);
      addBox3(w - 0.25, 0.3, d - 0.25, m.cream, x, base + 0.12, z);
      addBox3(w * 0.32, 0.18, d * 0.22, m.cream, x, base + 0.33, z + d * 0.32);
      addBox3(w * 0.82, 0.16, d * 0.55, m.fabricPink, x, base + 0.3, z - d * 0.08);
      if (kind === 'crib') {
        for (const sx of [-1, 1]) {
          addBox3(0.1, h, 0.1, wood, x + sx * w * 0.45, h / 2, z + d * 0.42);
          addBox3(0.1, h, 0.1, wood, x + sx * w * 0.45, h / 2, z - d * 0.42);
        }
        for (let i = 0; i < 8; i += 1) {
          const bx = x - w * 0.4 + i * w * 0.8 / 7;
          addBox3(0.055, h * 0.8, 0.055, wood, bx, h * 0.55, z + d * 0.43);
          addBox3(0.055, h * 0.8, 0.055, wood, bx, h * 0.55, z - d * 0.43);
        }
      }
      continue;
    }

    if (kind === 'planter' || kind === 'plant') {
      cyl(w * 0.34, w * 0.28, 0.75, 12, mat(0x6d4b3a, 0.95), x, 0.38, z);
      if (kind === 'planter') addBox3(w, 0.35, d, mat(0x3d2b23, 0.98), x, 0.18, z);
      const stem = cyl(0.08, 0.12, h * 0.55, 8, mat(0x3f5138, 0.98), x, h * 0.45, z);
      stem.rotation.z = (Math.random() - 0.5) * 0.12;
      for (let i = 0; i < 7; i += 1) {
        const angle = i / 7 * Math.PI * 2 + Math.random();
        sph(0.34 + Math.random() * 0.3, mat(i % 2 ? 0x4b6b4c : 0x3f5c42, 0.95),
          x + Math.cos(angle) * w * 0.25, h * 0.7 + Math.random() * h * 0.25, z + Math.sin(angle) * d * 0.25);
      }
      continue;
    }

    if (kind === 'fountain') {
      cyl(w * 0.48, w * 0.5, 0.65, 20, mat(0x8d8a82, 0.9), x, 0.33, z);
      cyl(w * 0.4, w * 0.4, 0.16, 20, mat(0x384f63, 0.2, 0.3), x, 0.7, z);
      cyl(0.35, 0.45, h * 0.75, 12, mat(0x9a978e, 0.88), x, h * 0.55, z);
      sph(0.42, mat(0x9a978e, 0.88), x, h * 0.95, z, 12);
      continue;
    }

    if (kind === 'vanity') {
      addBox3(w, 0.18, d, wood, x, h, z);
      for (const sx of [-1, 1]) {
        addBox3(0.16, h, 0.16, dark, x + sx * (w / 2 - 0.25), h / 2, z + d * 0.3);
        addBox3(0.16, h, 0.16, dark, x + sx * (w / 2 - 0.25), h / 2, z - d * 0.3);
      }
      for (let i = 0; i < 3; i += 1) {
        addBox3(w * 0.22, 0.12, 0.06, metal, x - w * 0.28 + i * w * 0.28, h - 0.08, z + d * 0.42);
      }
      continue;
    }

    if (kind === 'mirror') {
      const frame = mat(0x2a1a15, 0.85);
      addBox3(w, h, 0.16, frame, x, h / 2, z);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.45, h - 0.45),
        new THREE.MeshStandardMaterial({ color: 0x9aa6b8, metalness: 0.92, roughness: 0.06 }));
      glass.position.set(x, h / 2, z + 0.09);
      scene3.add(glass);
      continue;
    }

    if (kind === 'grandfatherClock') {
      addBox3(w, h, d, wood, x, h / 2, z);
      addBox3(w * 0.8, h * 0.3, 0.08, dark, x, h * 0.79, z + d / 2 + 0.02);
      const face = new THREE.Mesh(new THREE.CircleGeometry(w * 0.27, 20),
        new THREE.MeshStandardMaterial({ color: 0xd7c8a8, roughness: 0.9 }));
      face.position.set(x, h * 0.79, z + d / 2 + 0.07);
      scene3.add(face);
      addBox3(0.05, h * 0.22, 0.05, metal, x, h * 0.35, z + d / 2 + 0.03);
      continue;
    }

    if (kind === 'globe') {
      cyl(0.06, 0.06, h * 0.72, 8, metal, x, h * 0.36, z);
      sph(w * 0.42, mat(0x4c6f82, 0.5, 0.25), x, h * 0.72, z, 20);
      addBox3(w * 0.85, 0.1, w * 0.85, dark, x, 0.08, z);
      continue;
    }

    if (kind === 'statue') {
      addBox3(w, 0.5, d, dark, x, 0.25, z);
      cyl(w * 0.18, w * 0.32, h * 0.65, 8, mat(0x7a7770, 0.95), x, h * 0.38, z);
      sph(w * 0.17, mat(0x7a7770, 0.95), x, h * 0.78, z, 12);
      continue;
    }

    if (kind === 'altar') {
      addBox3(w, h, d, wood, x, h / 2, z);
      addBox3(w + 0.35, 0.08, d + 0.35, m.cream, x, h + 0.02, z);
      for (const sx of [-0.3, 0, 0.3]) {
        cyl(0.06, 0.06, 0.55, 8, m.cream, x + sx * w * 0.3, h + 0.3, z);
        sph(0.08, new THREE.MeshBasicMaterial({ color: 0xffb35c }), x + sx * w * 0.3, h + 0.6, z, 8);
      }
      continue;
    }

    if (kind === 'lectern') {
      addBox3(w * 0.65, h * 0.7, d * 0.65, wood, x, h * 0.35, z);
      const top = addBox3(w, 0.12, d, dark, x, h * 0.82, z);
      top.rotation.x = -0.32;
      continue;
    }

    if (kind === 'coatRack') {
      cyl(0.06, 0.08, h, 8, dark, x, h / 2, z);
      for (let i = 0; i < 5; i += 1) {
        const angle = i / 5 * Math.PI * 2;
        addBox3(0.06, 0.06, 0.55, metal, x + Math.cos(angle) * 0.22, h * 0.78, z + Math.sin(angle) * 0.22, angle);
      }
      continue;
    }

    if (kind === 'floorLamp') {
      cyl(0.05, 0.07, h * 0.82, 8, dark, x, h * 0.41, z);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 14, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xc99a59, roughness: 0.75, side: THREE.DoubleSide }));
      shade.position.set(x, h * 0.88, z);
      scene3.add(shade);
      continue;
    }

    if (kind === 'candleStand') {
      cyl(0.05, 0.08, h, 8, dark, x, h / 2, z);
      for (const offset of [-0.18, 0, 0.18]) {
        cyl(0.05, 0.05, 0.35, 8, m.cream, x + offset, h + 0.18, z);
        sph(0.045, new THREE.MeshBasicMaterial({ color: 0xffb35c }), x + offset, h + 0.4, z, 8);
      }
      continue;
    }

    if (kind === 'mobile') {
      addBox3(0.05, h, 0.05, dark, x, h / 2, z);
      for (const [dx, dz, color] of [[0.7, 0, 0xd7b7ff], [-0.55, 0.3, 0xa8e6c1], [0.2, -0.6, 0xffd28a]]) {
        addBox3(0.9, 0.05, 0.05, dark, x + dx / 2, h * 0.8, z + dz / 2);
        sph(0.12, mat(color, 0.8), x + dx, h * 0.65, z + dz, 10);
      }
      continue;
    }
  }
}

function init3D() {
  if (renderer3) return true;
  buildTextures();
  scene3 = new THREE.Scene();
  scene3.background = new THREE.Color(0x030307);
  scene3.fog = new THREE.FogExp2(0x05050a, 0.016);
  camera3 = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 300);
  camera3.rotation.order = 'YXZ';
  try {
    renderer3 = new THREE.WebGLRenderer({ canvas: scene3d, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.error(error);
    ui.fadeText.textContent = 'this room needs webgl.';
    ui.fade.classList.add('visible');
    return false;
  }
  renderer3.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer3.setSize(window.innerWidth, window.innerHeight, false);
  renderer3.outputColorSpace = THREE.SRGBColorSpace;
  renderer3.toneMapping = THREE.ACESFilmicToneMapping;
  renderer3.toneMappingExposure = 1.02;
  renderer3.shadowMap.enabled = true;
  renderer3.shadowMap.type = THREE.PCFSoftShadowMap;
  buildRoom3D();

  playerLight = new THREE.SpotLight(0xffe0bd, 22, 28, Math.PI / 5.5, 0.72, 1.6);
  playerLight.castShadow = true;
  playerLight.shadow.mapSize.set(1024, 1024);
  playerLight.shadow.camera.near = 0.1;
  playerLight.shadow.camera.far = 28;
  playerLight.shadow.bias = -0.0004;
  scene3.add(playerLight);
  scene3.add(playerLight.target);

  buildNotes3D();
  updateCamera3D();
  return true;
}

function updateCamera3D() {
  if (!camera3) return;
  const bob = reducedMotion ? 0 : Math.sin(player3.bob) * 0.035;
  const breath = reducedMotion ? 0 : Math.sin(state.time * 1.35) * 0.006;
  camera3.position.set(player3.pos.x, 1.68 + bob + breath, player3.pos.z);
  const sway = reducedMotion ? 0 : Math.sin(state.time * 0.73) * 0.0025;
  camera3.rotation.set(player3.pitch + sway, player3.yaw, 0);
  if (playerLight) {
    playerLight.position.copy(camera3.position);
    const direction = new THREE.Vector3();
    camera3.getWorldDirection(direction);
    playerLight.target.position.copy(camera3.position).addScaledVector(direction, 9);
    playerLight.target.updateMatrixWorld();
  }
}

/* ------------------------------------------------------------------ */
/* notes in the big room                                              */
/* ------------------------------------------------------------------ */
/* notes in the big room                                              */
/* ------------------------------------------------------------------ */

const noteDefinitions = [
  {
    id: 'window',
    title: 'the window',
    color: 0x9ecbff,
    pos: new THREE.Vector3(NOTE_SPOTS.window[0], 1.55, NOTE_SPOTS.window[1]),
    body: [
      'you always open the window before you sit down. i started leaving it open for you.',
      "the rain gets on the desk and i don't move the papers. you said the marks looked like a map.",
      'the window is still open. i think it is waiting for you to come back and close it.',
    ],
  },
  {
    id: 'photo',
    title: 'the photo',
    color: 0xffd28a,
    pos: new THREE.Vector3(NOTE_SPOTS.photo[0], 1.2, NOTE_SPOTS.photo[1]),
    body: [
      'you took this one. i am doing a peace sign because i never know what to do with my hands.',
      "joe's eyes are closed. cing is a blur. you said it was the best one. i kept it.",
      'i keep the negative in the library. do not look at it under the lamp. i am serious.',
    ],
  },
  {
    id: 'calendar',
    title: 'the calendar',
    color: 0xffa9c4,
    pos: new THREE.Vector3(NOTE_SPOTS.calendar[0], 1.35, NOTE_SPOTS.calendar[1]),
    body: [
      'you marked the days you came over in yellow. i crossed out the days i could not get out of bed.',
      'you never asked what the black squares meant. you just kept coming.',
      'some days i crossed out before they happened. that felt efficient.',
    ],
  },
  {
    id: 'cup',
    title: 'the cup',
    color: 0xffc987,
    pos: new THREE.Vector3(NOTE_SPOTS.cup[0], 1.25, NOTE_SPOTS.cup[1]),
    body: [
      'i make tea for two and then remember you are not here.',
      'your cup is still on the floor by the desk. i keep washing it and putting it back.',
      'you always said you would come back for it. i believed you. i still put it in the same place.',
    ],
  },
  {
    id: 'drawing',
    title: 'the drawing',
    color: 0xd7b7ff,
    pos: new THREE.Vector3(NOTE_SPOTS.drawing[0], 1.3, NOTE_SPOTS.drawing[1]),
    body: [
      'i drew the house from memory. then i added a room so the drawing would be right.',
      'then i added another room. the house is very big now.',
      'i think it is trying to keep you. i did not tell it to. i do not think i had to.',
    ],
  },
  {
    id: 'key',
    title: 'the key',
    color: 0xffe0a3,
    pos: new THREE.Vector3(NOTE_SPOTS.key[0], 1.35, NOTE_SPOTS.key[1]),
    body: [
      "there is a key in the desk. it doesn't fit any door.",
      "i made a door for it anyway. i don't remember where. i think you should keep it.",
      'if you find the door, do not open it until you are sure you want to come back.',
    ],
  },
  {
    id: 'garden',
    title: 'the garden',
    color: 0xa8e6c1,
    pos: new THREE.Vector3(NOTE_SPOTS.garden[0], 1.3, NOTE_SPOTS.garden[1]),
    body: [
      'the plants are the only things i never had to explain myself to.',
      'they lean toward the window. i keep the window closed now.',
      'i water them every morning. i do not know why i said every morning. i do not know what time it is when i do it.',
    ],
  },
  {
    id: 'chair',
    title: 'the chair',
    color: 0xc7b8ff,
    pos: new THREE.Vector3(NOTE_SPOTS.chair[0], 1.3, NOTE_SPOTS.chair[1]),
    body: [
      'i put a chair at the end of the aisle. i sat there for a while.',
      'the room kept getting bigger. i think it wanted me to stay.',
      'i think it wants you to stay too. i am sorry. i did not know how to ask.',
    ],
  },
  {
    id: 'voice',
    title: 'the voice',
    color: 0xa99bff,
    pos: new THREE.Vector3(NOTE_SPOTS.voice[0], 1.0, NOTE_SPOTS.voice[1]),
    body: [
      'joe let me use his tape recorder. you can hear a door closing at 2:14. he kept that part in.',
      'i recorded this for you three times. i kept apologizing to the microphone. you would have laughed at that.',
      'at 2:14 there is a second voice. i do not know who it is. joe says it is me. i do not think it is me.',
    ],
  },
  {
    id: 'mirror',
    title: 'the mirror',
    color: 0xc9e4ff,
    pos: new THREE.Vector3(NOTE_SPOTS.mirror[0], 1.35, NOTE_SPOTS.mirror[1]),
    body: [
      'i practiced my face in the mirror before you came over. i wanted to look easy to love.',
      'the mirror is a half-second late. i think it is deciding which one is the practice.',
      'if you see me in the hall, wait for the second one. the first one is only trying to be kind.',
    ],
  },
];

const finalNoteDefinition = {
  id: 'last-page',
  title: 'the last page',
  color: 0xffe28a,
  final: true,
  pos: new THREE.Vector3(FINAL_SPOT[0], 1.55, FINAL_SPOT[1]),
  body: [
    'mau. if you are reading this, you found all ten small things. that means you were paying attention.',
    "i don't know where the performance ends and i begin. i don't know if there is a version of me that isn't trying to be easy to love.",
    'the house added rooms while i was asleep. i think it was trying to make enough space for you to stay. i think it misunderstood what you needed.',
    'you never asked me to be easy. you just sat there. you drew your lamps. you let the silence happen.',
    'the door opens inward. it always did. if you are still here, it is because you chose to be.',
  ],
};

let activeNote3 = null;
let cachedFinalFlag = null;

function makeNote3D(definition) {
  const group = new THREE.Group();
  group.position.copy(definition.pos);

  const paper = new THREE.Sprite(new THREE.SpriteMaterial({
    map: noteTexture,
    color: definition.color || 0xffffff,
    transparent: true,
    depthWrite: false,
  }));
  paper.scale.set(1.05, 1.45, 1);
  group.add(paper);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: definition.color || 0xffd28a,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  glow.scale.set(3.2, 3.2, 1);
  glow.position.z = -0.02;
  group.add(glow);

  if (definition.final) {
    const light = new THREE.PointLight(definition.color || 0xffd28a, 18, 12, 2);
    light.position.set(0, 0, 0.3);
    group.add(light);
  }

  group.userData = {
    id: definition.id,
    title: definition.title,
    body: definition.body,
    color: definition.color,
    final: Boolean(definition.final),
    collected: false,
    baseY: definition.pos.y,
    phase: Math.random() * Math.PI * 2,
    glow,
    paper,
  };
  return group;
}

function buildNotes3D() {
  notes3 = [];
  for (const definition of noteDefinitions) {
    const note = makeNote3D(definition);
    notes3.push(note);
    scene3.add(note);
  }
}

function spawnFinalNote() {
  if (!scene3 || state.finalSpawned) return;
  state.finalSpawned = true;
  finalNote3 = makeNote3D(finalNoteDefinition);
  notes3.push(finalNote3);
  scene3.add(finalNote3);
  updateHud();
  sound.chime();
  toast('the last page is by the door. she left it for you.');
}

function start3D() {
  const ready = init3D();
  if (!ready) return false;

  state.phase = '3d';
  state.paused = false;
  state.near3d = null;
  state.room = 'the small room';
  state.visitedRooms = new Set(['bedroom']);
  player3.pos.set(START3.x, 0, START3.z);
  player3.yaw = 0;
  player3.pitch = -0.03;
  player3.stamina = 100;
  player3.bob = 0;
  player3.step = 0;
  scene2d.classList.add('hidden-canvas');
  scene3d.classList.remove('hidden-canvas');
  show(ui.hud);
  show(ui.controls);
  show(ui.staminaWrap);
  show(ui.crosshair);
  hide(ui.note);
  setPrompt('');
  ui.roomLabel.textContent = 'the small room';
  ui.controlsText.textContent = 'WASD move · mouse look · Shift run · E read · F fullscreen · hold Esc to leave';
  ui.staminaBar.style.width = `${player3.stamina}%`;
  updateHud();
  sound.ambient3D();
  ui.pause.classList.remove('hidden');
  pointerLocked = false;
  state.nextCreak = state.time + 8 + Math.random() * 7;
  state.nextKnock = state.time + 18 + Math.random() * 16;
  updateCamera3D();
  return true;
}

/* ------------------------------------------------------------------ */
/* mouse look                                                         */
/* ------------------------------------------------------------------ */

scene3d.addEventListener('click', () => {
  if (state.phase !== '3d' || state.noteOpen || state.dialogueOpen) return;
  if (document.pointerLockElement === scene3d) return;
  const request = scene3d.requestPointerLock?.();
  if (request && typeof request.catch === 'function') request.catch(() => {});
});

scene3d.addEventListener('mousedown', event => {
  if (state.phase !== '3d' || state.noteOpen || state.dialogueOpen) return;
  if (event.button !== 0) return;
  dragging = true;
  lastMouseX = event.clientX;
  lastMouseY = event.clientY;
  hide(ui.pause);
});

window.addEventListener('mouseup', () => {
  dragging = false;
});

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === scene3d;
  if (pointerLocked) {
    hide(ui.pause);
  } else if (state.phase === '3d' && !state.noteOpen && !state.dialogueOpen) {
    show(ui.pause);
  }
});

document.addEventListener('mousemove', event => {
  if (state.phase !== '3d' || state.noteOpen || state.dialogueOpen) return;
  if (pointerLocked) {
    player3.yaw -= event.movementX * 0.0022;
    player3.pitch -= event.movementY * 0.0022;
  } else if (dragging) {
    const dx = event.clientX - lastMouseX;
    const dy = event.clientY - lastMouseY;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
    player3.yaw -= dx * 0.004;
    player3.pitch -= dy * 0.004;
  } else {
    return;
  }
  player3.pitch = clamp(player3.pitch, -1.35, 1.25);
  updateCamera3D();
});

scene3d.addEventListener('contextmenu', event => event.preventDefault());

function roomAt3(x, z) {
  const hits = ROOMS3.filter(room =>
    x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ);
  return hits.find(room => room.kind === 'room') || hits[0] || null;
}

function insideWalk3(x, z, radius = 0) {
  return ROOMS3.some(room =>
    x > room.minX + radius && x < room.maxX - radius &&
    z > room.minZ + radius && z < room.maxZ - radius);
}

function collides3D(x, z) {
  const radius = 0.42;
  if (!insideWalk3(x, z, radius)) return true;
  for (const obstacle of OBSTACLES3) {
    if (
      x > obstacle.minX - radius &&
      x < obstacle.maxX + radius &&
      z > obstacle.minZ - radius &&
      z < obstacle.maxZ + radius
    ) {
      return true;
    }
  }
  return false;
}

function move3D(x, z) {
  const dx = x - player3.pos.x;
  const dz = z - player3.pos.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  for (let i = 1; i <= steps; i += 1) {
    const nx = player3.pos.x + dx / steps;
    const nz = player3.pos.z + dz / steps;
    if (!collides3D(nx, player3.pos.z)) player3.pos.x = nx;
    if (!collides3D(player3.pos.x, nz)) player3.pos.z = nz;
  }
}

function findNear3D() {
  let best = null;
  let bestDistance = 6.0;
  for (const note of notes3) {
    if (!note.visible || note.userData.collected) continue;
    const distance = Math.hypot(player3.pos.x - note.position.x, player3.pos.z - note.position.z);
    if (distance < bestDistance) {
      best = note;
      bestDistance = distance;
    }
  }
  return best;
}

function updatePrompt3D() {
  if (state.noteOpen || state.dialogueOpen) {
    setPrompt('');
    state.near3d = null;
    return;
  }
  const near = findNear3D();
  state.near3d = near;
  if (near) {
    setPrompt(near.userData.final ? 'E — read the last page' : 'E — read the note');
  } else {
    setPrompt('');
  }
}

function update3D(dt) {
  const time = state.time;

  for (const note of notes3) {
    if (!note.visible || note.userData.collected) continue;
    note.position.y = note.userData.baseY + (reducedMotion ? 0 : Math.sin(time * 1.25 + note.userData.phase) * 0.07);
    if (note.userData.glow) {
      note.userData.glow.material.opacity = 0.4 + Math.sin(time * 1.6 + note.userData.phase) * 0.12;
    }
  }
  if (dust3 && !reducedMotion) {
    dust3.position.y = Math.sin(time * 0.17) * 0.05;
  }

  for (const flicker of flickerLights) {
    const wave = 0.5 + 0.5 * Math.sin(time * flicker.speed + flicker.phase);
    let value = 0.52 + wave * 0.48;
    if (flicker.broken && Math.sin(time * 13.0 + flicker.phase) > 0.83) value *= 0.12;
    flicker.light.intensity = flicker.base * value;
  }

  if (figure3) {
    const distance = Math.hypot(player3.pos.x - figure3.position.x, player3.pos.z - figure3.position.z);
    const opacity = clamp((distance - 12) / 13, 0, 0.62);
    figure3.traverse(child => {
      if (child.material) {
        child.material.transparent = true;
        child.material.opacity = opacity;
      }
    });
    if (!state.figureSeen && distance < 19) {
      state.figureSeen = true;
      sound.whisper();
      toast('someone was standing in the doorway. when you look again, they are not.', 4200);
    }
  }

  const room = roomAt3(player3.pos.x, player3.pos.z);
  if (room && room.label !== state.room) {
    state.room = room.label;
    ui.roomLabel.textContent = room.label;
    if (!state.visitedRooms.has(room.id)) {
      state.visitedRooms.add(room.id);
      const line = {
        hallA: 'the hallway is longer than the house.',
        dining: 'she set the table for four.',
        hallB: 'the ceiling is lower here.',
        last: 'the last room is mostly door.',
        eastHall1: 'the east hall smells like paper.',
        library: 'the shelves go higher than the ceiling.',
        eastHall2: 'someone has been writing in the margins.',
        study: 'every book is open to the same page.',
        westHall1: 'the west hall smells like rain.',
        chapel: 'the pews are all facing the wrong way.',
        westHall2: 'something is still growing in here.',
        conservatory: 'the plants are alive. nothing else is.',
        eastLastHall: 'the mirrors are a half-second late.',
        mirrorRoom: 'you are still in the doorway. you are also already inside.',
        westLastHall: 'the mobile is turning in a room with no wind.',
        nursery: 'the crib is made. the blanket is warm.',
      }[room.id];
      if (line) toast(line, 3400);
    }
  }

  if (state.time > state.nextCreak) {
    sound.creak();
    state.nextCreak = state.time + 9 + Math.random() * 14;
  }
  if (state.time > state.nextKnock) {
    sound.knock();
    state.nextKnock = state.time + 16 + Math.random() * 26;
  }

  if (state.paused || state.noteOpen || state.dialogueOpen) {
    player3.moving = false;
    updatePrompt3D();
    return;
  }

  let forward = 0;
  let strafe = 0;
  if (keys.up) forward += 1;
  if (keys.down) forward -= 1;
  if (keys.right) strafe += 1;
  if (keys.left) strafe -= 1;

  player3.moving = forward !== 0 || strafe !== 0;
  if (player3.moving) {
    const length = Math.hypot(forward, strafe) || 1;
    const sin = Math.sin(player3.yaw);
    const cos = Math.cos(player3.yaw);
    const vx = (-sin * forward + cos * strafe) / length;
    const vz = (-cos * forward - sin * strafe) / length;
    const wantsSprint = keys.shift && player3.stamina > 0.5;
    const speed = wantsSprint ? 7.4 : 4.1;
    move3D(player3.pos.x + vx * speed * dt, player3.pos.z + vz * speed * dt);
    player3.stamina = clamp(
      player3.stamina + (wantsSprint ? -24 : 9) * dt,
      0,
      100
    );
    player3.bob += dt * (wantsSprint ? 12 : 8);
    player3.step += dt * (wantsSprint ? 2.8 : 1.75);
    if (player3.step > 1) {
      player3.step = 0;
      sound.step();
    }
  } else {
    player3.stamina = clamp(player3.stamina + 16 * dt, 0, 100);
    player3.bob += dt * 2;
  }

  ui.staminaBar.style.width = `${Math.round(player3.stamina)}%`;
  updateCamera3D();
  updatePrompt3D();
}

function interact3D() {
  if (state.phase !== '3d' || state.paused || state.noteOpen || state.dialogueOpen) return;
  if (state.near3d) openNote(state.near3d);
}

async function openFinalNote(note) {
  if (cachedFinalFlag) {
    showNoteCard({
      kicker: 'the last page',
      title: note.userData.title,
      body: note.userData.body,
      extra: {
        label: 'the flag',
        code: cachedFinalFlag,
        note: 'the door opens inward. it always did.',
      },
    });
    state.finalRead = true;
    return;
  }

  showNoteCard({
    kicker: 'the last page',
    title: note.userData.title,
    body: note.userData.body,
    extra: {
      label: 'the door is thinking...',
      note: 'you have all ten small things.',
    },
    hint: 'E / click to close',
  });

  try {
    queuePosition(true);
    await syncMovement();
    const data = await gameRequest('complete');
    cachedFinalFlag = data.flag;
    if (!state.noteOpen) return;
    showNoteCard({
      kicker: 'the last page',
      title: note.userData.title,
      body: note.userData.body,
      extra: {
        label: 'the flag',
        code: data.flag,
        note: 'the door opens inward. it always did.',
      },
    });
    state.finalRead = true;
    sound.chime();
  } catch (error) {
    if (!state.noteOpen) return;
    showNoteCard({
      kicker: 'the last page',
      title: note.userData.title,
      body: note.userData.body,
      extra: {
        label: 'the door stayed shut.',
        note: String(error.message || error),
      },
    });
  }
}

/* ------------------------------------------------------------------ */
/* main loop                                                          */
/* ------------------------------------------------------------------ */

function frame(now) {
  const previous = state.lastFrame || now;
  const dt = Math.min(0.05, (now - previous) / 1000);
  state.lastFrame = now;
  state.time += dt;

  if (state.started) {
    if (state.phase === '2d') {
      update2D(dt);
      updatePrompt2D();
      drawRoom2D();
      queuePosition();
    } else if (state.phase === '3d') {
      update3D(dt);
      queuePosition();
      if (renderer3 && scene3 && camera3) renderer3.render(scene3, camera3);
    }
  }

  if (movementPath.length > 240) {
    movementPath = movementPath.filter((point, index) => index % 2 === 0 || index === movementPath.length - 1);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  if (renderer3 && camera3) {
    camera3.aspect = window.innerWidth / window.innerHeight;
    camera3.updateProjectionMatrix();
    renderer3.setSize(window.innerWidth, window.innerHeight, false);
  }
});

ui.mute.addEventListener('click', () => {
  state.muted = !state.muted;
  sound.setMuted(state.muted);
  ui.mute.textContent = state.muted ? 'sound off' : 'sound on';
});

ui.fullscreen.addEventListener('click', toggleGameFullscreen);
document.addEventListener('fullscreenchange', updateFullscreenUi);
updateFullscreenUi();

updateHud();
requestAnimationFrame(frame);

