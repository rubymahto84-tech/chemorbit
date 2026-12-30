let rdkitReady = false;
let allCompounds = [];
let currentCategory = "all";
let searchQuery = "";
let savedIds = [];

let score = 0;
let streak = 0;
let highScore = 0;
let currentQuestion = null;
let gameMode = "name";
let timerInterval = null;
let timeLeft = 60;
let isAnswering = false;

let builderCarbon = null;
let builderFunc = "";
let builderSubst = "";
let builderViewMode = "bondline";

let allPYQs = [];
let currentExamFilter = "all";
let currentYearFilter = "all";

let practiceQuestions = [];
let practiceIndex = 0;
let practiceScore = 0;
let practiceTimer = null;
let practiceTimeLeft = 900;
let practiceActive = false;

let currentLevelCategory = "class11";
let levelQuizQuestions = [];
let levelQuizIndex = 0;
let levelQuizScore = 0;
let levelQuizActive = false;
let unlockedLevels = { class11: 1, class12: 1, jee: 1, neet: 1 };

let feedbacks = [];

// Modal state
let modalCompound = null;
let modalView = "bondline";

const levelMeta = [
  { level: 1, title: "Level 1 — Easy", desc: "Basic alkanes, simple names" },
  { level: 2, title: "Level 2 — Medium", desc: "Functional groups & isomers" },
  { level: 3, title: "Level 3 — Hard", desc: "Aromatic, esters, multi-functional" },
  { level: 4, title: "Level 4 — Expert", desc: "Complex & tricky naming" }
];

const seriesData = [
  { name: "Alkanes", formula: "CnH2n+2", example: "methane, ethane, propane" },
  { name: "Alkenes", formula: "CnH2n", example: "ethene, propene" },
  { name: "Alkynes", formula: "CnH2n-2", example: "ethyne, propyne" },
  { name: "Alcohols", formula: "CnH2n+1OH", example: "methanol, ethanol" },
  { name: "Aldehydes", formula: "CnH2n+1CHO", example: "methanal, ethanal" },
  { name: "Ketones", formula: "CnH2n+1COCnH2n+1", example: "propanone, butanone" },
  { name: "Carboxylic acids", formula: "CnH2n+1COOH", example: "methanoic acid, ethanoic acid" },
  { name: "Amines", formula: "CnH2n+1NH2", example: "methanamine, ethanamine" },
  { name: "Esters", formula: "CnH2n+1COOCnH2n+1", example: "methyl ethanoate" }
];

const substituentData = [
  { name: "Methyl", formula: "–CH3", prefix: "methyl-" },
  { name: "Ethyl", formula: "–C2H5", prefix: "ethyl-" },
  { name: "Propyl", formula: "–C3H7", prefix: "propyl-" },
  { name: "Chloro", formula: "–Cl", prefix: "chloro-" },
  { name: "Bromo", formula: "–Br", prefix: "bromo-" },
  { name: "Fluoro", formula: "–F", prefix: "fluoro-" },
  { name: "Iodo", formula: "–I", prefix: "iodo-" },
  { name: "Nitro", formula: "–NO2", prefix: "nitro-" },
  { name: "Amino", formula: "–NH2", prefix: "amino-" },
  { name: "Hydroxy", formula: "–OH", prefix: "hydroxy-" }
];

const rootNames = {
  1: "meth", 2: "eth", 3: "prop", 4: "but", 5: "pent",
  6: "hex", 7: "hept", 8: "oct", 9: "non", 10: "dec",
  11: "undec", 12: "dodec", 13: "tridec", 14: "tetradec",
  15: "pentadec", 16: "hexadec", 17: "heptadec", 18: "octadec",
  19: "nonadec", 20: "icos"
};

window.reloadUserData = function () {
  if (typeof getCurrentUser === "function" && !getCurrentUser()) return;

  savedIds = JSON.parse(localStorage.getItem(userKey("savedCompounds")) || "[]");
  highScore = Number(localStorage.getItem(userKey("highScore")) || 0);
  unlockedLevels = JSON.parse(localStorage.getItem(userKey("unlockedLevels")) || '{"class11":1,"class12":1,"jee":1,"neet":1}');
  feedbacks = JSON.parse(localStorage.getItem(userKey("feedbacks")) || "[]");

  updateHighScoreDisplay();
  renderFeedbacks();
  if (rdkitReady) {
    renderCards();
    renderSaved();
    renderLevelGrid();
  }
};

async function initRDKit() {
  const status = document.getElementById("status");
  if (status) status.textContent = "Chemistry engine load ho raha hai...";
  try {
    if (typeof initRDKitModule === "undefined") {
      throw new Error("RDKit script load nahi hui.");
    }
    const RDKit = await initRDKitModule({
      locateFile: () => "https://unpkg.com/@rdkit/rdkit/dist/RDKit_minimal.wasm"
    });
    window.RDKit = RDKit;
    rdkitReady = true;
    if (status) status.textContent = "";
    await loadCompounds();
    loadPYQs();
    initSeriesSection();
    initBuilder();
    updateHighScoreDisplay();
    renderLevelGrid();
    renderFeedbacks();
    if (typeof reloadUserData === "function") reloadUserData();
  } catch (err) {
    if (status) status.textContent = "Error: " + err.message;
    console.error(err);
  }
}

async function loadCompounds() {
  try {
    const res = await fetch("data/compounds.json");
    if (!res.ok) throw new Error("HTTP error " + res.status);
    allCompounds = await res.json();
    renderCards();
  } catch (err) {
    const status = document.getElementById("status");
    if (status) status.textContent = "Compounds data load nahi hua: " + err.message;
  }
}

async function loadPYQs() {
  try {
    const res = await fetch("data/pyqs.json");
    if (!res.ok) throw new Error("HTTP error " + res.status);
    allPYQs = await res.json();
    renderPYQs();
  } catch (err) {
    const list = document.getElementById("pyq-list");
    if (list) list.innerHTML = "<p class='error'>PYQs load nahi hue: " + err.message + "</p>";
  }
}

