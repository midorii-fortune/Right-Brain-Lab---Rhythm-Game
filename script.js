"use strict";

// ================================================================
// Right Brain Lab - Rhythm Game
// 食材と日替わりルールはこの上部設定を中心に管理します。
// 画像シートへ差し替える場合も、id と表示設定をここに追加してください。
// ================================================================

const FOOD_IMAGE_DIR = "assets/foods";
const GAME_SECONDS = 30;
const HIT_WINDOW = 82;
const DEFAULT_DAY = "day1";

const foods = [
  // src は添付シート画像から切り出した透過PNGです。
  { id: "shortcake", name: "ショートケーキ", kind: "cake", colors: ["red", "white"], src: `${FOOD_IMAGE_DIR}/shortcake.png` },
  { id: "cupcake", name: "カップケーキ", kind: "cake", colors: ["pink"], src: `${FOOD_IMAGE_DIR}/cupcake.png` },
  { id: "cookie", name: "クッキー", kind: "cake", colors: ["brown"], src: `${FOOD_IMAGE_DIR}/cookie.png` },
  { id: "apple", name: "りんご", kind: "fruit", colors: ["red"], src: `${FOOD_IMAGE_DIR}/apple.png` },
  { id: "strawberry", name: "いちご", kind: "fruit", colors: ["red"], src: `${FOOD_IMAGE_DIR}/strawberry.png` },
  { id: "cherry", name: "さくらんぼ", kind: "fruit", colors: ["red"], src: `${FOOD_IMAGE_DIR}/cherry.png` },
  { id: "banana", name: "バナナ", kind: "fruit", colors: ["yellow"], src: `${FOOD_IMAGE_DIR}/banana.png` },
  { id: "grape", name: "ぶどう", kind: "fruit", colors: ["purple"], src: `${FOOD_IMAGE_DIR}/grape.png` },
  { id: "peach", name: "桃", kind: "fruit", colors: ["pink"], src: `${FOOD_IMAGE_DIR}/peach.png` },
  { id: "watermelon", name: "スイカ", kind: "fruit", colors: ["red", "green"], src: `${FOOD_IMAGE_DIR}/watermelon.png` },
  { id: "tomato", name: "トマト", kind: "vegetable", colors: ["red"], src: `${FOOD_IMAGE_DIR}/tomato.png` },
  { id: "carrot", name: "にんじん", kind: "vegetable", colors: ["orange"], src: `${FOOD_IMAGE_DIR}/carrot.png` },
  { id: "broccoli", name: "ブロッコリー", kind: "vegetable", colors: ["green"], src: `${FOOD_IMAGE_DIR}/broccoli.png` },
  { id: "cabbage", name: "キャベツ", kind: "vegetable", colors: ["green"], src: `${FOOD_IMAGE_DIR}/cabbage.png` },
  { id: "corn", name: "とうもろこし", kind: "vegetable", colors: ["yellow"], src: `${FOOD_IMAGE_DIR}/corn.png` },
  { id: "bread", name: "食パン", kind: "bread", colors: ["white", "brown"], src: `${FOOD_IMAGE_DIR}/bread.png` },
];

