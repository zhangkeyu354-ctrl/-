const THEMES = [
  { id: "strawberry", name: "草莓", accent: "#ff6b83", paper: "#fff5f6" },
  { id: "watermelon", name: "西瓜", accent: "#ff617b", paper: "#fff7f5" },
  { id: "apple", name: "苹果", accent: "#ff7058", paper: "#fff7f4" },
  { id: "pear", name: "香梨", accent: "#bddf5a", paper: "#fbfff2" },
  { id: "peach", name: "蜜桃", accent: "#ffad7a", paper: "#fff7f1" },
  { id: "lemon", name: "柠檬", accent: "#ffd34f", paper: "#fffcee" },
  { id: "orange", name: "橙子", accent: "#ffab44", paper: "#fff8ee" },
  { id: "kiwi", name: "奇异果", accent: "#7fcf66", paper: "#f6fff1" },
  { id: "blueberry", name: "蓝莓", accent: "#6a82ff", paper: "#f6f7ff" },
  { id: "grape", name: "葡萄", accent: "#8f67d9", paper: "#faf6ff" },
  { id: "cherry", name: "樱桃", accent: "#ff5a5a", paper: "#fff5f5" },
  { id: "pineapple", name: "菠萝", accent: "#ffca42", paper: "#fffbed" },
  { id: "cat", name: "小猫", accent: "#f2a35e", paper: "#fff9f2" },
  { id: "rabbit", name: "兔兔", accent: "#f4bfd1", paper: "#fff8fc" },
  { id: "bear", name: "小熊", accent: "#c89a63", paper: "#fff8f1" },
  { id: "fox", name: "小狐", accent: "#ff8a4f", paper: "#fff7f1" },
  { id: "chick", name: "小鸡", accent: "#ffd868", paper: "#fffcef" },
  { id: "frog", name: "青蛙", accent: "#6ecb7d", paper: "#f5fff6" }
];

const TOTAL_PAIRS = THEMES.length;
const PREVIEW_MS = 2400;
const BEST_SCORE_KEY = "memory-fruit-best-score";
const INK = "#1f1b1a";
const SVG_NS = "http://www.w3.org/2000/svg";
const OUTLINE = `stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`;
const NOTE_FREQUENCIES = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  F5: 698.46,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77
};
const MUSIC_SECTIONS = [
  [
    { note: "E5", bass: "C3", harmony: "G4", length: 0.62, accent: true },
    { rest: true, length: 0.2 },
    { note: "G5", length: 0.34 },
    { note: "E5", length: 0.38 },
    { rest: true, length: 0.3 },
    { note: "A5", bass: "A3", harmony: "C5", length: 0.58, accent: true },
    { note: "G5", length: 0.34 },
    { note: "E5", length: 0.42 },
    { rest: true, length: 0.36 }
  ],
  [
    { note: "C5", bass: "F3", harmony: "A4", length: 0.6, accent: true },
    { rest: true, length: 0.2 },
    { note: "E5", length: 0.34 },
    { note: "G5", length: 0.38 },
    { rest: true, length: 0.28 },
    { note: "A5", bass: "C3", harmony: "E5", length: 0.56, accent: true },
    { note: "G5", length: 0.32 },
    { note: "E5", length: 0.42 },
    { rest: true, length: 0.34 }
  ],
  [
    { note: "D5", bass: "G3", harmony: "B4", length: 0.58, accent: true },
    { rest: true, length: 0.18 },
    { note: "F5", length: 0.32 },
    { note: "E5", length: 0.4 },
    { rest: true, length: 0.28 },
    { note: "C5", bass: "A3", harmony: "E5", length: 0.62, accent: true },
    { note: "D5", length: 0.34 },
    { note: "C5", length: 0.44 },
    { rest: true, length: 0.38 }
  ]
];

const boardEl = document.getElementById("gameBoard");
const movesValueEl = document.getElementById("movesValue");
const timeValueEl = document.getElementById("timeValue");
const pairsValueEl = document.getElementById("pairsValue");
const bestValueEl = document.getElementById("bestValue");
const stageStatusEl = document.getElementById("stageStatus");
const restartButtonEl = document.getElementById("restartButton");
const musicButtonEl = document.getElementById("musicButton");
const overlayEl = document.getElementById("winOverlay");
const overlayRestartButtonEl = document.getElementById("overlayRestartButton");
const resultSummaryEl = document.getElementById("resultSummary");
const toastEl = document.getElementById("toast");

let deck = [];
let firstCard = null;
let secondCard = null;
let lockBoard = true;
let moves = 0;
let matches = 0;
let secondsElapsed = 0;
let timerId = null;
let previewTimerId = null;
let toastTimerId = null;
let gameStarted = false;
let audioContext = null;
let musicEnabled = true;
let musicLoopTimerId = null;
let audioMasterGain = null;
let audioCompressor = null;
let audioConvolver = null;
let musicSectionIndex = 0;