function drawStructure(smiles, width = 300, height = 160) {
  try {
    const mol = window.RDKit.get_mol(smiles);
    if (!mol) return "<p style='color:#333'>Structure nahi bana</p>";
    const svg = mol.get_svg(width, height);
    mol.delete();
    return svg;
  } catch (err) {
    return "<p style='color:#333'>Error: " + err.message + "</p>";
  }
}

window.toggleSave = function (iupac) {
  const idx = savedIds.indexOf(iupac);
  if (idx >= 0) savedIds.splice(idx, 1);
  else savedIds.push(iupac);
  localStorage.setItem(userKey("savedCompounds"), JSON.stringify(savedIds));
  renderCards();
  renderSaved();
};

function renderCards() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  let filtered = currentCategory === "all" ? allCompounds : allCompounds.filter((c) => c.category === currentCategory);

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (c) =>
        c.iupac.toLowerCase().includes(q) ||
        c.common.toLowerCase().includes(q) ||
        c.basic.toLowerCase().includes(q) ||
        (c.formula && c.formula.toLowerCase().includes(q))
    );
  }

  if (filtered.length === 0) {
    grid.innerHTML = "<p class='error'>Koi compound nahi mila.</p>";
    return;
  }

  grid.innerHTML = filtered
    .map((c, idx) => {
      const svg = drawStructure(c.smiles);
      const isSaved = savedIds.includes(c.iupac);
      const iupacEsc = c.iupac.replace(/'/g, "\\'");
      return `
        <div class="card" onclick="openCompoundModal('${iupacEsc}')">
          <button class="save-btn ${isSaved ? "saved" : ""}" onclick="event.stopPropagation(); toggleSave('${iupacEsc}')" title="Save for revision">⭐</button>
          <div class="structure-box" id="struct-${idx}">${svg}</div>
          <div class="iupac">${c.iupac}</div>
          <div class="common">Common: ${c.common}</div>
          <div class="basic">Type: ${c.basic}</div>
          <div class="basic">Formula: ${c.formula || "—"}</div>
          <div class="tag">${c.category}</div>
          <div class="view-toggle">
            <button class="view-btn active" onclick="event.stopPropagation(); changeView(${idx}, 'bondline', '${c.smiles}', '${c.condensed}', '${c.formula}')">Bond-line</button>
            <button class="view-btn" onclick="event.stopPropagation(); changeView(${idx}, 'condensed', '${c.smiles}', '${c.condensed}', '${c.formula}')">Condensed</button>
            <button class="view-btn" onclick="event.stopPropagation(); changeView(${idx}, 'complete', '${c.smiles}', '${c.condensed}', '${c.formula}')">Complete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSaved() {
  const savedGrid = document.getElementById("saved-grid");
  if (!savedGrid) return;
  const savedCompounds = allCompounds.filter((c) => savedIds.includes(c.iupac));
  if (savedCompounds.length === 0) {
    savedGrid.innerHTML = "<p class='error'>Abhi tak koi compound save nahi kiya. Explorer mein ⭐ par click karo.</p>";
    return;
  }
  savedGrid.innerHTML = savedCompounds
    .map((c, idx) => {
      const svg = drawStructure(c.smiles);
      const iupacEsc = c.iupac.replace(/'/g, "\\'");
      return `
        <div class="card" onclick="openCompoundModal('${iupacEsc}')">
          <button class="save-btn saved" onclick="event.stopPropagation(); toggleSave('${iupacEsc}')" title="Remove from saved">⭐</button>
          <div class="structure-box" id="saved-struct-${idx}">${svg}</div>
          <div class="iupac">${c.iupac}</div>
          <div class="common">Common: ${c.common}</div>
          <div class="basic">Type: ${c.basic}</div>
          <div class="tag">${c.category}</div>
        </div>
      `;
    })
    .join("");
}

window.filterBySearch = function () {
  const input = document.getElementById("search-input");
  if (!input) return;
  searchQuery = input.value.trim();
  renderCards();
};

window.changeView = function (idx, style, smiles, condensed, formula) {
  const box = document.getElementById("struct-" + idx);
  if (!box) return;
  if (style === "bondline") box.innerHTML = drawStructure(smiles, 300, 160);
  else if (style === "condensed") box.innerHTML = `<div style="font-size:1.3rem; font-weight:bold; color:#111; text-align:center; padding:10px;">${condensed}</div>`;
  else if (style === "complete") box.innerHTML = `<div style="text-align:center; padding:10px;"><div style="font-size:1.5rem; font-weight:bold; color:#111;">${formula}</div><div style="font-size:0.85rem; color:#444; margin-top:8px;">(Complete molecular formula)</div></div>`;
  const parent = box.parentElement;
  parent.querySelectorAll(".view-btn").forEach((b) => b.classList.remove("active"));
  const buttons = parent.querySelectorAll(".view-btn");
  const styleMap = { bondline: 0, condensed: 1, complete: 2 };
  if (buttons[styleMap[style]]) buttons[styleMap[style]].classList.add("active");
};

// ----- COMPOUND DETAIL MODAL -----
window.openCompoundModal = function (iupac) {
  const comp = allCompounds.find((c) => c.iupac === iupac);
  if (!comp) return;
  modalCompound = comp;
  modalView = "bondline";
  renderCompoundModal();
  document.getElementById("compound-modal").classList.add("open");
  document.body.style.overflow = "hidden";
};

window.closeCompoundModal = function () {
  document.getElementById("compound-modal").classList.remove("open");
  document.body.style.overflow = "";
};

window.switchModalView = function (view) {
  modalView = view;
  renderCompoundModal();
};

function renderCompoundModal() {
  const c = modalCompound;
  if (!c) return;
  const content = document.getElementById("modal-content");
  const isSaved = savedIds.includes(c.iupac);
  const iupacEsc = c.iupac.replace(/'/g, "\\'");

  let structHtml = "";
  if (modalView === "bondline") {
    structHtml = rdkitReady ? drawStructure(c.smiles, 420, 240) : "<span style='color:#333'>Loading...</span>";
  } else if (modalView === "condensed") {
    structHtml = `<div style="font-size:1.3rem; font-weight:bold; color:#111; text-align:center; padding:16px;">${c.condensed}</div>`;
  } else {
    structHtml = `<div style="text-align:center; padding:16px;"><div style="font-size:1.5rem; font-weight:bold; color:#111;">${c.formula}</div><div style="font-size:0.85rem; color:#444; margin-top:8px;">(Complete molecular formula)</div></div>`;
  }

  content.innerHTML = `
    <div class="modal-header">
      <div class="modal-iupac">${c.iupac}</div>
      <div class="modal-common">Common: ${c.common}</div>
    </div>
    <div class="modal-structure-box">${structHtml}</div>
    <div class="modal-view-btns">
      <button class="view-btn ${modalView === "bondline" ? "active" : ""}" onclick="switchModalView('bondline')">Bond-line</button>
      <button class="view-btn ${modalView === "condensed" ? "active" : ""}" onclick="switchModalView('condensed')">Condensed</button>
      <button class="view-btn ${modalView === "complete" ? "active" : ""}" onclick="switchModalView('complete')">Complete Formula</button>
    </div>

    <div class="modal-info-grid">
      <div class="modal-info-card">
        <span class="modal-info-label">Type</span>
        <span class="modal-info-value">${c.basic}</span>
      </div>
      <div class="modal-info-card">
        <span class="modal-info-label">Formula</span>
        <span class="modal-info-value">${c.formula || "—"}</span>
      </div>
      <div class="modal-info-card">
        <span class="modal-info-label">Molar Mass</span>
        <span class="modal-info-value">${c.molarMass || "—"}</span>
      </div>
    </div>

    <div class="modal-section">
      <div class="modal-section-label">🌍 Daily Life / Uses</div>
      <div class="modal-section-text">${c.uses || "Is compound ki uses ki jankari jald hi add hogi."}</div>
    </div>

    <div class="modal-section exam">
      <div class="modal-section-label">🎯 Exam Point (JEE/NEET)</div>
      <div class="modal-section-text">${c.examPoint || "Exam point jald hi add hoga."}</div>
    </div>

    <div class="modal-actions">
      <button class="modal-save-btn ${isSaved ? "saved" : ""}" onclick="toggleSave('${iupacEsc}'); renderCompoundModal();">
        ${isSaved ? "⭐ Saved (Remove)" : "⭐ Save for Revision"}
      </button>
      <button class="modal-close-full" onclick="closeCompoundModal()">Close</button>
    </div>
  `;
}

// ----- LEVEL QUIZ -----
window.selectLevelCategory = function (cat) {
  currentLevelCategory = cat;
  document.querySelectorAll("#level-category-selector .filter-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lcat === cat);
  });
  document.getElementById("level-quiz-area").style.display = "none";
  document.getElementById("level-grid").style.display = "grid";
  document.querySelector("#section-levelquiz .section-title").style.display = "block";
  document.getElementById("level-category-selector").style.display = "flex";
  renderLevelGrid();
};

function renderLevelGrid() {
  const grid = document.getElementById("level-grid");
  if (!grid) return;
  const unlocked = unlockedLevels[currentLevelCategory] || 1;
  grid.innerHTML = levelMeta
    .map((l) => {
      const isLocked = l.level > unlocked;
      return `
        <div class="level-card ${isLocked ? "locked" : ""}" onclick="${isLocked ? "" : `startLevelQuiz(${l.level})`}">
          <div class="level-badge">Level ${l.level}</div>
          <div class="level-title">${l.title}</div>
          <div class="level-desc">${l.desc}</div>
          <div class="level-status ${isLocked ? "locked-text" : ""}">
            ${isLocked ? "🔒 Complete previous level" : "▶ Play Now"}
          </div>
        </div>
      `;
    })
    .join("");
}

window.startLevelQuiz = function (level) {
  const pool = allCompounds.filter((c) => c.category === currentLevelCategory);
  if (pool.length < 5) {
    alert("Is category mein enough compounds nahi hain.");
    return;
  }

  let selected = [];
  if (level === 1) {
    selected = pool.filter((c) => ["alkane", "alkene", "alkyne"].includes(c.basic));
    if (selected.length < 5) selected = pool;
  } else if (level === 2) {
    selected = pool.filter((c) => ["alcohol", "aldehyde", "ketone", "amine"].includes(c.basic));
    if (selected.length < 5) selected = pool;
  } else if (level === 3) {
    selected = pool.filter((c) => ["ester", "carboxylic acid", "aromatic", "aromatic alcohol"].includes(c.basic));
    if (selected.length < 5) selected = pool;
  } else {
    selected = pool;
  }

  levelQuizQuestions = [...selected].sort(() => Math.random() - 0.5).slice(0, 5);
  levelQuizIndex = 0;
  levelQuizScore = 0;
  levelQuizActive = true;

  document.getElementById("level-grid").style.display = "none";
  document.getElementById("level-category-selector").style.display = "none";
  document.querySelector("#section-levelquiz .section-title").style.display = "none";
  const area = document.getElementById("level-quiz-area");
  area.style.display = "block";
  area.innerHTML = `
    <div class="level-quiz-header">
      <h3>${currentLevelCategory.toUpperCase()} — Level ${level}</h3>
      <button class="level-quiz-exit" onclick="exitLevelQuiz()">Exit</button>
    </div>
    <div class="level-quiz-box" id="level-quiz-box"></div>
  `;
  renderLevelQuizQuestion(level);
};

window.exitLevelQuiz = function () {
  levelQuizActive = false;
  document.getElementById("level-quiz-area").style.display = "none";
  document.getElementById("level-grid").style.display = "grid";
  document.getElementById("level-category-selector").style.display = "flex";
  document.querySelector("#section-levelquiz .section-title").style.display = "block";
  renderLevelGrid();
};

function renderLevelQuizQuestion(level) {
  const box = document.getElementById("level-quiz-box");
  if (!box) return;
  if (levelQuizIndex >= levelQuizQuestions.length) {
    endLevelQuiz(level);
    return;
  }
  const q = levelQuizQuestions[levelQuizIndex];

  const wrongs = allCompounds
    .filter((c) => c.iupac !== q.iupac)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((c) => c.iupac);
  const options = [q.iupac, ...wrongs].sort(() => Math.random() - 0.5);

  const svg = drawStructure(q.smiles, 350, 200);
  box.innerHTML = `
    <div class="level-quiz-progress">Question ${levelQuizIndex + 1} / ${levelQuizQuestions.length}</div>
    <div class="structure-box" style="min-height:200px;">${svg}</div>
    <div class="level-quiz-question">Is compound ka IUPAC naam kya hai?</div>
    <div class="level-quiz-options">
      ${options.map((opt) => `<button class="level-quiz-option" onclick="answerLevelQuiz('${opt.replace(/'/g, "\\'")}', '${q.iupac.replace(/'/g, "\\'")}', ${level})">${opt}</button>`).join("")}
    </div>
    <div class="level-quiz-feedback" id="level-feedback"></div>
  `;
}

window.answerLevelQuiz = function (chosen, correct, level) {
  if (!levelQuizActive) return;
  const feedback = document.getElementById("level-feedback");
  const buttons = document.querySelectorAll(".level-quiz-option");
  buttons.forEach((b) => {
    b.disabled = true;
    if (b.textContent === correct) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== correct) b.classList.add("wrong");
  });
  if (chosen === correct) {
    levelQuizScore += 1;
    feedback.textContent = "✅ Sahi!";
    feedback.style.color = "#00ff9d";
  } else {
    feedback.textContent = "❌ Galat! Sahi jawab: " + correct;
    feedback.style.color = "#ff4d4d";
  }
  setTimeout(() => {
    levelQuizIndex++;
    if (levelQuizIndex >= levelQuizQuestions.length) endLevelQuiz(level);
    else renderLevelQuizQuestion(level);
  }, 1200);
};

function endLevelQuiz(level) {
  const box = document.getElementById("level-quiz-box");
  const maxScore = levelQuizQuestions.length;
  const passed = levelQuizScore >= Math.ceil(maxScore * 0.6);

  if (passed) {
    const currentUnlocked = unlockedLevels[currentLevelCategory] || 1;
    if (level >= currentUnlocked && level < 4) {
      unlockedLevels[currentLevelCategory] = level + 1;
      localStorage.setItem(userKey("unlockedLevels"), JSON.stringify(unlockedLevels));
    }
  }

  box.innerHTML = `
    <div class="level-result">
      <h2>${passed ? "🎉 Level Complete!" : "😅 Try Again"}</h2>
      <div class="big-score">${levelQuizScore} / ${maxScore}</div>
      <p>${passed ? "Agla level unlock ho gaya!" : "60% ya zyada score karke level unlock karo."}</p>
      <div class="level-result-btns">
        <button class="practice-btn" onclick="exitLevelQuiz()">Back to Levels</button>
      </div>
    </div>
  `;
}

// ----- GAME -----
window.switchGameMode = function (mode) {
  gameMode = mode;
  document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  startGame();
};

function updateHighScoreDisplay() {
  const el = document.getElementById("highscore");
  if (el) el.textContent = highScore;
}

function startGame() {
  score = 0;
  streak = 0;
  isAnswering = false;
  clearInterval(timerInterval);
  document.getElementById("score").textContent = "0";
  document.getElementById("streak").textContent = "0";
  document.getElementById("game-feedback").textContent = "";

  const timerDisplay = document.getElementById("timer-display");
  if (gameMode === "timed") {
    timeLeft = 60;
    timerDisplay.style.display = "inline";
    document.getElementById("timer").textContent = timeLeft;
    timerInterval = setInterval(() => {
      timeLeft--;
      document.getElementById("timer").textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        endTimedGame();
      }
    }, 1000);
  } else {
    timerDisplay.style.display = "none";
  }
  nextQuestion();
}

function endTimedGame() {
  document.getElementById("game-feedback").textContent = `⏱ Time up! Final Score: ${score}`;
  document.getElementById("game-feedback").style.color = "#ffcc00";
  document.getElementById("game-options").innerHTML = "";
}

function nextQuestion() {
  if (!rdkitReady || allCompounds.length < 4 || isAnswering) return;
  if (gameMode === "timed" && timeLeft <= 0) return;

  const idx = Math.floor(Math.random() * allCompounds.length);
  currentQuestion = allCompounds[idx];
  document.getElementById("game-structure").innerHTML = drawStructure(currentQuestion.smiles, 400, 220);

  if (gameMode === "name" || gameMode === "timed") {
    document.getElementById("game-question").textContent = "Is compound ka IUPAC naam kya hai?";
    const wrongs = allCompounds
      .filter((c) => c.iupac !== currentQuestion.iupac)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((c) => c.iupac);
    const options = [currentQuestion.iupac, ...wrongs].sort(() => Math.random() - 0.5);
    document.getElementById("game-options").innerHTML = options
      .map((opt) => `<button class="game-option" onclick="answerQuestion('${opt.replace(/'/g, "\\'")}', '${currentQuestion.iupac.replace(/'/g, "\\'")}')">${opt}</button>`)
      .join("");
  } else {
    document.getElementById("game-question").textContent = "Is compound mein kaunsa functional group / type hai?";
    const allTypes = [...new Set(allCompounds.map((c) => c.basic))];
    const wrongs = allTypes
      .filter((t) => t !== currentQuestion.basic)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [currentQuestion.basic, ...wrongs].sort(() => Math.random() - 0.5);
    document.getElementById("game-options").innerHTML = options
      .map((opt) => `<button class="game-option" onclick="answerQuestion('${opt.replace(/'/g, "\\'")}', '${currentQuestion.basic.replace(/'/g, "\\'")}')">${opt}</button>`)
      .join("");
  }
  document.getElementById("game-feedback").textContent = "";
}

