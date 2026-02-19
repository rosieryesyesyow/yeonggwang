/* ===========================
   Neural Nexus - Game Logic
   =========================== */

// ===== GAME STATE =====
const gameState = {
  difficulty: "easy",
  level: 1,
  score: 0,
  bestScore: 0,
  combo: 0,
  sequence: [],
  playerSequence: [],
  gameActive: false,
  isPlayingSequence: false,
  timeLimit: 8000,
  baseSpeed: 600,
  currentPuzzle: null,
  playerName: "Anonymous",
  puzzlesSolved: 0,
  timerInterval: null,
  difficultySettings: {
    easy:   { sequenceStart: 3, speedMultiplier: 1,    timeMultiplier: 1   },
    normal: { sequenceStart: 3, speedMultiplier: 0.85, timeMultiplier: 0.8 },
    hard:   { sequenceStart: 4, speedMultiplier: 0.7,  timeMultiplier: 0.6 },
  },
};

// ===== CONSTANTS =====
const BOX_COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12"];
const COLOR_NAMES = ["Red", "Blue", "Green", "Yellow"];

// ===== LEADERBOARD =====
let leaderboard = [];

function initLeaderboard() {
  const stored = localStorage.getItem("neuralNexusLeaderboard");
  leaderboard = stored ? JSON.parse(stored) : [];
}

function saveLeaderboard() {
  localStorage.setItem("neuralNexusLeaderboard", JSON.stringify(leaderboard));
}

function loadLeaderboard() {
  const nameInput = document.getElementById("playerName").value.trim();
  if (!nameInput) {
    alert("Please enter your name first!");
    return;
  }
  gameState.playerName = nameInput;
  initLeaderboard();

  const section = document.getElementById("leaderboardSection");
  const list = document.getElementById("leaderboardList");
  list.innerHTML = "";

  const sorted = [...leaderboard].sort((a, b) => b.score - a.score).slice(0, 10);
  const medals = ["🥇", "🥈", "🥉"];

  sorted.forEach((entry, i) => {
    const medal = i < 3 ? medals[i] : "•";
    const li = document.createElement("li");
    li.className = "leaderboard-item";
    if (entry.name === gameState.playerName) li.classList.add("user-entry");

    li.innerHTML = `
      <span class="leaderboard-rank"><span class="medal">${medal}</span>${i + 1}</span>
      <span class="leaderboard-name">${entry.name}</span>
      <span class="leaderboard-score">${entry.score} pts</span>
    `;
    list.appendChild(li);
  });

  section.style.display = "block";
}

function addToLeaderboard(name, score) {
  initLeaderboard();
  leaderboard.push({ name, score });
  leaderboard.sort((a, b) => b.score - a.score);
  leaderboard = leaderboard.slice(0, 10);
  saveLeaderboard();
}