updateMusicButton();
renderBestScore(loadBestScore());

restartButtonEl.addEventListener("click", () => {
  ensureAudio();
  startGame();
});
overlayRestartButtonEl.addEventListener("click", () => {
  ensureAudio();
  hideOverlay();
  startGame();
});
if (musicButtonEl) {
  musicButtonEl.addEventListener("click", toggleMusic);
}

startGame();

function startGame() {
  clearTimeout(previewTimerId);
  clearTimeout(toastTimerId);
  stopTimer();

  deck = buildDeck();
  firstCard = null;
  secondCard = null;
  lockBoard = true;
  moves = 0;
  matches = 0;
  secondsElapsed = 0;
  gameStarted = false;

  hideOverlay();
  renderBoard();
  updateStats();
  stageStatusEl.textContent = "开局预览中";
  showToast("开局预览 2.4 秒，先记住它们的位置");

  deck.forEach((card) => {
    card.element.classList.add("is-revealed", "is-preview");
  });

  previewTimerId = window.setTimeout(() => {
    deck.forEach((card) => {
      card.element.classList.remove("is-revealed", "is-preview");
    });
    lockBoard = false;
    stageStatusEl.textContent = "开始配对";
    showToast("开始吧，找出 18 组相同卡牌");
  }, PREVIEW_MS);
}

function buildDeck() {
  return shuffle(
    THEMES.flatMap((theme) => [
      { uid: `${theme.id}-a`, theme, matched: false, element: null },
      { uid: `${theme.id}-b`, theme, matched: false, element: null }
    ])
  );
}

function renderBoard() {
  boardEl.replaceChildren();

  deck.forEach((card, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "memory-card";
    button.dataset.uid = card.uid;
    button.setAttribute("aria-label", `${card.theme.name} 卡牌`);
    button.style.setProperty("--card-delay", `${index * 24}ms`);
    button.style.setProperty("--accent-color", card.theme.accent);
    button.style.setProperty("--paper", card.theme.paper);
    button.innerHTML = buildCardMarkup(card.theme);
    button.addEventListener("click", () => handleCardClick(card));

    card.element = button;
    boardEl.appendChild(button);
  });
}

function handleCardClick(card) {
  if (lockBoard || card.matched || card === firstCard) {
    return;
  }

  if (!gameStarted) {
    gameStarted = true;
    startTimer();
    stageStatusEl.textContent = "配对进行中";
  }

  ensureAudio();
  revealCard(card);
  playFlipSound();

  if (!firstCard) {
    firstCard = card;
    return;
  }

  secondCard = card;
  moves += 1;
  updateStats();

  if (firstCard.theme.id === secondCard.theme.id) {
    markPairMatched();
    return;
  }

  lockBoard = true;
  firstCard.element.classList.add("is-mismatched");
  secondCard.element.classList.add("is-mismatched");
  playMismatchSound();

  window.setTimeout(() => {
    hideCard(firstCard);
    hideCard(secondCard);
    firstCard.element.classList.remove("is-mismatched");
    secondCard.element.classList.remove("is-mismatched");
    resetTurn();
  }, 900);
}

function markPairMatched() {
  firstCard.matched = true;
  secondCard.matched = true;
  firstCard.element.classList.add("is-matched");
  secondCard.element.classList.add("is-matched");
  playMatchSound();

  matches += 1;
  updateStats();
  resetTurn();

  if (matches === TOTAL_PAIRS) {
    finishGame();
  }
}

function revealCard(card) {
  triggerFlipAnimation(card);
  card.element.classList.add("is-revealed");
}

function hideCard(card) {
  triggerFlipAnimation(card);
  card.element.classList.remove("is-revealed");
}

function triggerFlipAnimation(card) {
  const { element } = card;
  if (!element) {
    return;
  }
  element.classList.remove("is-flipping");
  if (element.flipTimerId) {
    window.clearTimeout(element.flipTimerId);
  }
  // Force style recalc so repeated flips replay the same animation reliably.
  void element.offsetWidth;
  element.classList.add("is-flipping");
  element.flipTimerId = window.setTimeout(() => {
    element.classList.remove("is-flipping");
    element.flipTimerId = null;
  }, 260);
}

function resetTurn() {
  firstCard = null;
  secondCard = null;
  lockBoard = false;
}

function finishGame() {
  stopTimer();
  lockBoard = true;
  stageStatusEl.textContent = "本局完成";
  playWinSound();

  const current = { moves, time: secondsElapsed };
  const saved = saveBestScoreIfNeeded(current);
  renderBestScore(saved.best);

  const bestLine = saved.isRecord ? "刷新了你的最佳成绩。" : `最佳成绩是 ${formatBestScore(saved.best)}。`;
  resultSummaryEl.textContent = `你用了 ${formatTime(secondsElapsed)}，总共 ${moves} 步。${bestLine}`;
  overlayEl.classList.remove("hidden");
  overlayEl.setAttribute("aria-hidden", "false");
  showToast(saved.isRecord ? "新纪录诞生" : "全部配对完成");
}