window.answerQuestion = function (chosen, correct) {
  if (isAnswering) return;
  isAnswering = true;
  const feedback = document.getElementById("game-feedback");
  const buttons = document.querySelectorAll(".game-option");
  buttons.forEach((b) => {
    b.disabled = true;
    if (b.textContent === correct) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== correct) b.classList.add("wrong");
  });

  if (chosen === correct) {
    score += 10;
    streak += 1;
    feedback.textContent = "✅ Sahi! +10 points";
    feedback.style.color = "#00ff9d";
  } else {
    streak = 0;
    if (gameMode === "timed") score = Math.max(0, score - 5);
    feedback.textContent = "❌ Galat! Sahi jawab: " + correct;
    feedback.style.color = "#ff4d4d";
  }
  document.getElementById("score").textContent = score;
  document.getElementById("streak").textContent = streak;

  if (score > highScore) {
    highScore = score;
    localStorage.setItem(userKey("highScore"), highScore);
    updateHighScoreDisplay();
  }

  setTimeout(() => {
    isAnswering = false;
    if (gameMode !== "timed" || timeLeft > 0) nextQuestion();
  }, 1000);
};

// ----- SERIES -----
function initSeriesSection() {
  const seriesList = document.getElementById("series-list");
  if (!seriesList) return;
  seriesList.innerHTML = seriesData.map((s) => `
    <div class="series-item">
      <div class="name">${s.name}</div>
      <div class="formula">${s.formula}</div>
      <div class="formula" style="margin-top:4px; font-size:0.75rem;">${s.example}</div>
    </div>
  `).join("");

  const substList = document.getElementById("substituent-list");
  if (!substList) return;
  substList.innerHTML = substituentData.map((s) => `
    <div class="series-item">
      <div class="name">${s.name}</div>
      <div class="formula">${s.formula}</div>
      <div class="formula" style="margin-top:4px; font-size:0.75rem;">Prefix: ${s.prefix}</div>
    </div>
  `).join("");
}