// ===== PUZZLE DATABASE =====
const puzzleDatabase = {
  math: [
    { q: "15 + 27 = ?", opts: [42, 40, 45, 38], ans: 42 },
    { q: "100 - 35 = ?", opts: [65, 70, 60, 75], ans: 65 },
    { q: "12 × 8 = ?", opts: [96, 98, 100, 92], ans: 96 },
    { q: "144 ÷ 12 = ?", opts: [12, 14, 10, 16], ans: 12 },
    { q: "25 + 25 + 25 = ?", opts: [75, 70, 80, 65], ans: 75 },
    { q: "200 - 87 = ?", opts: [113, 120, 110, 115], ans: 113 },
    { q: "7 × 9 = ?", opts: [63, 60, 65, 62], ans: 63 },
    { q: "50 ÷ 5 = ?", opts: [10, 12, 8, 15], ans: 10 },
    { q: "33 + 44 = ?", opts: [77, 75, 80, 72], ans: 77 },
    { q: "500 - 250 = ?", opts: [250, 260, 240, 270], ans: 250 },
    { q: "6 × 6 = ?", opts: [36, 38, 40, 34], ans: 36 },
    { q: "99 + 1 = ?", opts: [100, 98, 102, 101], ans: 100 },
    { q: "22 × 2 = ?", opts: [44, 42, 46, 40], ans: 44 },
    { q: "121 ÷ 11 = ?", opts: [11, 13, 9, 12], ans: 11 },
    { q: "55 + 55 = ?", opts: [110, 105, 115, 100], ans: 110 },
    { q: "88 - 22 = ?", opts: [66, 68, 70, 64], ans: 66 },
    { q: "8 × 7 = ?", opts: [56, 58, 60, 54], ans: 56 },
    { q: "180 ÷ 9 = ?", opts: [20, 18, 22, 25], ans: 20 },
    { q: "40 + 60 = ?", opts: [100, 98, 102, 95], ans: 100 },
    { q: "5 × 5 × 2 = ?", opts: [50, 52, 48, 55], ans: 50 },
  ],
  logic: [
    { q: "If all roses are flowers, and all flowers fade, then roses...", opts: ["fade", "bloom", "never die", "are not flowers"], ans: "fade" },
    { q: "What comes next? 2, 4, 8, 16, ?", opts: [32, 24, 20, 28], ans: 32 },
    { q: "If A > B and B > C, then A > C is...", opts: ["True", "False", "Unknown", "Sometimes"], ans: "True" },
    { q: "What comes next? 1, 1, 2, 3, 5, 8, ?", opts: [13, 11, 12, 15], ans: 13 },
    { q: "All cats have fur. Tom is a cat. Tom has...", opts: ["fur", "tail", "whiskers", "9 lives"], ans: "fur" },
    { q: "What's the missing number? 3, 6, 9, 12, ?", opts: [15, 14, 16, 13], ans: 15 },
    { q: "If A = 1 and B = 2, then A + B + C = 6. C = ?", opts: [3, 4, 2, 5], ans: 3 },
    { q: "What comes next? 5, 10, 9, 14, 13, ?", opts: [18, 16, 15, 19], ans: 18 },
    { q: "All dogs bark. Max barks. Max is...", opts: ["possibly a dog", "definitely a dog", "not a dog", "human"], ans: "possibly a dog" },
    { q: "What's the pattern? 1, 4, 9, 16, ?", opts: [25, 24, 20, 22], ans: 25 },
    { q: "If A < B and C < B, then A < C is...", opts: ["Unknown", "True", "False", "Always true"], ans: "Unknown" },
    { q: "What comes next? Z, Y, X, W, ?", opts: ["V", "U", "W", "X"], ans: "V" },
    { q: "2 + 2 = 5 is...", opts: ["False", "True", "Possible", "Unknown"], ans: "False" },
    { q: "What's next? 10, 20, 30, 40, ?", opts: [50, 45, 55, 60], ans: 50 },
    { q: "If X is odd and Y is even, X + Y is...", opts: ["odd", "even", "both", "unknown"], ans: "odd" },
    { q: "What comes next? A, C, E, G, ?", opts: ["I", "H", "J", "K"], ans: "I" },
    { q: "All squares are rectangles. X is a square. X is...", opts: ["a rectangle", "not a rectangle", "maybe a rectangle", "a triangle"], ans: "a rectangle" },
    { q: "What's the next number? 2, 3, 5, 7, 11, ?", opts: [13, 12, 14, 15], ans: 13 },
    { q: "If P is true and Q is false, P AND Q is...", opts: ["False", "True", "Unknown", "Both"], ans: "False" },
    { q: "What comes next? 1, 3, 6, 10, ?", opts: [15, 14, 12, 18], ans: 15 },
  ],
  facts: [
    { q: "What is the capital of France?", opts: ["Paris", "Lyon", "Marseille", "Nice"], ans: "Paris" },
    { q: "Which planet is closest to the Sun?", opts: ["Mercury", "Venus", "Mars", "Earth"], ans: "Mercury" },
    { q: "What is the largest ocean on Earth?", opts: ["Pacific", "Atlantic", "Indian", "Arctic"], ans: "Pacific" },
    { q: "Who painted the Mona Lisa?", opts: ["Leonardo da Vinci", "Michelangelo", "Raphael", "Donatello"], ans: "Leonardo da Vinci" },
    { q: "In what year did the Titanic sink?", opts: ["1912", "1915", "1920", "1905"], ans: "1912" },
    { q: "What is the smallest country in the world?", opts: ["Vatican City", "Monaco", "Liechtenstein", "Malta"], ans: "Vatican City" },
    { q: "Which element has the symbol 'Au'?", opts: ["Gold", "Silver", "Aluminum", "Argon"], ans: "Gold" },
    { q: "How many continents are there?", opts: ["7", "6", "5", "8"], ans: "7" },
    { q: "What is the deepest ocean trench?", opts: ["Mariana Trench", "Tonga Trench", "Kuril Trench", "Kermadec Trench"], ans: "Mariana Trench" },
    { q: "Who wrote 'Romeo and Juliet'?", opts: ["William Shakespeare", "Jane Austen", "Mark Twain", "Charles Dickens"], ans: "William Shakespeare" },
    { q: "What is the capital of Japan?", opts: ["Tokyo", "Osaka", "Kyoto", "Hiroshima"], ans: "Tokyo" },
    { q: "Which country is home to the kangaroo?", opts: ["Australia", "New Zealand", "South Africa", "Brazil"], ans: "Australia" },
    { q: "What is the fastest land animal?", opts: ["Cheetah", "Lion", "Gazelle", "Pronghorn"], ans: "Cheetah" },
    { q: "In which year did World War II end?", opts: ["1945", "1944", "1946", "1943"], ans: "1945" },
    { q: "What is the largest mammal?", opts: ["Blue Whale", "Elephant", "Giraffe", "Hippopotamus"], ans: "Blue Whale" },
    { q: "Which is the longest river in the world?", opts: ["Nile", "Amazon", "Yangtze", "Mississippi"], ans: "Nile" },
    { q: "How many sides does a pentagon have?", opts: ["5", "6", "4", "8"], ans: "5" },
    { q: "What is the capital of Australia?", opts: ["Canberra", "Sydney", "Melbourne", "Brisbane"], ans: "Canberra" },
    { q: "Which gas do plants absorb?", opts: ["Carbon Dioxide", "Oxygen", "Nitrogen", "Hydrogen"], ans: "Carbon Dioxide" },
    { q: "What is the coldest continent?", opts: ["Antarctica", "Greenland", "Arctic", "Canada"], ans: "Antarctica" },
  ],
};