function startTimer() {
  stopTimer();
  timerId = window.setInterval(() => {
    secondsElapsed += 1;
    updateStats();
  }, 1000);
}

function stopTimer() {
  if (timerId) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function updateStats() {
  movesValueEl.textContent = String(moves);
  timeValueEl.textContent = formatTime(secondsElapsed);
  pairsValueEl.textContent = `${matches} / ${TOTAL_PAIRS}`;
}

function hideOverlay() {
  overlayEl.classList.add("hidden");
  overlayEl.setAttribute("aria-hidden", "true");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");

  clearTimeout(toastTimerId);
  toastTimerId = window.setTimeout(() => {
    toastEl.classList.remove("show");
  }, 1800);
}

function shuffle(items) {
  const array = [...items];
  for (let index = array.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [array[index], array[randomIndex]] = [array[randomIndex], array[index]];
  }
  return array;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed.moves) && Number.isFinite(parsed.time)) {
      return parsed;
    }
  } catch (error) {
    console.warn("Unable to load best score:", error);
  }
  return null;
}

function saveBestScoreIfNeeded(current) {
  const existing = loadBestScore();
  const isRecord = !existing || isBetterScore(current, existing);
  const best = isRecord ? current : existing;

  if (isRecord) {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(current));
    } catch (error) {
      console.warn("Unable to save best score:", error);
    }
  }

  return { best, isRecord };
}

function isBetterScore(next, existing) {
  if (next.moves !== existing.moves) {
    return next.moves < existing.moves;
  }
  return next.time < existing.time;
}

function renderBestScore(score) {
  bestValueEl.textContent = score ? formatBestScore(score) : "等待挑战";
}

function formatBestScore(score) {
  return `${score.moves} 步 / ${formatTime(score.time)}`;
}

function updateMusicButton() {
  if (!musicButtonEl) {
    return;
  }
  musicButtonEl.textContent = musicEnabled ? "音乐：开" : "音乐：关";
  musicButtonEl.setAttribute("aria-pressed", musicEnabled ? "true" : "false");
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  updateMusicButton();

  if (!musicEnabled) {
    stopMusicLoop();
    if (audioContext && audioContext.state === "running") {
      audioContext.suspend().catch(() => {});
    }
    return;
  }

  ensureAudio();
}

function ensureAudio() {
  if (!musicEnabled) {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();
    setupAudioGraph();
  } else if (!audioMasterGain) {
    setupAudioGraph();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  startMusicLoop();
}

function setupAudioGraph() {
  if (!audioContext || audioMasterGain) {
    return;
  }

  audioMasterGain = audioContext.createGain();
  audioCompressor = audioContext.createDynamicsCompressor();
  audioConvolver = audioContext.createConvolver();

  audioMasterGain.gain.value = 0.64;
  audioConvolver.buffer = createImpulseResponse(audioContext, 1.35, 2.6);

  audioCompressor.threshold.value = -28;
  audioCompressor.knee.value = 18;
  audioCompressor.ratio.value = 2.2;
  audioCompressor.attack.value = 0.008;
  audioCompressor.release.value = 0.28;

  audioConvolver.connect(audioMasterGain);
  audioMasterGain.connect(audioCompressor);
  audioCompressor.connect(audioContext.destination);
}

function createImpulseResponse(context, duration, decay) {
  const length = Math.floor(context.sampleRate * duration);
  const impulse = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const channelData = impulse.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      const noise = Math.random() * 2 - 1;
      const envelope = Math.pow(1 - index / length, decay);
      channelData[index] = noise * envelope * 0.08;
    }
  }

  return impulse;
}

function startMusicLoop() {
  if (!audioContext || !musicEnabled || musicLoopTimerId) {
    return;
  }

  const scheduleCycle = () => {
    musicLoopTimerId = null;
    if (!audioContext || !musicEnabled) {
      return;
    }

    const section = getNextMusicSection();
    const totalLength = section.reduce((sum, step) => sum + step.length, 0);
    let cursor = audioContext.currentTime + 0.06;
    section.forEach((step) => {
      if (!step.rest) {
        scheduleMusicStep(step, cursor);
      }
      cursor += step.length;
    });

    musicLoopTimerId = window.setTimeout(scheduleCycle, Math.max(900, (totalLength + 0.45) * 1000));
  };

  scheduleCycle();
}

function stopMusicLoop() {
  if (musicLoopTimerId) {
    window.clearTimeout(musicLoopTimerId);
    musicLoopTimerId = null;
  }
}

function getNextMusicSection() {
  const previous = musicSectionIndex;
  if (MUSIC_SECTIONS.length <= 1) {
    return MUSIC_SECTIONS[0];
  }
  let next = previous;
  while (next === previous) {
    next = Math.floor(Math.random() * MUSIC_SECTIONS.length);
  }
  musicSectionIndex = next;
  return MUSIC_SECTIONS[next];
}