// ----- BUILDER -----
function initBuilder() {
  const carbonBtns = [];
  for (let i = 1; i <= 20; i++) {
    carbonBtns.push({ label: `C${i}`, val: i });
  }
  document.getElementById("carbon-buttons").innerHTML = carbonBtns
    .map((b) => `<button class="group-btn" id="cb-${b.val}" onclick="setBuilderCarbon(${b.val})">${b.label}</button>`)
    .join("");

  const funcBtns = [
    { label: "None", val: "" },
    { label: "–OH", val: "ol" },
    { label: "–CHO", val: "al" },
    { label: "–CO–", val: "one" },
    { label: "–COOH", val: "oic acid" },
    { label: "–NH2", val: "amine" },
    { label: "–CN", val: "nitrile" },
    { label: "–Cl", val: "chloro" },
    { label: "–Br", val: "bromo" },
    { label: "–NO2", val: "nitro" }
  ];
  document.getElementById("func-buttons").innerHTML = funcBtns
    .map((b) => `<button class="group-btn" id="fb-${(b.val || "none").replace(/\s+/g, "-")}" onclick="setBuilderFunc('${b.val}')">${b.label}</button>`)
    .join("");

  const substBtns = [
    { label: "None", val: "" },
    { label: "Methyl", val: "methyl" },
    { label: "Ethyl", val: "ethyl" },
    { label: "Propyl", val: "propyl" },
    { label: "Chloro", val: "chloro" },
    { label: "Bromo", val: "bromo" },
    { label: "Nitro", val: "nitro" }
  ];
  document.getElementById("subst-buttons").innerHTML = substBtns
    .map((b) => `<button class="group-btn" id="sb-${(b.val || "none").replace(/\s+/g, "-")}" onclick="setBuilderSubst('${b.val}')">${b.label}</button>`)
    .join("");

  renderBuilder();
}