// ===== UTILITY: SHUFFLE ARRAY (Fisher-Yates) =====
function shuffleArray(arr) {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ===== MENU / SETUP =====
function confirmName() {
  const nameInput = document.getElementById("playerName").value.trim();
  if (!nameInput) {
    alert("Please enter your name first!");
    return;
  }
  gameState.playerName = nameInput;

  document.querySelector(".name-input-section").style.display = "none";
  document.getElementById("leaderboardSection").style.display = "none";
  document.querySelector(".rules-box").style.display = "block";
  document.querySelector(".difficulty-section").style.display = "block";
  document.getElementById("startGameBtn").style.display = "block";
}

function setDifficulty(difficulty) {
  gameState.difficulty = difficulty;
  document.querySelectorAll(".difficulty-btn").forEach((btn) => btn.classList.remove("selected"));
  event.target.classList.add("selected");
}

// ===== START / QUIT / RETURN =====
function startGame() {
  gameState.level = 1;
  gameState.score = 0;
  gameState.combo = 0;
  gameState.sequence = [];
  gameState.playerSequence = [];
  gameState.gameActive = true;
  gameState.isPlayingSequence = false;
  gameState.puzzlesSolved = 0;

  document.getElementById("menuSection").classList.add("hidden");
  document.getElementById("gameSection").classList.add("active");
  document.getElementById("endGameSection").classList.remove("active");

  renderSequenceGrid();
  updateUI();
  nextLevel();
}

function quitGame() {
  gameState.gameActive = false;
  clearInterval(gameState.timerInterval);
  returnToMenu();
}

function returnToMenu() {
  document.getElementById("menuSection").classList.remove("hidden");
  document.getElementById("gameSection").classList.remove("active");
  document.getElementById("endGameSection").classList.remove("active");
  document.getElementById("puzzleSection").style.display = "none";
  document.getElementById("timerFill").style.width = "100%";
  document.getElementById("leaderboardSection").style.display = "none";
  gameState.puzzlesSolved = 0;
}

// ===== SEQUENCE GRID =====
function renderSequenceGrid() {
  const grid = document.getElementById("sequenceGrid");
  grid.innerHTML = "";

  for (let i = 0; i < 4; i++) {
    const box = document.createElement("div");
    box.className = "sequence-box";
    box.style.borderColor = BOX_COLORS[i];
    box.textContent = COLOR_NAMES[i];
    box.onclick = () => playerClick(i);
    box.id = `box-${i}`;
    grid.appendChild(box);
  }
}

// ===== LEVEL FLOW =====
function nextLevel() {
  gameState.playerSequence = [];
  gameState.sequence.push(Math.floor(Math.random() * 4));

  const settings = gameState.difficultySettings[gameState.difficulty];
  gameState.timeLimit = 8000 * settings.timeMultiplier * (1 - gameState.level * 0.03);
  gameState.timeLimit = Math.max(gameState.timeLimit, 2000);

  updateUI();
  playSequence();
}

function playSequence() {
  gameState.isPlayingSequence = true;
  const msg = document.getElementById("messageBox");
  msg.textContent = "Watch the pattern...";
  msg.style.color = "var(--warning)";

  document.querySelectorAll(".sequence-box").forEach((b) => b.classList.add("disabled"));

  setTimeout(() => playSequenceAnimation(), 500);
}

async function playSequenceAnimation() {
  const settings = gameState.difficultySettings[gameState.difficulty];
  const currentSpeed = gameState.baseSpeed * settings.speedMultiplier * (1 - gameState.level * 0.02);

  for (let i = 0; i < gameState.sequence.length; i++) {
    await new Promise((resolve) => {
      setTimeout(() => {
        activateBox(gameState.sequence[i]);
        resolve();
      }, currentSpeed + 100);
    });
  }

  document.querySelectorAll(".sequence-box").forEach((b) => b.classList.remove("disabled"));
  gameState.isPlayingSequence = false;

  const msg = document.getElementById("messageBox");
  msg.textContent = "Your turn! Click the boxes in order...";
  msg.style.color = "var(--success)";

  startTimer();
}

function activateBox(index) {
  const box = document.getElementById(`box-${index}`);
  box.classList.add("active-pulse", "active");
  box.style.background = BOX_COLORS[index];

  setTimeout(() => {
    box.classList.remove("active");
    box.style.background = "";
  }, 200);
}

// ===== PLAYER INPUT =====
function playerClick(index) {
  if (!gameState.gameActive || gameState.isPlayingSequence) return;

  gameState.playerSequence.push(index);
  activateBox(index);

  if (gameState.playerSequence[gameState.playerSequence.length - 1] !==
      gameState.sequence[gameState.playerSequence.length - 1]) {
    endGameLose();
    return;
  }

  if (gameState.playerSequence.length === gameState.sequence.length) {
    levelComplete();
  }
}

// ===== TIMER =====
function startTimer() {
  const timerFill = document.getElementById("timerFill");
  const startTime = Date.now();

  clearInterval(gameState.timerInterval);

  gameState.timerInterval = setInterval(() => {
    if (!gameState.gameActive) {
      clearInterval(gameState.timerInterval);
      return;
    }

    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, gameState.timeLimit - elapsed);
    const percentage = (remaining / gameState.timeLimit) * 100;
    timerFill.style.width = percentage + "%";

    if (remaining <= 0) {
      clearInterval(gameState.timerInterval);
      if (gameState.gameActive && gameState.playerSequence.length < gameState.sequence.length) {
        endGameLose();
      }
    }
  }, 50);
}