const dayRules = {
  day1: {
    title: "ケーキを探せ",
    intro: "30秒でケーキが6個流れます。",
    instruction: "ケーキの仲間が中央の線に近づいたらクリックしましょう。その他は見送ります。",
    targetLabel: "ケーキ予定",
    targetCount: 6,
    isCorrect(food) {
      return food.kind === "cake";
    },
  },
  day2: {
    title: "果物を探せ",
    intro: "果物だけをクリック。",
    instruction: "果物だけをクリックしましょう。野菜やお菓子はそのまま流します。",
    targetLabel: "果物予定",
    targetCount: 9,
    isCorrect(food) {
      return food.kind === "fruit";
    },
  },
  day3: {
    title: "ケーキを探せ",
    intro: "今日は逆ルールです。ケーキ以外をクリックすると成功です。",
    preStartTitle: "今日は逆ルールです",
    instruction: "表示は「ケーキを探せ」ですが、ケーキ以外をクリックしましょう。",
    targetLabel: "成功予定",
    targetCount: 10,
    isCorrect(food) {
      return food.kind !== "cake";
    },
  },
  day4: {
    title: "赤い食べ物のみ",
    intro: "赤い食べ物だけをクリック。",
    instruction: "赤い食べ物だけをクリックしましょう。緑や黄色の食べ物は見送ります。",
    targetLabel: "赤色予定",
    targetCount: 8,
    isCorrect(food) {
      return food.colors.includes("red");
    },
  },
  day5: {
    title: "記憶ルール",
    intro: "最初に出る順番を覚えて、その順番どおりにクリック。",
    instruction: "覚えた順番どおりに食材をクリックしましょう。違う順番は失敗です。",
    targetLabel: "順番予定",
    targetCount: 6,
    memorySequence: ["apple", "banana", "watermelon"],
    isCorrect(food, state) {
      return food.id === state.memorySequence[state.memoryIndex];
    },
  },
};

const state = {
  activeDay: "day1",
  running: false,
  score: 0,
  correct: 0,
  timeLeft: GAME_SECONDS,
  targetTotal: 0,
  spawnQueue: [],
  items: [],
  lastSpawn: 0,
  spawnEvery: 1500,
  speed: 92,
  timerId: null,
  loopId: null,
  audioContext: null,
  memorySequence: dayRules.day5.memorySequence,
  memoryIndex: 0,
};

const lane = document.querySelector("#lane");
const scoreValue = document.querySelector("#scoreValue");
const correctValue = document.querySelector("#correctValue");
const targetLabel = document.querySelector("#targetLabel");
const targetValue = document.querySelector("#targetValue");
const timeValue = document.querySelector("#timeValue");
const instructionText = document.querySelector("#instructionText");
const ruleBadge = document.querySelector("#ruleBadge");
const messageText = document.querySelector("#messageText");
const startButton = document.querySelector("#startButton");
const dayButtons = document.querySelectorAll(".day-button");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlayTitle");
const overlayBody = document.querySelector("#overlayBody");
const overlayStartButton = document.querySelector("#overlayStartButton");

setupDayButtons();
selectDay(getInitialDay());

startButton.addEventListener("click", startGame);
overlayStartButton.addEventListener("click", startGame);

// 表示確認用です。通常の公開URLでは使われず、?demo=1 の時だけ自動開始します。
if (new URLSearchParams(window.location.search).get("demo") === "1") {
  window.setTimeout(startGame, 350);
}

function setupDayButtons() {
  dayButtons.forEach((button) => {
    button.addEventListener("click", () => selectDay(button.dataset.day));
  });
}

function selectDay(dayKey) {
  if (state.running) return;

  state.activeDay = dayRules[dayKey] ? dayKey : DEFAULT_DAY;
  const rule = dayRules[state.activeDay];

  dayButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.day === dayKey);
  });

  ruleBadge.textContent = rule.title;
  instructionText.textContent = rule.instruction;
  targetLabel.textContent = rule.targetLabel;
  targetValue.textContent = `${rule.targetCount}個`;
  messageText.textContent = "準備ができたらスタートしてください。";
  overlayTitle.textContent = rule.preStartTitle || `Day${dayKey.slice(3)} ${rule.title}`;
  overlayBody.textContent = rule.intro;
  overlayStartButton.hidden = false;
  overlayStartButton.textContent = "このルールでスタート";
  overlay.classList.add("visible");
}

async function startGame() {
  if (state.running) return;

  resetGame();
  overlayStartButton.hidden = true;
  startButton.disabled = true;
  dayButtons.forEach((button) => (button.disabled = true));

  if (state.activeDay === "day5") {
    await showMemorySequence();
  } else if (state.activeDay === "day3") {
    await showOverlay("今日は逆ルールです", "ケーキ以外をクリックすると成功です。", 1800);
  }

  overlay.classList.remove("visible");
  state.running = true;
  state.lastSpawn = performance.now() - state.spawnEvery;
  messageText.textContent = "中央の線をよく見てクリックしましょう。";

  state.timerId = window.setInterval(tickTimer, 1000);
  state.loopId = window.setInterval(() => updateGame(performance.now()), 1000 / 60);
}