window.setBuilderCarbon = function (val) {
  builderCarbon = val;
  document.querySelectorAll("#carbon-buttons .group-btn").forEach((b) => b.classList.remove("active"));
  document.getElementById("cb-" + val).classList.add("active");
  renderBuilder();
};

window.setBuilderFunc = function (val) {
  builderFunc = val;
  document.querySelectorAll("#func-buttons .group-btn").forEach((b) => b.classList.remove("active"));
  const id = "fb-" + (val || "none").replace(/\s+/g, "-");
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
  renderBuilder();
};

window.setBuilderSubst = function (val) {
  builderSubst = val;
  document.querySelectorAll("#subst-buttons .group-btn").forEach((b) => b.classList.remove("active"));
  const id = "sb-" + (val || "none").replace(/\s+/g, "-");
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
  renderBuilder();
};

window.clearChain = function () {
  builderCarbon = null;
  builderFunc = "";
  builderSubst = "";
  builderViewMode = "bondline";
  document.querySelectorAll(".builder-box .group-btn").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".builder-view-toggle .view-btn").forEach((b) => b.classList.remove("active"));
  const buttons = document.querySelectorAll(".builder-view-toggle .view-btn");
  if (buttons[0]) buttons[0].classList.add("active");
  renderBuilder();
};