function scheduleMusicStep(step, cursor) {
  playPianoNote(NOTE_FREQUENCIES[step.note], cursor, step.length * 0.82, {
    accent: step.accent,
    volume: step.accent ? 0.0092 : 0.0078,
    cutoff: step.accent ? 1460 : 1320,
    reverb: 0.14
  });

  if (step.bass) {
    playWarmBass(NOTE_FREQUENCIES[step.bass], cursor, step.length * 0.95, {
      volume: 0.0046,
      cutoff: 660,
      reverb: 0.08
    });
  }

  if (step.harmony) {
    playPianoNote(NOTE_FREQUENCIES[step.harmony], cursor + 0.08, step.length * 0.5, {
      volume: 0.0036,
      cutoff: 1120,
      reverb: 0.18
    });
  }

  if (step.accent) {
    playNoiseBurst(cursor + 0.012, 0.035, {
      volume: 0.0018,
      centerFrequency: 1700,
      q: 1.2,
      reverb: 0.02
    });
  }
}

function playPianoNote(frequency, startTime, duration, options = {}) {
  const {
    volume = 0.008,
    cutoff = 1400,
    reverb = 0.14,
    accent = false
  } = options;

  const mainVolume = accent ? volume * 1.08 : volume;

  playTone(frequency, startTime, duration, {
    type: "sine",
    secondaryType: "sine",
    secondaryRatio: 2,
    secondaryVolume: mainVolume * 0.18,
    volume: mainVolume,
    attack: 0.01,
    release: 0.34,
    cutoff,
    reverb
  });

  playTone(frequency * 2, startTime + 0.008, duration * 0.42, {
    type: "sine",
    volume: mainVolume * 0.16,
    attack: 0.004,
    release: 0.18,
    cutoff: cutoff + 420,
    reverb: reverb * 0.62
  });

  playNoiseBurst(startTime, 0.018, {
    volume: mainVolume * 0.18,
    centerFrequency: 2200,
    q: 0.9,
    reverb: reverb * 0.18
  });
}

function playWarmBass(frequency, startTime, duration, options = {}) {
  const {
    volume = 0.006,
    cutoff = 720,
    reverb = 0.08
  } = options;

  playTone(frequency, startTime, duration, {
    type: "sine",
    secondaryType: "sine",
    secondaryRatio: 1,
    secondaryVolume: volume * 0.12,
    volume,
    attack: 0.02,
    release: 0.3,
    cutoff,
    reverb
  });
}

function playNoiseBurst(startTime, duration, options = {}) {
  if (!audioContext || !musicEnabled) {
    return;
  }

  const {
    volume = 0.002,
    centerFrequency = 1800,
    q = 1,
    reverb = 0.04
  } = options;

  if (!audioMasterGain) {
    setupAudioGraph();
  }

  const frameCount = Math.max(1, Math.floor(audioContext.sampleRate * duration));
  const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    const envelope = Math.pow(1 - index / frameCount, 2.2);
    data[index] = (Math.random() * 2 - 1) * envelope;
  }

  const source = audioContext.createBufferSource();
  const filterNode = audioContext.createBiquadFilter();
  const gainNode = audioContext.createGain();
  const wetSend = audioContext.createGain();

  source.buffer = buffer;
  filterNode.type = "bandpass";
  filterNode.frequency.setValueAtTime(centerFrequency, startTime);
  filterNode.Q.setValueAtTime(q, startTime);

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.003);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.03);

  source.connect(filterNode);
  filterNode.connect(gainNode);
  gainNode.connect(audioMasterGain);

  if (audioConvolver) {
    wetSend.gain.value = reverb;
    gainNode.connect(wetSend);
    wetSend.connect(audioConvolver);
  }

  source.start(startTime);
  source.stop(startTime + duration + 0.04);
}