function resetGame() {
  state.score = 0;
  state.correct = 0;
  state.timeLeft = GAME_SECONDS;
  state.spawnQueue = buildSpawnQueue();
  state.targetTotal = dayRules[state.activeDay].targetCount;
  state.items.forEach((item) => item.el.remove());
  state.items = [];
  state.memoryIndex = 0;
  updateHud();
}

async function showMemorySequence() {
  const names = state.memorySequence.map((id) => findFood(id).name);
  for (let index = 0; index < state.memorySequence.length; index += 1) {
    await showOverlay(`${index + 1}. ${names[index]}`, "この順番を覚えましょう", 3000);
  }
  await showOverlay("スタート", names.join(" → "), 1100);
}

function showOverlay(title, body, duration) {
  overlayTitle.textContent = title;
  overlayBody.textContent = body;
  overlayStartButton.hidden = true;
  overlay.classList.add("visible");
  return new Promise((resolve) => {
    window.setTimeout(resolve, duration);
  });
}

function tickTimer() {
  state.timeLeft -= 1;
  updateHud();
  if (state.timeLeft <= 0) endGame();
}

function updateGame(now) {
  if (!state.running) return;

  if (now - state.lastSpawn >= state.spawnEvery) {
    spawnFood();
    state.lastSpawn = now;
  }

  const laneWidth = lane.clientWidth;
  const removeAt = -120;

  state.items = state.items.filter((item) => {
    if (item.locked) return true;

    item.x -= (state.speed * (now - item.previousTime)) / 1000;
    item.previousTime = now;
    item.el.style.setProperty("--x", `${item.x}px`);
    item.el.style.transform = `translate3d(${item.x}px, -50%, 0)`;

    if (item.x < removeAt - laneWidth) {
      item.el.remove();
      return false;
    }
    return true;
  });

}

function spawnFood() {
  const food = chooseFoodForCurrentRule();
  const button = document.createElement("button");
  const laneHeight = lane.clientHeight;
  const verticalBands = [0.32, 0.5, 0.68];
  const y = verticalBands[Math.floor(Math.random() * verticalBands.length)] * laneHeight;

  button.type = "button";
  button.className = "food-item";
  button.setAttribute("aria-label", food.name);
  button.style.top = `${y}px`;
  button.innerHTML = `<img class="food-art" src="${food.src}" alt="">`;

  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    food,
    el: button,
    x: lane.clientWidth + 80,
    previousTime: performance.now(),
    locked: false,
  };

  button.addEventListener("click", () => judgeItem(item));
  lane.appendChild(button);
  state.items.push(item);
}

function chooseFoodForCurrentRule() {
  return state.spawnQueue.shift() || foods[Math.floor(Math.random() * foods.length)];
}

function judgeItem(item) {
  if (!state.running || item.locked) return;

  const laneRect = lane.getBoundingClientRect();
  const itemRect = item.el.getBoundingClientRect();
  const judgeX = laneRect.left + laneRect.width / 2;
  const itemCenterX = itemRect.left + itemRect.width / 2;
  const closeEnough = Math.abs(itemCenterX - judgeX) <= HIT_WINDOW;

  if (!closeEnough) {
    registerMiss(item, "線の近くでクリックしましょう。");
    return;
  }

  const rule = dayRules[state.activeDay];
  if (rule.isCorrect(item.food, state)) {
    registerHit(item);
  } else {
    registerMiss(item, "今のルールでは見送る食材です。");
  }
}