window.switchBuilderView = function (mode) {
  builderViewMode = mode;
  document.querySelectorAll(".builder-view-toggle .view-btn").forEach((b) => b.classList.remove("active"));
  const buttons = document.querySelectorAll(".builder-view-toggle .view-btn");
  const map = { bondline: 0, condensed: 1, complete: 2 };
  if (buttons[map[mode]]) buttons[map[mode]].classList.add("active");
  renderBuilder();
};

function buildBuilderData(carbon, func, subst) {
  if (!carbon) return null;

  const root = rootNames[carbon] || `C${carbon}`;

  // SMILES
  let chain = "";
  for (let i = 0; i < carbon; i++) chain += "C";

  let finalSmiles = chain;
  if (subst) {
    let substSmiles = "";
    if (subst === "methyl") substSmiles = "C";
    else if (subst === "ethyl") substSmiles = "CC";
    else if (subst === "propyl") substSmiles = "CCC";
    else if (subst === "chloro") substSmiles = "Cl";
    else if (subst === "bromo") substSmiles = "Br";
    else if (subst === "nitro") substSmiles = "[N+](=O)[O-]";

    if (carbon === 1) {
      finalSmiles = "C(" + substSmiles + ")";
    } else {
      finalSmiles = chain.slice(0, 1) + "(" + substSmiles + ")" + chain.slice(1);
    }
  }

  if (func === "ol") finalSmiles += "O";
  else if (func === "al") finalSmiles += "=O";
  else if (func === "one") {
    if (carbon >= 3) finalSmiles = finalSmiles.slice(0, 1) + "(=O)" + finalSmiles.slice(1);
    else finalSmiles += "=O";
  }
  else if (func === "oic acid") finalSmiles += "(=O)O";
  else if (func === "amine") finalSmiles += "N";
  else if (func === "nitrile") finalSmiles += "#N";
  else if (func === "chloro") finalSmiles += "Cl";
  else if (func === "bromo") finalSmiles += "Br";
  else if (func === "nitro") finalSmiles += "[N+](=O)[O-]";

  // IUPAC
  const subPos = carbon >= 2 ? 2 : 1;
  let prefix = "";
  if (subst) prefix = `${subPos}-${subst}`;

  let suffix = "ane";
  let locant = "";
  if (func === "ol") { suffix = "anol"; locant = "-1-"; }
  else if (func === "al") suffix = "anal";
  else if (func === "one") { suffix = "anone"; locant = "-2-"; }
  else if (func === "oic acid") suffix = "anoic acid";
  else if (func === "amine") { suffix = "anamine"; locant = "-1-"; }
  else if (func === "nitrile") suffix = "anenitrile";
  else if (func === "chloro") { prefix = prefix ? `chloro-${prefix}` : "chloro"; suffix = "ane"; }
  else if (func === "bromo") { prefix = prefix ? `bromo-${prefix}` : "bromo"; suffix = "ane"; }
  else if (func === "nitro") { prefix = prefix ? `nitro-${prefix}` : "nitro"; suffix = "ane"; }

  let iupac;
  if (prefix) {
    if (locant) iupac = `${prefix}-${root}${locant}${suffix}`;
    else iupac = `${prefix}-${root}${suffix}`;
  } else {
    if (locant) iupac = `${root}${locant}${suffix}`;
    else iupac = `${root}${suffix}`;
  }

  // Common Name
  const commonAlkanes = {
    1: "methane", 2: "ethane", 3: "propane", 4: "butane", 5: "pentane",
    6: "hexane", 7: "heptane", 8: "octane", 9: "nonane", 10: "decane"
  };
  let commonName = commonAlkanes[carbon] || `${root}ane`;
  if (func === "ol") commonName = `${root}yl alcohol`;
  else if (func === "al") commonName = `${root}analdehyde`;
  else if (func === "one") commonName = `${root}anone`;
  else if (func === "oic acid") commonName = `${root}anoic acid`;
  else if (func === "amine") commonName = `${root}ylamine`;
  else if (func === "nitrile") commonName = `${root}yl cyanide`;
  if (subst) commonName = `${subst} ${commonName}`;

  // Condensed
  let condensed = "";
  for (let i = 0; i < carbon; i++) {
    condensed += i === 0 ? "CH3" : (i === carbon - 1 ? "CH3" : "CH2");
    if (i < carbon - 1) condensed += "–";
  }
  if (subst) condensed = `${subst}–${condensed}`;
  if (func === "ol") condensed += "–OH";
  else if (func === "al") condensed += "–CHO";
  else if (func === "one") condensed += "–CO–";
  else if (func === "oic acid") condensed += "–COOH";
  else if (func === "amine") condensed += "–NH2";
  else if (func === "nitrile") condensed += "–CN";
  else if (func === "chloro") condensed += "–Cl";
  else if (func === "bromo") condensed += "–Br";
  else if (func === "nitro") condensed += "–NO2";

  // Formula
  let formula = `C${carbon}H${2 * carbon + 2}`;
  if (func === "ol") formula = `C${carbon}H${2 * carbon + 2}O`;
  else if (func === "al" || func === "one") formula = `C${carbon}H${2 * carbon}O`;
  else if (func === "oic acid") formula = `C${carbon}H${2 * carbon}O2`;
  else if (func === "amine") formula = `C${carbon}H${2 * carbon + 3}N`;
  else if (func === "nitrile") formula = `C${carbon}H${2 * carbon - 1}N`;

  return { smiles: finalSmiles, iupac, common: commonName, formula, condensed };
}