function playTone(frequency, startTime, duration, options = {}) {
  if (!audioContext || !musicEnabled) {
    return;
  }

  const {
    type = "sine",
    volume = 0.05,
    attack = 0.012,
    release = 0.08,
    detune = 0,
    sweepTo = null,
    cutoff = 2200,
    reverb = 0.1,
    secondaryType = null,
    secondaryRatio = 1,
    secondaryVolume = 0,
    secondaryDetune = 0
  } = options;

  if (!audioMasterGain) {
    setupAudioGraph();
  }

  const oscillator = audioContext.createOscillator();
  const filterNode = audioContext.createBiquadFilter();
  const gainNode = audioContext.createGain();
  const wetSend = audioContext.createGain();
  let secondaryGain = null;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.detune.setValueAtTime(detune, startTime);
  if (sweepTo) {
    oscillator.frequency.exponentialRampToValueAtTime(sweepTo, startTime + duration);
  }

  let secondaryOscillator = null;
  if (secondaryType) {
    secondaryOscillator = audioContext.createOscillator();
    secondaryGain = audioContext.createGain();
    secondaryOscillator.type = secondaryType;
    secondaryOscillator.frequency.setValueAtTime(frequency * secondaryRatio, startTime);
    secondaryOscillator.detune.setValueAtTime(secondaryDetune, startTime);
    secondaryGain.gain.value = secondaryVolume;
    secondaryOscillator.connect(secondaryGain);
    secondaryGain.connect(filterNode);
  }

  filterNode.type = "lowpass";
  filterNode.frequency.setValueAtTime(cutoff, startTime);
  filterNode.Q.setValueAtTime(0.0001, startTime);

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + release);

  oscillator.connect(filterNode);
  filterNode.connect(gainNode);
  gainNode.connect(audioMasterGain);
  if (audioConvolver) {
    wetSend.gain.value = reverb;
    gainNode.connect(wetSend);
    wetSend.connect(audioConvolver);
  }

  oscillator.start(startTime);
  if (secondaryOscillator) {
    secondaryOscillator.start(startTime);
    secondaryOscillator.stop(startTime + duration + release + 0.02);
  }
  oscillator.stop(startTime + duration + release + 0.02);
}

function playFlipSound() {
  if (!audioContext || !musicEnabled) {
    return;
  }
  const start = audioContext.currentTime + 0.01;
  playNoiseBurst(start, 0.022, {
    volume: 0.003,
    centerFrequency: 1450,
    q: 1.4,
    reverb: 0.01
  });
  playPianoNote(NOTE_FREQUENCIES.E4, start, 0.08, {
    volume: 0.0038,
    cutoff: 1120,
    reverb: 0.03
  });
}

function playMatchSound() {
  if (!audioContext || !musicEnabled) {
    return;
  }
  const start = audioContext.currentTime + 0.02;
  playPianoNote(NOTE_FREQUENCIES.C4, start, 0.12, { volume: 0.0045, cutoff: 1200, reverb: 0.04 });
  playPianoNote(NOTE_FREQUENCIES.E4, start + 0.1, 0.12, { volume: 0.0041, cutoff: 1240, reverb: 0.05 });
  playPianoNote(NOTE_FREQUENCIES.G4, start + 0.2, 0.16, { volume: 0.0039, cutoff: 1280, reverb: 0.06 });
}

function playMismatchSound() {
  if (!audioContext || !musicEnabled) {
    return;
  }
  const start = audioContext.currentTime + 0.01;
  playNoiseBurst(start, 0.02, {
    volume: 0.0026,
    centerFrequency: 980,
    q: 1.1,
    reverb: 0.01
  });
  playPianoNote(NOTE_FREQUENCIES.E4, start, 0.08, { volume: 0.0032, cutoff: 960, reverb: 0.02 });
  playPianoNote(NOTE_FREQUENCIES.D4, start + 0.1, 0.12, { volume: 0.0028, cutoff: 900, reverb: 0.02 });
}

function playWinSound() {
  if (!audioContext || !musicEnabled) {
    return;
  }
  const start = audioContext.currentTime + 0.03;
  const notes = ["C4", "E4", "G4", "A4", "C5", "G4"];
  notes.forEach((note, index) => {
    playPianoNote(NOTE_FREQUENCIES[note], start + index * 0.12, 0.16, {
      volume: 0.0042,
      cutoff: 1280,
      reverb: 0.08,
      accent: index === 0 || index === 4
    });
  });
}

function buildCardMarkup(theme) {
  return `
    <span class="card-motion">
      <span class="card-clip">
        <span class="card-shell">
          <span class="card-face card-back" aria-hidden="true">
            <span class="card-stack">
              <span class="stack-card stack-rear"></span>
              <span class="stack-card stack-front">
                <span class="stack-mark">✦</span>
                <span class="stack-figure">${buildDeckStamp()}</span>
                <span class="stack-stripes" aria-hidden="true">
                  <span></span>
                  <span></span>
                </span>
              </span>
            </span>
          </span>
          <span class="card-face card-front" aria-hidden="true">
            <span class="card-paper">
              <span class="accent-tab"></span>
              <span class="card-art">${buildArt(theme.id)}</span>
              <span class="card-lines" aria-hidden="true">
                <span></span>
                <span></span>
              </span>
              <span class="card-name">${theme.name}</span>
            </span>
          </span>
        </span>
      </span>
    </span>
  `;
}