// ===== LEVEL COMPLETE =====
function levelComplete() {
  gameState.gameActive = false;
  clearInterval(gameState.timerInterval);
  gameState.combo++;
  gameState.level++;

  const basePoints = 100;
  const levelMultiplier = gameState.level;
  const comboBonus = gameState.combo * 10;
  const totalPoints = basePoints * levelMultiplier + comboBonus;

  gameState.score += totalPoints;

  const msg = document.getElementById("messageBox");
  msg.innerHTML = `<span style="color: var(--success);">&#10003; Level ${gameState.level - 1} Complete! +${totalPoints} points</span>`;

  updateUI();
  setTimeout(() => showBonus(), 1500);
}

// ===== PUZZLE =====
function showBonus() {
  document.getElementById("puzzleSection").style.display = "block";
  generatePuzzle();
}

function generatePuzzle() {
  const puzzleContent = document.getElementById("puzzleContent");
  const puzzleTypeTitle = document.getElementById("puzzleTypeTitle");
  const puzzleTypes = ["math", "logic", "facts"];
  const selected = puzzleTypes[Math.floor(Math.random() * puzzleTypes.length)];
  const puzzles = puzzleDatabase[selected];
  const puzzle = puzzles[Math.floor(Math.random() * puzzles.length)];

  gameState.currentPuzzle = puzzle;
  gameState.puzzlesSolved++;

  const typeEmoji = { math: "📐", logic: "🧩", facts: "🌍" };
  puzzleTypeTitle.textContent = `${typeEmoji[selected]} ${selected.toUpperCase()} PUZZLE`;
  document.getElementById("puzzleQuestion").textContent = puzzle.q;
  document.getElementById("puzzleCounter").textContent = `Puzzle ${gameState.puzzlesSolved} of ∞`;

  // SHUFFLE the options so the correct answer is not always first
  const shuffledOpts = shuffleArray(puzzle.opts);
  gameState.currentShuffledOpts = shuffledOpts;

  let html = '<div class="puzzle-grid">';
  shuffledOpts.forEach((option, index) => {
    html += `<button class="puzzle-btn" onclick="solvePuzzle(${index})">${option}</button>`;
  });
  html += "</div>";
  puzzleContent.innerHTML = html;
}