function renderBuilder() {
  const chainDiv = document.getElementById("builder-chain");
  const nameDiv = document.getElementById("builder-name");
  const commonDiv = document.getElementById("builder-common-name");
  const formulaDiv = document.getElementById("builder-formula");
  const structDiv = document.getElementById("builder-structure");
  if (!chainDiv) return;

  if (!builderCarbon) {
    chainDiv.innerHTML = "<span style='color:#666'>Carbon chain select karo</span>";
    nameDiv.textContent = "—";
    commonDiv.textContent = "—";
    formulaDiv.textContent = "—";
    structDiv.innerHTML = "<span style='color:#333'>Structure preview</span>";
    return;
  }

  const data = buildBuilderData(builderCarbon, builderFunc, builderSubst);

  const displayItems = [`C${builderCarbon}`];
  if (builderFunc) displayItems.push("–" + (builderFunc === "ol" ? "OH" : builderFunc === "al" ? "CHO" : builderFunc === "one" ? "CO" : builderFunc === "oic acid" ? "COOH" : builderFunc === "amine" ? "NH2" : builderFunc === "nitrile" ? "CN" : builderFunc === "chloro" ? "Cl" : builderFunc === "bromo" ? "Br" : builderFunc === "nitro" ? "NO2" : builderFunc));
  if (builderSubst) displayItems.push("subst: " + builderSubst);

  chainDiv.innerHTML = displayItems.map((d) => `<span class="chain-item">${d}</span>`).join('<span class="chain-arrow">+</span>');
  nameDiv.textContent = data.iupac;
  commonDiv.textContent = data.common;
  formulaDiv.textContent = data.formula;

  if (builderViewMode === "bondline") {
    structDiv.innerHTML = rdkitReady ? drawStructure(data.smiles, 400, 240) : "<span style='color:#333'>RDKit loading...</span>";
  } else if (builderViewMode === "condensed") {
    structDiv.innerHTML = `<div style="font-size:1.2rem; font-weight:bold; color:#111; text-align:center; padding:20px;">${data.condensed}</div>`;
  } else {
    structDiv.innerHTML = `<div style="text-align:center; padding:20px;"><div style="font-size:1.5rem; font-weight:bold; color:#111;">${data.formula}</div><div style="font-size:0.85rem; color:#444; margin-top:8px;">(Complete molecular formula)</div><div style="font-size:0.85rem; color:#444; margin-top:6px;">${data.condensed}</div></div>`;
  }
}

// ----- PYQ -----
window.filterPYQ = function (exam) {
  currentExamFilter = exam;
  document.querySelectorAll(".pyq-filters .filter-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.exam === exam);
  });
  renderPYQs();
};

window.filterPYQYear = function (year) {
  currentYearFilter = year;
  renderPYQs();
};

function renderPYQs() {
  const list = document.getElementById("pyq-list");
  if (!list) return;
  let filtered = allPYQs;
  if (currentExamFilter !== "all") filtered = filtered.filter((q) => q.exam === currentExamFilter);
  if (currentYearFilter !== "all") filtered = filtered.filter((q) => String(q.year) === currentYearFilter);

  if (filtered.length === 0) {
    list.innerHTML = "<p class='error'>Is filter mein koi question nahi hai.</p>";
    return;
  }

  list.innerHTML = filtered
    .map((q) => {
      const optionsHtml = q.options
        .map((opt) => `<button class="pyq-option" onclick="answerPYQ(${q.id}, '${opt.replace(/'/g, "\\'")}')">${opt}</button>`)
        .join("");
      return `
        <div class="pyq-card" id="pyq-${q.id}">
          <div class="pyq-header">
            <span class="pyq-badge">${q.exam}</span>
            <span class="pyq-year">📅 ${q.year}</span>
            <span class="pyq-topic">${q.topic}</span>
          </div>
          <div class="pyq-question">${q.question}</div>
          <div class="pyq-options">${optionsHtml}</div>
          <div class="pyq-solution" id="sol-${q.id}"><strong>Solution:</strong> ${q.solution}</div>
        </div>
      `;
    })
    .join("");
}

window.answerPYQ = function (id, chosen) {
  const q = allPYQs.find((x) => x.id === id);
  if (!q) return;
  const card = document.getElementById("pyq-" + id);
  const options = card.querySelectorAll(".pyq-option");
  options.forEach((b) => {
    b.classList.add("disabled");
    if (b.textContent === q.answer) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== q.answer) b.classList.add("wrong");
  });
  document.getElementById("sol-" + id).classList.add("show");
};

// ----- PYQ PRACTICE -----
window.startPYQPractice = function () {
  if (allPYQs.length < 10) return;
  practiceQuestions = [...allPYQs].sort(() => Math.random() - 0.5).slice(0, 10);
  practiceIndex = 0;
  practiceScore = 0;
  practiceTimeLeft = 900;
  practiceActive = true;

  document.querySelector(".pyq-filters").style.display = "none";
  document.querySelector(".pyq-year-filter").style.display = "none";
  document.querySelector(".pyq-practice-box").style.display = "none";

  const list = document.getElementById("pyq-list");
  list.innerHTML = `
    <div class="practice-header">
      <span>Question <strong id="practice-qnum">1</strong> / 10</span>
      <span>Score: <strong id="practice-score">0</strong></span>
      <span>⏱ <strong id="practice-timer">15:00</strong></span>
      <button class="practice-exit-btn" onclick="exitPYQPractice()">Exit</button>
    </div>
    <div id="practice-question-area"></div>
  `;

  clearInterval(practiceTimer);
  practiceTimer = setInterval(() => {
    practiceTimeLeft--;
    const m = Math.floor(practiceTimeLeft / 60);
    const s = practiceTimeLeft % 60;
    document.getElementById("practice-timer").textContent =
      String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    if (practiceTimeLeft <= 0) {
      clearInterval(practiceTimer);
      endPYQPractice();
    }
  }, 1000);

  renderPracticeQuestion();
};

window.exitPYQPractice = function () {
  clearInterval(practiceTimer);
  practiceActive = false;
  document.querySelector(".pyq-filters").style.display = "flex";
  document.querySelector(".pyq-year-filter").style.display = "block";
  document.querySelector(".pyq-practice-box").style.display = "block";
  renderPYQs();
};