function registerHit(item) {
  item.locked = true;
  state.score += 100;
  state.correct += 1;
  messageText.textContent = `正解！ ${item.food.name}`;
  playTone("good");
  item.el.classList.add("hit", "sparkle");

  if (state.activeDay === "day5") {
    state.memoryIndex = (state.memoryIndex + 1) % state.memorySequence.length;
  }

  updateHud();
  window.setTimeout(() => {
    item.el.remove();
    state.items = state.items.filter((activeItem) => activeItem.id !== item.id);
  }, 540);
}

function registerMiss(item, message) {
  messageText.textContent = message;
  playTone("bad");
  item.el.classList.remove("miss");
  void item.el.offsetWidth;
  item.el.classList.add("miss");
}

function endGame() {
  state.running = false;
  window.clearInterval(state.timerId);
  window.clearInterval(state.loopId);
  startButton.disabled = false;
  dayButtons.forEach((button) => (button.disabled = false));
  messageText.textContent = "おしまい。今日の実験結果を見てみましょう。";
  overlayTitle.textContent = "実験終了";
  overlayBody.textContent = `スコア ${state.score} / 正解 ${state.correct}`;
  overlayStartButton.hidden = false;
  overlayStartButton.textContent = "もう一度あそぶ";
  overlay.classList.add("visible");
}

function updateHud() {
  scoreValue.textContent = state.score;
  correctValue.textContent = state.correct;
  targetValue.textContent = `${dayRules[state.activeDay].targetCount}個`;
  timeValue.textContent = `${Math.max(0, state.timeLeft)}秒`;
}

function findFood(id) {
  return foods.find((food) => food.id === id);
}

function getInitialDay() {
  const dayFromUrl = new URLSearchParams(window.location.search).get("day");
  return dayRules[dayFromUrl] ? dayFromUrl : DEFAULT_DAY;
}

function buildSpawnQueue() {
  const rule = dayRules[state.activeDay];
  const totalSpawns = Math.floor(((GAME_SECONDS * 1000) - 1) / state.spawnEvery) + 1;

  if (state.activeDay === "day5") {
    return buildMemoryQueue(totalSpawns, rule.targetCount);
  }

  const targetFoods = foods.filter((food) => rule.isCorrect(food, state));
  const otherFoods = foods.filter((food) => !rule.isCorrect(food, state));
  const targetCount = Math.min(rule.targetCount, totalSpawns);
  const otherCount = totalSpawns - targetCount;

  const queue = [
    ...pickFoods(targetFoods, targetCount),
    ...pickFoods(otherFoods.length ? otherFoods : foods, otherCount),
  ];

  return shuffle(queue);
}

function buildMemoryQueue(totalSpawns, targetCount) {
  const sequenceFoods = [];
  for (let index = 0; index < targetCount; index += 1) {
    sequenceFoods.push(findFood(state.memorySequence[index % state.memorySequence.length]));
  }

  const sequenceIds = new Set(state.memorySequence);
  const otherFoods = foods.filter((food) => !sequenceIds.has(food.id));
  const distractors = pickFoods(otherFoods, totalSpawns - targetCount);
  const queue = [];

  // 記憶ルールは順番が大事なので、覚える食材だけは順番を保って配置します。
  while (sequenceFoods.length || distractors.length) {
    if (distractors.length && Math.random() < 0.55) queue.push(distractors.pop());
    if (sequenceFoods.length) queue.push(sequenceFoods.shift());
    if (distractors.length && Math.random() < 0.4) queue.push(distractors.pop());
  }

  return queue.slice(0, totalSpawns);
}

function pickFoods(source, count) {
  const picked = [];
  for (let index = 0; index < count; index += 1) {
    picked.push(source[index % source.length]);
  }
  return shuffle(picked);
}

function shuffle(list) {
  const shuffled = [...list];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function playTone(type) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  if (!state.audioContext) state.audioContext = new AudioContext();
  const context = state.audioContext;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.connect(gain);
  gain.connect(context.destination);

  if (type === "good") {
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    oscillator.start(now);
    oscillator.stop(now + 0.24);
  } else {
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(170, now);
    oscillator.frequency.linearRampToValueAtTime(110, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    oscillator.start(now);
    oscillator.stop(now + 0.26);
  }
}