function solvePuzzle(optionIndex) {
  const puzzle = gameState.currentPuzzle;
  const shuffledOpts = gameState.currentShuffledOpts;
  const selected = shuffledOpts[optionIndex];
  const answer = puzzle.ans;
  const buttons = document.querySelectorAll(".puzzle-btn");

  // Disable all buttons
  buttons.forEach((b) => (b.style.pointerEvents = "none"));

  if (String(selected) === String(answer)) {
    buttons[optionIndex].classList.add("correct");
    gameState.score += 50;
    updateUI();
  } else {
    buttons[optionIndex].classList.add("incorrect");
    // Highlight correct answer
    buttons.forEach((b) => {
      if (String(b.textContent.trim()) === String(answer)) {
        b.classList.add("correct");
      }
    });
  }

  setTimeout(() => {
    document.getElementById("puzzleSection").style.display = "none";
    gameState.gameActive = true;
    nextLevel();
  }, 1500);
}

// ===== GAME OVER =====
function endGameLose() {
  gameState.gameActive = false;
  clearInterval(gameState.timerInterval);

  const msg = document.getElementById("messageBox");
  msg.innerHTML = '<span class="warning">&#10007; Wrong! Game Over</span>';

  setTimeout(() => showGameEnd(), 1500);
}

function showGameEnd() {
  document.getElementById("gameSection").classList.remove("active");
  document.getElementById("endGameSection").classList.add("active");

  if (gameState.score > gameState.bestScore) {
    gameState.bestScore = gameState.score;
  }

  addToLeaderboard(gameState.playerName, gameState.score);

  document.getElementById("finalScore").textContent = gameState.score;
  document.getElementById("finalLevel").textContent = gameState.level;

  const comboInfo = document.getElementById("comboInfo");
  if (gameState.combo > 0) {
    comboInfo.textContent = `🔥 Reached ${gameState.combo} Level${gameState.combo > 1 ? "s" : ""} Combo! 🎯 Puzzles Solved: ${gameState.puzzlesSolved}`;
  } else {
    comboInfo.textContent = "💡 Better luck next time!";
  }
}

// ===== UI UPDATE =====
function updateUI() {
  document.getElementById("levelDisplay").textContent = gameState.level;
  document.getElementById("scoreDisplay").textContent = gameState.score;
  document.getElementById("comboDisplay").textContent = gameState.combo;
  document.getElementById("bestDisplay").textContent = gameState.bestScore;

  const diffNames = { easy: "Easy", normal: "Normal", hard: "Hard" };
  document.getElementById("difficultyInfo").textContent = diffNames[gameState.difficulty];

  const settings = gameState.difficultySettings[gameState.difficulty];
  const seqLength = settings.sequenceStart + Math.floor((gameState.level - 1) / 3);
  document.getElementById("sequenceLengthInfo").textContent = Math.min(seqLength, gameState.sequence.length);
  document.getElementById("timeLimitInfo").textContent = Math.round(gameState.timeLimit / 1000) + "s";
}