function renderPracticeQuestion() {
  const area = document.getElementById("practice-question-area");
  if (!area || practiceIndex >= practiceQuestions.length) {
    endPYQPractice();
    return;
  }
  const q = practiceQuestions[practiceIndex];
  document.getElementById("practice-qnum").textContent = practiceIndex + 1;
  document.getElementById("practice-score").textContent = practiceScore;

  area.innerHTML = `
    <div class="pyq-card">
      <div class="pyq-header">
        <span class="pyq-badge">${q.exam}</span>
        <span class="pyq-year">📅 ${q.year}</span>
        <span class="pyq-topic">${q.topic}</span>
      </div>
      <div class="pyq-question">${q.question}</div>
      <div class="pyq-options">
        ${q.options.map((opt) => `<button class="pyq-option" onclick="answerPracticeQuestion('${opt.replace(/'/g, "\\'")}')">${opt}</button>`).join("")}
      </div>
      <div class="pyq-solution" id="practice-sol"><strong>Solution:</strong> ${q.solution}</div>
    </div>
  `;
}

window.answerPracticeQuestion = function (chosen) {
  if (!practiceActive) return;
  const q = practiceQuestions[practiceIndex];
  const card = document.querySelector("#practice-question-area .pyq-card");
  const options = card.querySelectorAll(".pyq-option");
  options.forEach((b) => {
    b.classList.add("disabled");
    if (b.textContent === q.answer) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== q.answer) b.classList.add("wrong");
  });
  document.getElementById("practice-sol").classList.add("show");

  if (chosen === q.answer) practiceScore += 4;
  else practiceScore = Math.max(0, practiceScore - 1);

  document.getElementById("practice-score").textContent = practiceScore;

  setTimeout(() => {
    practiceIndex++;
    if (practiceIndex >= practiceQuestions.length) endPYQPractice();
    else renderPracticeQuestion();
  }, 1500);
};

function endPYQPractice() {
  clearInterval(practiceTimer);
  practiceActive = false;
  const list = document.getElementById("pyq-list");
  const attempted = practiceIndex;
  const maxScore = practiceQuestions.length * 4;
  list.innerHTML = `
    <div class="practice-result">
      <h2>🎯 Practice Complete!</h2>
      <div class="big-score">${practiceScore} / ${maxScore}</div>
      <p>Attempted: ${attempted} / ${practiceQuestions.length} questions</p>
      <button class="practice-btn" onclick="exitPYQPractice()">Back to PYQs</button>
    </div>
  `;
}

// ----- FEEDBACK -----
window.submitFeedback = function () {
  const name = document.getElementById("fb-name").value.trim() || "Anonymous";
  const category = document.getElementById("fb-category").value;
  const message = document.getElementById("fb-message").value.trim();
  if (!message) { alert("Kripya apna suggestion likho!"); return; }
  const newFeedback = { id: Date.now(), name, category, message, time: new Date().toLocaleString() };
  feedbacks.unshift(newFeedback);
  localStorage.setItem(userKey("feedbacks"), JSON.stringify(feedbacks));
  document.getElementById("fb-name").value = "";
  document.getElementById("fb-message").value = "";
  document.getElementById("fb-category").value = "New Feature";
  renderFeedbacks();
  alert("✅ Feedback submit ho gaya! Dhanyavaad!");
};

window.renderFeedbacks = function () {
  const list = document.getElementById("feedback-list");
  const count = document.getElementById("fb-count");
  if (count) count.textContent = feedbacks.length;
  if (!list) return;
  if (feedbacks.length === 0) {
    list.innerHTML = "<p class='feedback-empty'>Abhi tak koi feedback nahi aaya. Pehla suggestion tum do! 🚀</p>";
    return;
  }
  list.innerHTML = feedbacks.map((f) => `
    <div class="feedback-item">
      <button class="feedback-item-delete" onclick="deleteFeedback(${f.id})" title="Delete">✕</button>
      <div class="feedback-item-header">
        <span class="feedback-item-name">${escapeHtml(f.name)}</span>
        <span class="feedback-item-cat">${escapeHtml(f.category)}</span>
        <span class="feedback-item-time">${f.time}</span>
      </div>
      <div class="feedback-item-msg">${escapeHtml(f.message)}</div>
    </div>
  `).join("");
};

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

window.deleteFeedback = function (id) {
  feedbacks = feedbacks.filter((f) => f.id !== id);
  localStorage.setItem(userKey("feedbacks"), JSON.stringify(feedbacks));
  renderFeedbacks();
};

window.clearAllFeedback = function () {
  if (feedbacks.length === 0) return;
  if (!confirm("Saare feedbacks delete karne hain?")) return;
  feedbacks = [];
  localStorage.setItem(userKey("feedbacks"), "[]");
  renderFeedbacks();
};

window.downloadFeedback = function () {
  if (feedbacks.length === 0) { alert("Koi feedback nahi hai download karne ke liye."); return; }
  const dataStr = JSON.stringify(feedbacks, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chemorbit-feedback-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  URL.revokeObjectURL(url);
};

// ----- NAV -----
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const section = btn.dataset.section;
    document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
    document.getElementById("section-" + section).classList.add("active");
    if (section === "game" && rdkitReady) startGame();
    if (section === "saved") renderSaved();
    if (section === "builder") renderBuilder();
    if (section === "pyqs") {
      if (allPYQs.length === 0) loadPYQs();
      else renderPYQs();
    }
    if (section === "levelquiz") {
      if (allCompounds.length > 0) renderLevelGrid();
    }
    if (section === "feedback") renderFeedbacks();
  });
});

document.getElementById("filters").addEventListener("click", (e) => {
  if (!e.target.classList.contains("filter-btn")) return;
  document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
  e.target.classList.add("active");
  currentCategory = e.target.dataset.cat;
  if (rdkitReady) renderCards();
});

initRDKit();