function buildDeckStamp() {
  return svg(`
    <path d="M82 48 C56 48 42 66 45 90 C48 114 64 126 82 126 C100 126 116 114 119 90 C122 66 108 48 82 48 Z" fill="#ff6b83" ${OUTLINE}/>
    <path d="M64 47 C72 31 91 31 100 47" fill="#57ba6f" ${OUTLINE}/>
    <ellipse cx="70" cy="82" rx="3.5" ry="2.2" fill="#ffe89d" />
    <ellipse cx="83" cy="72" rx="3.5" ry="2.2" fill="#ffe89d" />
    <ellipse cx="95" cy="86" rx="3.5" ry="2.2" fill="#ffe89d" />
    <path d="M48 108 C58 80 106 80 116 108" fill="#ffb756" ${OUTLINE}/>
    <path d="M44 108 C55 123 109 123 120 108" fill="#5cc36a" ${OUTLINE}/>
  `);
}

function buildArt(id) {
  const art = {
    strawberry: () => svg(`
      <path d="M80 48 C54 48 40 67 43 92 C46 118 62 130 80 130 C98 130 114 118 117 92 C120 67 106 48 80 48 Z" fill="#ff6b83" ${OUTLINE}/>
      <path d="M62 47 C70 29 92 29 100 47" fill="#57ba6f" ${OUTLINE}/>
      <path d="M80 46 L80 28" fill="none" ${OUTLINE}/>
      <ellipse cx="64" cy="78" rx="3.2" ry="2.2" fill="#ffe8a1" />
      <ellipse cx="79" cy="70" rx="3.2" ry="2.2" fill="#ffe8a1" />
      <ellipse cx="95" cy="80" rx="3.2" ry="2.2" fill="#ffe8a1" />
      <ellipse cx="70" cy="95" rx="3.2" ry="2.2" fill="#ffe8a1" />
      <ellipse cx="88" cy="98" rx="3.2" ry="2.2" fill="#ffe8a1" />
    `),
    watermelon: () => svg(`
      <path d="M44 102 C52 72 108 72 116 102 L44 102 Z" fill="#ff6b83" ${OUTLINE}/>
      <path d="M38 102 C48 118 112 118 122 102" fill="#57ba6f" ${OUTLINE}/>
      <path d="M48 109 C58 121 102 121 112 109" fill="#ffe9a5" ${OUTLINE}/>
      <ellipse cx="64" cy="89" rx="3" ry="5" fill="#1f1b1a" />
      <ellipse cx="80" cy="84" rx="3" ry="5" fill="#1f1b1a" />
      <ellipse cx="96" cy="89" rx="3" ry="5" fill="#1f1b1a" />
    `),
    apple: () => svg(`
      <path d="M80 52 C58 48 42 64 42 89 C42 114 58 132 80 132 C102 132 118 114 118 89 C118 64 102 48 80 52 Z" fill="#ff7058" ${OUTLINE}/>
      <path d="M80 50 C74 66 74 110 80 126" fill="none" ${OUTLINE}/>
      <path d="M82 48 C84 30 98 24 110 30" fill="#67c16d" ${OUTLINE}/>
      <path d="M78 48 C72 32 60 28 50 34" fill="#7acd7a" ${OUTLINE}/>
    `),
    pear: () => svg(`
      <path d="M86 42 C94 55 94 66 88 76 C104 82 112 95 112 112 C112 126 98 138 80 138 C62 138 48 126 48 112 C48 95 56 82 72 76 C66 66 66 55 74 42 Z" fill="#bddf5a" ${OUTLINE}/>
      <path d="M80 41 L86 26" fill="none" ${OUTLINE}/>
      <path d="M88 29 C100 24 111 29 116 38" fill="#68bf68" ${OUTLINE}/>
    `),
    peach: () => svg(`
      <path d="M80 52 C60 48 44 64 44 91 C44 116 60 132 80 132 C100 132 116 116 116 91 C116 64 100 48 80 52 Z" fill="#ffad7a" ${OUTLINE}/>
      <path d="M80 54 C70 74 70 108 80 126" fill="none" ${OUTLINE}/>
      <path d="M78 50 C82 31 95 25 108 31" fill="#69c26a" ${OUTLINE}/>
      <ellipse cx="62" cy="92" rx="8" ry="16" fill="#ffbe95" opacity="0.65" />
      <ellipse cx="98" cy="92" rx="8" ry="16" fill="#ffbe95" opacity="0.65" />
    `),
    lemon: () => svg(`
      <path d="M50 84 C60 52 100 52 110 84 C100 116 60 116 50 84 Z" fill="#ffd34f" ${OUTLINE}/>
      <path d="M58 84 C66 62 94 62 102 84 C94 106 66 106 58 84 Z" fill="#ffe48b" ${OUTLINE}/>
      <path d="M80 47 C84 33 95 26 108 29" fill="#68be69" ${OUTLINE}/>
    `),
    orange: () => svg(`
      <circle cx="80" cy="86" r="36" fill="#ffab44" ${OUTLINE}/>
      <circle cx="80" cy="86" r="24" fill="#ffd27c" ${OUTLINE}/>
      <path d="M80 50 L80 122" fill="none" ${OUTLINE}/>
      <path d="M44 86 L116 86" fill="none" ${OUTLINE}/>
      <path d="M56 62 L104 110" fill="none" ${OUTLINE}/>
      <path d="M56 110 L104 62" fill="none" ${OUTLINE}/>
      <path d="M80 49 C84 33 96 27 108 31" fill="#6bc26b" ${OUTLINE}/>
    `),
    kiwi: () => svg(`
      <circle cx="80" cy="86" r="36" fill="#7fcf66" ${OUTLINE}/>
      <circle cx="80" cy="86" r="22" fill="#f8ffe8" ${OUTLINE}/>
      <circle cx="80" cy="86" r="7" fill="#1f1b1a" />
      <ellipse cx="80" cy="60" rx="2.6" ry="5" fill="#1f1b1a" />
      <ellipse cx="97" cy="68" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(45 97 68)" />
      <ellipse cx="106" cy="86" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(90 106 86)" />
      <ellipse cx="97" cy="104" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(135 97 104)" />
      <ellipse cx="80" cy="112" rx="2.6" ry="5" fill="#1f1b1a" />
      <ellipse cx="63" cy="104" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(45 63 104)" />
      <ellipse cx="54" cy="86" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(90 54 86)" />
      <ellipse cx="63" cy="68" rx="2.6" ry="5" fill="#1f1b1a" transform="rotate(135 63 68)" />
    `),
    blueberry: () => svg(`
      <circle cx="64" cy="92" r="24" fill="#6a82ff" ${OUTLINE}/>
      <circle cx="96" cy="88" r="22" fill="#5f74f0" ${OUTLINE}/>
      <path d="M56 67 L64 56 L72 67" fill="#9db0ff" ${OUTLINE}/>
      <path d="M88 63 L96 52 L104 63" fill="#93a9ff" ${OUTLINE}/>
      <circle cx="64" cy="92" r="6" fill="#93a9ff" />
      <circle cx="96" cy="88" r="6" fill="#8da3ff" />
    `),
    grape: () => svg(`
      <circle cx="80" cy="60" r="14" fill="#a277f2" ${OUTLINE}/>
      <circle cx="64" cy="80" r="14" fill="#9b71eb" ${OUTLINE}/>
      <circle cx="96" cy="80" r="14" fill="#9467e2" ${OUTLINE}/>
      <circle cx="80" cy="100" r="14" fill="#8d61db" ${OUTLINE}/>
      <circle cx="64" cy="120" r="14" fill="#865ad3" ${OUTLINE}/>
      <circle cx="96" cy="120" r="14" fill="#8054cc" ${OUTLINE}/>
      <path d="M80 46 C84 34 94 29 106 33" fill="#68bf68" ${OUTLINE}/>
      <path d="M80 44 L78 32" fill="none" ${OUTLINE}/>
    `),
    cherry: () => svg(`
      <path d="M72 52 C72 40 82 30 96 32" fill="none" ${OUTLINE}/>
      <path d="M88 54 C88 42 78 32 64 34" fill="none" ${OUTLINE}/>
      <circle cx="62" cy="98" r="22" fill="#ff5a5a" ${OUTLINE}/>
      <circle cx="98" cy="98" r="22" fill="#ff4f52" ${OUTLINE}/>
      <path d="M62 76 C62 60 70 50 82 44" fill="none" ${OUTLINE}/>
      <path d="M98 76 C98 60 90 50 78 44" fill="none" ${OUTLINE}/>
      <path d="M78 44 C84 30 98 26 110 30" fill="#69c26b" ${OUTLINE}/>
    `),
    pineapple: () => svg(`
      <path d="M80 44 L70 28" fill="none" ${OUTLINE}/>
      <path d="M80 44 L90 28" fill="none" ${OUTLINE}/>
      <path d="M80 44 L58 36" fill="none" ${OUTLINE}/>
      <path d="M80 44 L102 36" fill="none" ${OUTLINE}/>
      <path d="M80 52 C60 52 48 70 50 92 C52 118 64 134 80 134 C96 134 108 118 110 92 C112 70 100 52 80 52 Z" fill="#ffca42" ${OUTLINE}/>
      <path d="M64 66 L96 118" fill="none" ${OUTLINE}/>
      <path d="M96 66 L64 118" fill="none" ${OUTLINE}/>
      <path d="M52 88 L108 88" fill="none" ${OUTLINE}/>
      <path d="M58 72 L102 72" fill="none" ${OUTLINE}/>
      <path d="M58 104 L102 104" fill="none" ${OUTLINE}/>
    `),
    cat: () => svg(`
      <path d="M52 68 L64 42 L78 62" fill="#f2a35e" ${OUTLINE}/>
      <path d="M108 68 L96 42 L82 62" fill="#f2a35e" ${OUTLINE}/>
      <circle cx="80" cy="90" r="34" fill="#f7c087" ${OUTLINE}/>
      <circle cx="67" cy="86" r="4" fill="#1f1b1a" />
      <circle cx="93" cy="86" r="4" fill="#1f1b1a" />
      <path d="M74 100 C78 106 82 106 86 100" fill="#ffb6bf" ${OUTLINE}/>
      <path d="M54 96 L32 92" fill="none" ${OUTLINE}/>
      <path d="M54 104 L30 104" fill="none" ${OUTLINE}/>
      <path d="M106 96 L128 92" fill="none" ${OUTLINE}/>
      <path d="M106 104 L130 104" fill="none" ${OUTLINE}/>
    `),
    rabbit: () => svg(`
      <path d="M64 58 C56 34 60 18 72 18 C84 18 84 38 82 58" fill="#f4bfd1" ${OUTLINE}/>
      <path d="M96 58 C88 34 92 18 104 18 C116 18 116 38 114 58" fill="#f4bfd1" ${OUTLINE}/>
      <path d="M72 26 C72 40 74 48 78 58" fill="none" ${OUTLINE}/>
      <path d="M104 26 C104 40 102 48 98 58" fill="none" ${OUTLINE}/>
      <circle cx="80" cy="92" r="34" fill="#fff5fb" ${OUTLINE}/>
      <circle cx="67" cy="88" r="4" fill="#1f1b1a" />
      <circle cx="93" cy="88" r="4" fill="#1f1b1a" />
      <path d="M80 92 L80 104" fill="none" ${OUTLINE}/>
      <path d="M72 104 C76 110 84 110 88 104" fill="#ffb9c8" ${OUTLINE}/>
    `),
    bear: () => svg(`
      <circle cx="54" cy="62" r="16" fill="#c89a63" ${OUTLINE}/>
      <circle cx="106" cy="62" r="16" fill="#c89a63" ${OUTLINE}/>
      <circle cx="80" cy="92" r="36" fill="#d8aa71" ${OUTLINE}/>
      <circle cx="80" cy="102" r="16" fill="#f7e1c2" ${OUTLINE}/>
      <circle cx="68" cy="88" r="4" fill="#1f1b1a" />
      <circle cx="92" cy="88" r="4" fill="#1f1b1a" />
      <path d="M74 98 C78 102 82 102 86 98" fill="#1f1b1a" ${OUTLINE}/>
    `),
    fox: () => svg(`
      <path d="M48 62 L64 34 L78 58" fill="#ff9e61" ${OUTLINE}/>
      <path d="M112 62 L96 34 L82 58" fill="#ff9e61" ${OUTLINE}/>
      <path d="M80 50 C56 50 42 70 44 92 C46 118 62 132 80 132 C98 132 114 118 116 92 C118 70 104 50 80 50 Z" fill="#ff8a4f" ${OUTLINE}/>
      <path d="M56 106 C62 90 98 90 104 106 C98 120 62 120 56 106 Z" fill="#fff2e6" ${OUTLINE}/>
      <circle cx="68" cy="84" r="4" fill="#1f1b1a" />
      <circle cx="92" cy="84" r="4" fill="#1f1b1a" />
      <path d="M74 98 C78 102 82 102 86 98" fill="#1f1b1a" ${OUTLINE}/>
    `),
    chick: () => svg(`
      <circle cx="80" cy="90" r="38" fill="#ffd868" ${OUTLINE}/>
      <circle cx="66" cy="86" r="4" fill="#1f1b1a" />
      <circle cx="94" cy="86" r="4" fill="#1f1b1a" />
      <path d="M80 94 L92 100 L80 106 L68 100 Z" fill="#ff9e49" ${OUTLINE}/>
      <path d="M58 58 C62 42 74 34 88 34" fill="#ffd868" ${OUTLINE}/>
    `),
    frog: () => svg(`
      <circle cx="60" cy="58" r="16" fill="#6ecb7d" ${OUTLINE}/>
      <circle cx="100" cy="58" r="16" fill="#6ecb7d" ${OUTLINE}/>
      <circle cx="60" cy="58" r="6" fill="#fff" ${OUTLINE}/>
      <circle cx="100" cy="58" r="6" fill="#fff" ${OUTLINE}/>
      <circle cx="60" cy="58" r="2.5" fill="#1f1b1a" />
      <circle cx="100" cy="58" r="2.5" fill="#1f1b1a" />
      <path d="M44 74 C44 56 60 48 80 48 C100 48 116 56 116 74 C116 106 100 130 80 130 C60 130 44 106 44 74 Z" fill="#86dc8f" ${OUTLINE}/>
      <path d="M64 98 C72 106 88 106 96 98" fill="none" ${OUTLINE}/>
      <circle cx="66" cy="86" r="4" fill="#1f1b1a" />
      <circle cx="94" cy="86" r="4" fill="#1f1b1a" />
    `)
  };

  return art[id]();
}

function svg(content) {
  return `
    <svg viewBox="0 0 160 160" xmlns="${SVG_NS}" role="img" aria-hidden="true">
      ${content}
    </svg>
  `;
}
