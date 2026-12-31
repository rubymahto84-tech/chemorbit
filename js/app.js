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
let gameStats = { correct: 0, total: 0 };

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

// ===== TOAST =====
window.showToast = function (message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3000);
};

// ===== FIRESTORE SYNC =====
async function syncToFirestore(key, value) {
  try {
    const user = window.firebaseAuth && window.firebaseAuth.currentUser;
    if (!user) return;
    await window.firebaseSetDoc(
      window.firebaseDoc(window.firebaseDb, "users", user.uid),
      { [key]: value },
      { merge: true }
    );
  } catch (e) {
    console.warn("Firestore sync failed:", e);
  }
}

async function loadFromFirestore() {
  try {
    const user = window.firebaseAuth && window.firebaseAuth.currentUser;
    if (!user) return;
    const snap = await window.firebaseGetDoc(window.firebaseDoc(window.firebaseDb, "users", user.uid));
    if (snap.exists()) {
      const data = snap.data();
      if (data.savedCompounds) savedIds = data.savedCompounds;
      if (data.highScore) highScore = data.highScore;
      if (data.unlockedLevels) unlockedLevels = data.unlockedLevels;
      if (data.feedbacks) feedbacks = data.feedbacks;
      if (data.quizAttempts) {
        localStorage.setItem(userKey("quizAttempts"), JSON.stringify(data.quizAttempts));
      }
      localStorage.setItem(userKey("savedCompounds"), JSON.stringify(savedIds));
      localStorage.setItem(userKey("highScore"), highScore);
      localStorage.setItem(userKey("unlockedLevels"), JSON.stringify(unlockedLevels));
      localStorage.setItem(userKey("feedbacks"), JSON.stringify(feedbacks));
    }
  } catch (e) {
    console.warn("Firestore load failed:", e);
  }
}

// ===== PERFORMANCE TRACKING =====
function getAttempts() {
  return JSON.parse(localStorage.getItem(userKey("quizAttempts")) || "[]");
}

function saveAttempt(type, scoreVal, total, category, accuracy) {
  const attempts = getAttempts();
  attempts.unshift({
    id: Date.now(),
    type: type,
    score: scoreVal,
    total: total,
    category: category || "mixed",
    accuracy: accuracy,
    date: new Date().toLocaleString(),
    timestamp: Date.now()
  });
  if (attempts.length > 50) attempts.length = 50;
  localStorage.setItem(userKey("quizAttempts"), JSON.stringify(attempts));
  syncToFirestore("quizAttempts", attempts);
}

function renderPerformance() {
  const attempts = getAttempts();
  const totalAttemptsEl = document.getElementById("perf-total-attempts");
  if (!totalAttemptsEl) return;

  totalAttemptsEl.textContent = attempts.length;

  if (attempts.length === 0) {
    document.getElementById("perf-best-score").textContent = "0";
    document.getElementById("perf-avg-score").textContent = "0";
    document.getElementById("perf-accuracy").textContent = "0%";
    document.getElementById("perf-chart").innerHTML = "<p class='perf-empty'>No attempts yet. Play a quiz to see your progress!</p>";
    document.getElementById("perf-category-breakdown").innerHTML = "<p class='perf-empty'>No data yet.</p>";
    document.getElementById("perf-history-list").innerHTML = "<p class='perf-empty'>No quiz attempts recorded.</p>";
    return;
  }

  const best = Math.max(...attempts.map(a => a.score));
  const avg = Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length);
  const avgAcc = Math.round(attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length);

  document.getElementById("perf-best-score").textContent = best;
  document.getElementById("perf-avg-score").textContent = avg;
  document.getElementById("perf-accuracy").textContent = avgAcc + "%";

  const recent = attempts.slice(0, 10).reverse();
  const maxScore = Math.max(...recent.map(a => a.score), 1);
  document.getElementById("perf-chart").innerHTML = recent.map((a, i) => {
    const heightPct = Math.max(8, (a.score / maxScore) * 100);
    return `
      <div class="perf-bar-wrap">
        <span class="perf-bar-value">${a.score}</span>
        <div class="perf-bar" style="height: ${heightPct * 1.2}px;"></div>
        <span class="perf-bar-label">#${recent.length - i}</span>
      </div>
    `;
  }).join("");

  const catMap = {};
  attempts.forEach(a => {
    const cat = a.category || "mixed";
    if (!catMap[cat]) catMap[cat] = { total: 0, max: 0, count: 0 };
    catMap[cat].total += a.score;
    catMap[cat].max += a.total;
    catMap[cat].count += 1;
  });
  const catEntries = Object.entries(catMap).sort((a, b) => b[1].count - a[1].count);
  document.getElementById("perf-category-breakdown").innerHTML = catEntries.map(([cat, data]) => {
    const pct = data.max > 0 ? Math.round((data.total / data.max) * 100) : 0;
    return `
      <div class="perf-category-item">
        <span class="perf-category-name">${cat}</span>
        <div class="perf-category-bar"><div class="perf-category-fill" style="width: ${pct}%"></div></div>
        <span class="perf-category-score">${pct}% (${data.count}x)</span>
      </div>
    `;
  }).join("");

  document.getElementById("perf-history-list").innerHTML = attempts.slice(0, 20).map(a => `
    <div class="perf-history-item">
      <span class="perf-history-type">${a.type}</span>
      <span class="perf-history-date">${a.date}</span>
      <span class="perf-history-score">${a.score} / ${a.total}</span>
      <span class="perf-history-acc">${a.accuracy}%</span>
    </div>
  `).join("");
}

// ===== USER DATA =====
window.reloadUserData = async function () {
  if (typeof getCurrentUser === "function" && !getCurrentUser()) return;
  await loadFromFirestore();
  savedIds = JSON.parse(localStorage.getItem(userKey("savedCompounds")) || "[]");
  highScore = Number(localStorage.getItem(userKey("highScore")) || 0);
  unlockedLevels = JSON.parse(localStorage.getItem(userKey("unlockedLevels")) || '{"class11":1,"class12":1,"jee":1,"neet":1}');
  feedbacks = JSON.parse(localStorage.getItem(userKey("feedbacks")) || "[]");
  updateHighScoreDisplay();
  renderFeedbacks();
  renderPerformance();
  updateGreeting();
  loadUserTheme();
  if (rdkitReady) {
    renderCards();
    renderSaved();
    renderLevelGrid();
  }
};
  // Reload daily challenge data from Firestore (optional)
  const dailyData = localStorage.getItem(userKey("dailyChallenge"));
  if (!dailyData) {
    // Default
    localStorage.setItem(userKey("dailyChallenge"), '{"date":"","streak":0,"lastCompleted":""}');
  }

// ===== GREETING & SECTION SWITCH =====
function updateGreeting() {
  const name = (typeof getCurrentUser === "function" && getCurrentUser()) ? getCurrentUser() : "Student";
  const hour = new Date().getHours();
  let greeting = "Good evening";
  if (hour < 12) greeting = "Good morning";
  else if (hour < 17) greeting = "Good afternoon";
  const g = document.getElementById("greeting-text");
  if (g) g.textContent = `${greeting}, ${name}!`;

  const miniName = document.getElementById("current-user-name-mini");
  const miniHandle = document.getElementById("current-user-handle-mini");
  if (miniName) miniName.textContent = name.charAt(0).toUpperCase() + name.slice(1);
  if (miniHandle) miniHandle.textContent = "@" + name;
  const avatar = document.getElementById("user-avatar-mini");
  if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
}

window.switchSection = function (sec) {
  document.querySelectorAll(".side-btn, .mob-btn").forEach(b => b.classList.toggle("active", b.dataset.section === sec));
  document.querySelectorAll(".section").forEach(s => s.classList.toggle("active", s.id === "section-" + sec));

  const activeMob = document.querySelector(".mob-btn.active");
  if (activeMob && activeMob.scrollIntoView) {
    activeMob.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }

  if (sec === "game" && rdkitReady) startGame();
  if (sec === "saved") renderSaved();
  if (sec === "builder") renderBuilder();
  if (sec === "performance") renderPerformance();
  if (sec === "pyqs") { if (allPYQs.length === 0) loadPYQs(); else renderPYQs(); }
  if (sec === "levelquiz" && allCompounds.length > 0) renderLevelGrid();
  if (sec === "feedback") renderFeedbacks();
  if (sec === "daily") {
  if (allCompounds.length > 0) renderDailyChallenge();
  }
  if (sec === "flashcards") {
  if (allCompounds.length > 0) {
  if (flashcardDeck.length === 0) initFlashcards();
      else renderFlashcard();
    }
  }
  if (sec === "leaderboard") {
    renderLeaderboard();
  }
  if (sec === "teacher") {
    renderTeacherView();
  }
};

// ===== RDKIT & LOAD =====
async function initRDKit() {
  const status = document.getElementById("status");
  if (status) status.textContent = "Loading chemistry engine...";
  try {
    if (typeof initRDKitModule === "undefined") throw new Error("RDKit script not loaded.");
    const RDKit = await initRDKitModule({ locateFile: () => "https://unpkg.com/@rdkit/rdkit/dist/RDKit_minimal.wasm" });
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
    renderPerformance();
    updateGreeting();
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
    if (status) status.textContent = "Compounds data load failed: " + err.message;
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
    if (list) list.innerHTML = "<p class='error'>PYQs load failed: " + err.message + "</p>";
  }
}

function drawStructure(smiles, width = 300, height = 160) {
  try {
    const mol = window.RDKit.get_mol(smiles);
    if (!mol) return "<p style='color:#333'>Structure not generated</p>";
    const svg = mol.get_svg(width, height);
    mol.delete();
    return svg;
  } catch (err) {
    return "<p style='color:#333'>Error: " + err.message + "</p>";
  }
}

// ===== SAVE =====
window.toggleSave = function (iupac) {
  const idx = savedIds.indexOf(iupac);
  if (idx >= 0) savedIds.splice(idx, 1);
  else savedIds.push(iupac);
  localStorage.setItem(userKey("savedCompounds"), JSON.stringify(savedIds));
  syncToFirestore("savedCompounds", savedIds);
  renderCards();
  renderSaved();
};

// ===== RENDER CARDS =====
function renderCards() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  let filtered = currentCategory === "all" ? allCompounds : allCompounds.filter((c) => c.category === currentCategory);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter((c) =>
      c.iupac.toLowerCase().includes(q) ||
      c.common.toLowerCase().includes(q) ||
      c.basic.toLowerCase().includes(q) ||
      (c.formula && c.formula.toLowerCase().includes(q))
    );
  }
  const countEl = document.getElementById("results-count");
  if (countEl) countEl.textContent = `${filtered.length} compound${filtered.length === 1 ? "" : "s"} found`;

  if (filtered.length === 0) {
    grid.innerHTML = "<p class='error'>No compounds found.</p>";
    return;
  }
  grid.innerHTML = filtered.map((c, idx) => {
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
  }).join("");
}

function renderSaved() {
  const savedGrid = document.getElementById("saved-grid");
  if (!savedGrid) return;
  const savedCompounds = allCompounds.filter((c) => savedIds.includes(c.iupac));
  if (savedCompounds.length === 0) {
    savedGrid.innerHTML = "<p class='error'>No saved compounds yet. Click ⭐ on any compound in Explorer.</p>";
    return;
  }
  savedGrid.innerHTML = savedCompounds.map((c, idx) => {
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
  }).join("");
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

// ===== MODAL =====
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
  if (modalView === "bondline") structHtml = rdkitReady ? drawStructure(c.smiles, 420, 240) : "<span style='color:#333'>Loading...</span>";
  else if (modalView === "condensed") structHtml = `<div style="font-size:1.3rem; font-weight:bold; color:#111; text-align:center; padding:16px;">${c.condensed}</div>`;
  else structHtml = `<div style="text-align:center; padding:16px;"><div style="font-size:1.5rem; font-weight:bold; color:#111;">${c.formula}</div><div style="font-size:0.85rem; color:#444; margin-top:8px;">(Complete molecular formula)</div></div>`;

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
      <div class="modal-info-card"><span class="modal-info-label">Type</span><span class="modal-info-value">${c.basic}</span></div>
      <div class="modal-info-card"><span class="modal-info-label">Formula</span><span class="modal-info-value">${c.formula || "—"}</span></div>
      <div class="modal-info-card"><span class="modal-info-label">Molar Mass</span><span class="modal-info-value">${c.molarMass || "—"}</span></div>
    </div>
    <div class="modal-section">
      <div class="modal-section-label">🌍 Daily Life / Uses</div>
      <div class="modal-section-text">${c.uses || "Details coming soon."}</div>
    </div>
    <div class="modal-section exam">
      <div class="modal-section-label">🎯 Exam Point (JEE/NEET)</div>
      <div class="modal-section-text">${c.examPoint || "Exam point coming soon."}</div>
    </div>
    <div class="modal-actions">
      <button class="modal-save-btn ${isSaved ? "saved" : ""}" onclick="toggleSave('${iupacEsc}'); renderCompoundModal();">${isSaved ? "⭐ Saved (Remove)" : "⭐ Save for Revision"}</button>
      <button class="modal-close-full" onclick="closeCompoundModal()">Close</button>
    </div>
  `;
}

// ===== LEVEL QUIZ =====
window.selectLevelCategory = function (cat) {
  currentLevelCategory = cat;
  document.querySelectorAll("#level-category-selector .filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.lcat === cat));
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
  grid.innerHTML = levelMeta.map((l) => {
    const isLocked = l.level > unlocked;
    return `
      <div class="level-card ${isLocked ? "locked" : ""}" onclick="${isLocked ? "" : `startLevelQuiz(${l.level})`}">
        <div class="level-badge">Level ${l.level}</div>
        <div class="level-title">${l.title}</div>
        <div class="level-desc">${l.desc}</div>
        <div class="level-status ${isLocked ? "locked-text" : ""}">${isLocked ? "🔒 Complete previous level" : "▶ Play Now"}</div>
      </div>
    `;
  }).join("");
}

window.startLevelQuiz = function (level) {
  const pool = allCompounds.filter((c) => c.category === currentLevelCategory);
  if (pool.length < 5) { showToast("Not enough compounds in this category.", "error"); return; }
  let selected = pool;
  if (level === 1) { const f = pool.filter((c) => ["alkane", "alkene", "alkyne"].includes(c.basic)); if (f.length >= 5) selected = f; }
  else if (level === 2) { const f = pool.filter((c) => ["alcohol", "aldehyde", "ketone", "amine"].includes(c.basic)); if (f.length >= 5) selected = f; }
  else if (level === 3) { const f = pool.filter((c) => ["ester", "carboxylic acid", "aromatic", "aromatic alcohol"].includes(c.basic)); if (f.length >= 5) selected = f; }
  levelQuizQuestions = [...selected].sort(() => Math.random() - 0.5).slice(0, 5);
  levelQuizIndex = 0; levelQuizScore = 0; levelQuizActive = true;
  document.getElementById("level-grid").style.display = "none";
  document.getElementById("level-category-selector").style.display = "none";
  document.querySelector("#section-levelquiz .section-title").style.display = "none";
  const area = document.getElementById("level-quiz-area");
  area.style.display = "block";
  area.innerHTML = `<div class="level-quiz-header"><h3>${currentLevelCategory.toUpperCase()} — Level ${level}</h3><button class="level-quiz-exit" onclick="exitLevelQuiz()">Exit</button></div><div class="level-quiz-box" id="level-quiz-box"></div>`;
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
  if (levelQuizIndex >= levelQuizQuestions.length) { endLevelQuiz(level); return; }
  const q = levelQuizQuestions[levelQuizIndex];
  const wrongs = allCompounds.filter((c) => c.iupac !== q.iupac).sort(() => Math.random() - 0.5).slice(0, 3).map((c) => c.iupac);
  const options = [q.iupac, ...wrongs].sort(() => Math.random() - 0.5);
  box.innerHTML = `
    <div class="level-quiz-progress">Question ${levelQuizIndex + 1} / ${levelQuizQuestions.length}</div>
    <div class="structure-box" style="min-height:200px;">${drawStructure(q.smiles, 350, 200)}</div>
    <div class="level-quiz-question">What is the IUPAC name of this compound?</div>
    <div class="level-quiz-options">${options.map((opt) => `<button class="level-quiz-option" onclick="answerLevelQuiz('${opt.replace(/'/g, "\\'")}', '${q.iupac.replace(/'/g, "\\'")}', ${level})">${opt}</button>`).join("")}</div>
    <div class="level-quiz-feedback" id="level-feedback"></div>
  `;
}

window.answerLevelQuiz = function (chosen, correct, level) {
  if (!levelQuizActive) return;
  const feedback = document.getElementById("level-feedback");
  document.querySelectorAll(".level-quiz-option").forEach((b) => {
    b.disabled = true;
    if (b.textContent === correct) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== correct) b.classList.add("wrong");
  });
  if (chosen === correct) { levelQuizScore += 1; feedback.textContent = "✅ Correct!"; feedback.style.color = "#00e6a0"; }
  else { feedback.textContent = "❌ Wrong! Correct answer: " + correct; feedback.style.color = "#ff4d6d"; }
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
  const accuracy = Math.round((levelQuizScore / maxScore) * 100);
  saveAttempt("Level Quiz", levelQuizScore, maxScore, currentLevelCategory, accuracy);

  if (passed) {
    const currentUnlocked = unlockedLevels[currentLevelCategory] || 1;
    if (level >= currentUnlocked && level < 4) {
      unlockedLevels[currentLevelCategory] = level + 1;
      localStorage.setItem(userKey("unlockedLevels"), JSON.stringify(unlockedLevels));
      syncToFirestore("unlockedLevels", unlockedLevels);
    }
  }
  box.innerHTML = `<div class="level-result"><h2>${passed ? "🎉 Level Complete!" : "😅 Try Again"}</h2><div class="big-score">${levelQuizScore} / ${maxScore}</div><p>${passed ? "Next level unlocked!" : "Score 60% or more to unlock next level."}</p><div class="level-result-btns"><button class="practice-btn" onclick="exitLevelQuiz()">Back to Levels</button></div></div>`;
}

// ===== GAME =====
window.switchGameMode = function (mode) {
  gameMode = mode;
  gameStats = { correct: 0, total: 0 };
  document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  startGame();
};

function updateHighScoreDisplay() {
  const el = document.getElementById("highscore");
  if (el) el.textContent = highScore;
}

function startGame() {
  score = 0; streak = 0; isAnswering = false;
  gameStats = { correct: 0, total: 0 };
  clearInterval(timerInterval);
  document.getElementById("score").textContent = "0";
  document.getElementById("streak").textContent = "0";
  document.getElementById("game-feedback").textContent = "";
  const timerDisplay = document.getElementById("timer-display");
  if (gameMode === "timed") {
    timeLeft = 60; timerDisplay.style.display = "inline";
    document.getElementById("timer").textContent = timeLeft;
    timerInterval = setInterval(() => {
      timeLeft--; document.getElementById("timer").textContent = timeLeft;
      if (timeLeft <= 0) { clearInterval(timerInterval); endTimedGame(); }
    }, 1000);
  } else timerDisplay.style.display = "none";
  nextQuestion();
}

function endTimedGame() {
  document.getElementById("game-feedback").textContent = `⏱ Time up! Final Score: ${score}`;
  document.getElementById("game-feedback").style.color = "#ffc857";
  document.getElementById("game-options").innerHTML = "";
  if (gameStats.total > 0) {
    const acc = Math.round((gameStats.correct / gameStats.total) * 100);
    saveAttempt("Timed Game", score, gameStats.total * 10, "mixed", acc);
    gameStats = { correct: 0, total: 0 };
  }
}

function nextQuestion() {
  if (!rdkitReady || allCompounds.length < 4 || isAnswering) return;
  if (gameMode === "timed" && timeLeft <= 0) return;
  const idx = Math.floor(Math.random() * allCompounds.length);
  currentQuestion = allCompounds[idx];
  document.getElementById("game-structure").innerHTML = drawStructure(currentQuestion.smiles, 400, 220);
  if (gameMode === "name" || gameMode === "timed") {
    document.getElementById("game-question").textContent = "What is the IUPAC name of this compound?";
    const wrongs = allCompounds.filter((c) => c.iupac !== currentQuestion.iupac).sort(() => Math.random() - 0.5).slice(0, 3).map((c) => c.iupac);
    const options = [currentQuestion.iupac, ...wrongs].sort(() => Math.random() - 0.5);
    document.getElementById("game-options").innerHTML = options.map((opt) => `<button class="game-option" onclick="answerQuestion('${opt.replace(/'/g, "\\'")}', '${currentQuestion.iupac.replace(/'/g, "\\'")}')">${opt}</button>`).join("");
  } else {
    document.getElementById("game-question").textContent = "Which functional group / type is present?";
    const allTypes = [...new Set(allCompounds.map((c) => c.basic))];
    const wrongs = allTypes.filter((t) => t !== currentQuestion.basic).sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [currentQuestion.basic, ...wrongs].sort(() => Math.random() - 0.5);
    document.getElementById("game-options").innerHTML = options.map((opt) => `<button class="game-option" onclick="answerQuestion('${opt.replace(/'/g, "\\'")}', '${currentQuestion.basic.replace(/'/g, "\\'")}')">${opt}</button>`).join("");
  }
  document.getElementById("game-feedback").textContent = "";
}

window.answerQuestion = function (chosen, correct) {
  if (isAnswering) return;
  isAnswering = true;
  gameStats.total++;
  document.querySelectorAll(".game-option").forEach((b) => {
    b.disabled = true;
    if (b.textContent === correct) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== correct) b.classList.add("wrong");
  });
  const feedback = document.getElementById("game-feedback");
  if (chosen === correct) {
    gameStats.correct++;
    score += 10; streak += 1;
    feedback.textContent = "✅ Correct! +10 points";
    feedback.style.color = "#00e6a0";
  } else {
    streak = 0;
    if (gameMode === "timed") score = Math.max(0, score - 5);
    feedback.textContent = "❌ Wrong! Correct answer: " + correct;
    feedback.style.color = "#ff4d6d";
  }
  document.getElementById("score").textContent = score;
  document.getElementById("streak").textContent = streak;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(userKey("highScore"), highScore);
    updateHighScoreDisplay();
    syncToFirestore("highScore", highScore);
  }
  setTimeout(() => { isAnswering = false; if (gameMode !== "timed" || timeLeft > 0) nextQuestion(); }, 1000);
};

// ===== SERIES =====
function initSeriesSection() {
  const seriesList = document.getElementById("series-list");
  if (seriesList) seriesList.innerHTML = seriesData.map((s) => `<div class="series-item"><div class="name">${s.name}</div><div class="formula">${s.formula}</div><div class="formula" style="margin-top:4px; font-size:0.75rem;">${s.example}</div></div>`).join("");
  const substList = document.getElementById("substituent-list");
  if (substList) substList.innerHTML = substituentData.map((s) => `<div class="series-item"><div class="name">${s.name}</div><div class="formula">${s.formula}</div><div class="formula" style="margin-top:4px; font-size:0.75rem;">Prefix: ${s.prefix}</div></div>`).join("");
}

// ===== BUILDER =====
function initBuilder() {
  document.getElementById("carbon-buttons").innerHTML = Array.from({ length: 20 }, (_, i) => `<button class="group-btn" id="cb-${i + 1}" onclick="setBuilderCarbon(${i + 1})">C${i + 1}</button>`).join("");
  const funcBtns = [{ label: "None", val: "" }, { label: "–OH", val: "ol" }, { label: "–CHO", val: "al" }, { label: "–CO–", val: "one" }, { label: "–COOH", val: "oic acid" }, { label: "–NH2", val: "amine" }, { label: "–CN", val: "nitrile" }, { label: "–Cl", val: "chloro" }, { label: "–Br", val: "bromo" }, { label: "–NO2", val: "nitro" }];
  document.getElementById("func-buttons").innerHTML = funcBtns.map((b) => `<button class="group-btn" id="fb-${(b.val || "none").replace(/\s+/g, "-")}" onclick="setBuilderFunc('${b.val}')">${b.label}</button>`).join("");
  const substBtns = [{ label: "None", val: "" }, { label: "Methyl", val: "methyl" }, { label: "Ethyl", val: "ethyl" }, { label: "Propyl", val: "propyl" }, { label: "Chloro", val: "chloro" }, { label: "Bromo", val: "bromo" }, { label: "Nitro", val: "nitro" }];
  document.getElementById("subst-buttons").innerHTML = substBtns.map((b) => `<button class="group-btn" id="sb-${(b.val || "none").replace(/\s+/g, "-")}" onclick="setBuilderSubst('${b.val}')">${b.label}</button>`).join("");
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
  const el = document.getElementById("fb-" + (val || "none").replace(/\s+/g, "-"));
  if (el) el.classList.add("active");
  renderBuilder();
};

window.setBuilderSubst = function (val) {
  builderSubst = val;
  document.querySelectorAll("#subst-buttons .group-btn").forEach((b) => b.classList.remove("active"));
  const el = document.getElementById("sb-" + (val || "none").replace(/\s+/g, "-"));
  if (el) el.classList.add("active");
  renderBuilder();
};

window.clearChain = function () {
  builderCarbon = null; builderFunc = ""; builderSubst = ""; builderViewMode = "bondline";
  document.querySelectorAll(".builder-box .group-btn").forEach((b) => b.classList.remove("active"));
  const buttons = document.querySelectorAll(".builder-view-toggle .view-btn");
  buttons.forEach((b) => b.classList.remove("active"));
  if (buttons[0]) buttons[0].classList.add("active");
  renderBuilder();
};

window.switchBuilderView = function (mode) {
  builderViewMode = mode;
  const buttons = document.querySelectorAll(".builder-view-toggle .view-btn");
  buttons.forEach((b) => b.classList.remove("active"));
  const map = { bondline: 0, condensed: 1, complete: 2 };
  if (buttons[map[mode]]) buttons[map[mode]].classList.add("active");
  renderBuilder();
};

function buildBuilderData(carbon, func, subst) {
  if (!carbon) return null;
  const root = rootNames[carbon] || `C${carbon}`;
  let chain = "C".repeat(carbon);
  let finalSmiles = chain;
  if (subst) {
    let substSmiles = subst === "methyl" ? "C" : subst === "ethyl" ? "CC" : subst === "propyl" ? "CCC" : subst === "chloro" ? "Cl" : subst === "bromo" ? "Br" : "[N+](=O)[O-]";
    finalSmiles = carbon === 1 ? `C(${substSmiles})` : chain.slice(0, 1) + "(" + substSmiles + ")" + chain.slice(1);
  }
  if (func === "ol") finalSmiles += "O";
  else if (func === "al") finalSmiles += "=O";
  else if (func === "one") finalSmiles = carbon >= 3 ? finalSmiles.slice(0, 1) + "(=O)" + finalSmiles.slice(1) : finalSmiles + "=O";
  else if (func === "oic acid") finalSmiles += "(=O)O";
  else if (func === "amine") finalSmiles += "N";
  else if (func === "nitrile") finalSmiles += "#N";
  else if (func === "chloro") finalSmiles += "Cl";
  else if (func === "bromo") finalSmiles += "Br";
  else if (func === "nitro") finalSmiles += "[N+](=O)[O-]";

  const subPos = carbon >= 2 ? 2 : 1;
  let prefix = subst ? `${subPos}-${subst}` : "";
  let suffix = "ane", locant = "";
  if (func === "ol") { suffix = "anol"; locant = "-1-"; }
  else if (func === "al") suffix = "anal";
  else if (func === "one") { suffix = "anone"; locant = "-2-"; }
  else if (func === "oic acid") suffix = "anoic acid";
  else if (func === "amine") { suffix = "anamine"; locant = "-1-"; }
  else if (func === "nitrile") suffix = "anenitrile";
  else if (func === "chloro") { prefix = prefix ? `chloro-${prefix}` : "chloro"; }
  else if (func === "bromo") { prefix = prefix ? `bromo-${prefix}` : "bromo"; }
  else if (func === "nitro") { prefix = prefix ? `nitro-${prefix}` : "nitro"; }

  const iupac = prefix ? (locant ? `${prefix}-${root}${locant}${suffix}` : `${prefix}-${root}${suffix}`) : (locant ? `${root}${locant}${suffix}` : `${root}${suffix}`);

  const commonAlkanes = { 1: "methane", 2: "ethane", 3: "propane", 4: "butane", 5: "pentane", 6: "hexane", 7: "heptane", 8: "octane", 9: "nonane", 10: "decane" };
  let commonName = commonAlkanes[carbon] || `${root}ane`;
  if (func === "ol") commonName = `${root}yl alcohol`;
  else if (func === "al") commonName = `${root}analdehyde`;
  else if (func === "one") commonName = `${root}anone`;
  else if (func === "oic acid") commonName = `${root}anoic acid`;
  else if (func === "amine") commonName = `${root}ylamine`;
  else if (func === "nitrile") commonName = `${root}yl cyanide`;
  if (subst) commonName = `${subst} ${commonName}`;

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
    chainDiv.innerHTML = "<span style='color:#666'>Select a carbon chain</span>";
    nameDiv.textContent = "—"; commonDiv.textContent = "—"; formulaDiv.textContent = "—";
    structDiv.innerHTML = "<span style='color:#333'>Structure preview</span>";
    return;
  }
  const data = buildBuilderData(builderCarbon, builderFunc, builderSubst);
  const displayItems = [`C${builderCarbon}`];
  if (builderFunc) displayItems.push("–" + builderFunc);
  if (builderSubst) displayItems.push("subst: " + builderSubst);
  chainDiv.innerHTML = displayItems.map((d) => `<span class="chain-item">${d}</span>`).join('<span class="chain-arrow">+</span>');
  nameDiv.textContent = data.iupac;
  commonDiv.textContent = data.common;
  formulaDiv.textContent = data.formula;

  if (builderViewMode === "bondline") structDiv.innerHTML = rdkitReady ? drawStructure(data.smiles, 400, 240) : "<span style='color:#333'>RDKit loading...</span>";
  else if (builderViewMode === "condensed") structDiv.innerHTML = `<div style="font-size:1.2rem; font-weight:bold; color:#111; text-align:center; padding:20px;">${data.condensed}</div>`;
  else structDiv.innerHTML = `<div style="text-align:center; padding:20px;"><div style="font-size:1.5rem; font-weight:bold; color:#111;">${data.formula}</div><div style="font-size:0.85rem; color:#444; margin-top:8px;">(Complete molecular formula)</div><div style="font-size:0.85rem; color:#444; margin-top:6px;">${data.condensed}</div></div>`;
}

// ===== PYQ =====
window.filterPYQ = function (exam) {
  currentExamFilter = exam;
  document.querySelectorAll(".pyq-filters .filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.exam === exam));
  renderPYQs();
};
window.filterPYQYear = function (year) { currentYearFilter = year; renderPYQs(); };

function renderPYQs() {
  const list = document.getElementById("pyq-list");
  if (!list) return;
  let filtered = allPYQs;
  if (currentExamFilter !== "all") filtered = filtered.filter((q) => q.exam === currentExamFilter);
  if (currentYearFilter !== "all") filtered = filtered.filter((q) => String(q.year) === currentYearFilter);
  if (filtered.length === 0) { list.innerHTML = "<p class='error'>No questions found for this filter.</p>"; return; }
  list.innerHTML = filtered.map((q) => `
    <div class="pyq-card" id="pyq-${q.id}">
      <div class="pyq-header"><span class="pyq-badge">${q.exam}</span><span class="pyq-year">📅 ${q.year}</span><span class="pyq-topic">${q.topic}</span></div>
      <div class="pyq-question">${q.question}</div>
      <div class="pyq-options">${q.options.map((opt) => `<button class="pyq-option" onclick="answerPYQ(${q.id}, '${opt.replace(/'/g, "\\'")}')">${opt}</button>`).join("")}</div>
      <div class="pyq-solution" id="sol-${q.id}"><strong>Solution:</strong> ${q.solution}</div>
    </div>
  `).join("");
}

window.answerPYQ = function (id, chosen) {
  const q = allPYQs.find((x) => x.id === id);
  if (!q) return;
  const card = document.getElementById("pyq-" + id);
  card.querySelectorAll(".pyq-option").forEach((b) => {
    b.classList.add("disabled");
    if (b.textContent === q.answer) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== q.answer) b.classList.add("wrong");
  });
  document.getElementById("sol-" + id).classList.add("show");
};

// ===== PYQ PRACTICE =====
window.startPYQPractice = function () {
  if (allPYQs.length < 10) return;
  practiceQuestions = [...allPYQs].sort(() => Math.random() - 0.5).slice(0, 10);
  practiceIndex = 0; practiceScore = 0; practiceTimeLeft = 900; practiceActive = true;
  document.querySelector(".pyq-filters").style.display = "none";
  document.querySelector(".pyq-year-filter").style.display = "none";
  document.querySelector(".pyq-practice-box").style.display = "none";
  document.getElementById("pyq-list").innerHTML = `<div class="practice-header"><span>Question <strong id="practice-qnum">1</strong> / 10</span><span>Score: <strong id="practice-score">0</strong></span><span>⏱ <strong id="practice-timer">15:00</strong></span><button class="practice-exit-btn" onclick="exitPYQPractice()">Exit</button></div><div id="practice-question-area"></div>`;
  clearInterval(practiceTimer);
  practiceTimer = setInterval(() => {
    practiceTimeLeft--;
    const m = Math.floor(practiceTimeLeft / 60), s = practiceTimeLeft % 60;
    document.getElementById("practice-timer").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    if (practiceTimeLeft <= 0) { clearInterval(practiceTimer); endPYQPractice(); }
  }, 1000);
  renderPracticeQuestion();
};

window.exitPYQPractice = function () {
  clearInterval(practiceTimer); practiceActive = false;
  document.querySelector(".pyq-filters").style.display = "flex";
  document.querySelector(".pyq-year-filter").style.display = "block";
  document.querySelector(".pyq-practice-box").style.display = "block";
  renderPYQs();
};

function renderPracticeQuestion() {
  const area = document.getElementById("practice-question-area");
  if (!area || practiceIndex >= practiceQuestions.length) { endPYQPractice(); return; }
  const q = practiceQuestions[practiceIndex];
  document.getElementById("practice-qnum").textContent = practiceIndex + 1;
  document.getElementById("practice-score").textContent = practiceScore;
  area.innerHTML = `<div class="pyq-card"><div class="pyq-header"><span class="pyq-badge">${q.exam}</span><span class="pyq-year">📅 ${q.year}</span><span class="pyq-topic">${q.topic}</span></div><div class="pyq-question">${q.question}</div><div class="pyq-options">${q.options.map((opt) => `<button class="pyq-option" onclick="answerPracticeQuestion('${opt.replace(/'/g, "\\'")}')">${opt}</button>`).join("")}</div><div class="pyq-solution" id="practice-sol"><strong>Solution:</strong> ${q.solution}</div></div>`;
}

window.answerPracticeQuestion = function (chosen) {
  if (!practiceActive) return;
  const q = practiceQuestions[practiceIndex];
  const card = document.querySelector("#practice-question-area .pyq-card");
  card.querySelectorAll(".pyq-option").forEach((b) => {
    b.classList.add("disabled");
    if (b.textContent === q.answer) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== q.answer) b.classList.add("wrong");
  });
  document.getElementById("practice-sol").classList.add("show");
  practiceScore = chosen === q.answer ? practiceScore + 4 : Math.max(0, practiceScore - 1);
  document.getElementById("practice-score").textContent = practiceScore;
  setTimeout(() => { practiceIndex++; if (practiceIndex >= practiceQuestions.length) endPYQPractice(); else renderPracticeQuestion(); }, 1500);
};

function endPYQPractice() {
  clearInterval(practiceTimer); practiceActive = false;
  const attempted = practiceIndex, maxScore = practiceQuestions.length * 4;
  const acc = maxScore > 0 ? Math.round((practiceScore / maxScore) * 100) : 0;
  saveAttempt("PYQ Practice", practiceScore, maxScore, "pyq", acc);
  document.getElementById("pyq-list").innerHTML = `<div class="practice-result"><h2>🎯 Practice Complete!</h2><div class="big-score">${practiceScore} / ${maxScore}</div><p>Attempted: ${attempted} / ${practiceQuestions.length} questions</p><button class="practice-btn" onclick="exitPYQPractice()">Back to PYQs</button></div>`;
}

// ===== FEEDBACK =====
window.submitFeedback = function () {
  const name = document.getElementById("fb-name").value.trim() || "Anonymous";
  const category = document.getElementById("fb-category").value;
  const message = document.getElementById("fb-message").value.trim();
  if (!message) { showToast("Please write your suggestion!", "error"); return; }
  feedbacks.unshift({ id: Date.now(), name, category, message, time: new Date().toLocaleString() });
  localStorage.setItem(userKey("feedbacks"), JSON.stringify(feedbacks));
  syncToFirestore("feedbacks", feedbacks);
  document.getElementById("fb-name").value = ""; document.getElementById("fb-message").value = "";
  document.getElementById("fb-category").value = "New Feature";
  renderFeedbacks();
  showToast("Feedback submitted! Thank you!", "success");
};

window.renderFeedbacks = function () {
  const list = document.getElementById("feedback-list"), count = document.getElementById("fb-count");
  if (count) count.textContent = feedbacks.length;
  if (!list) return;
  if (feedbacks.length === 0) { list.innerHTML = "<p class='feedback-empty'>No feedback yet. Be the first to suggest! 🚀</p>"; return; }
  list.innerHTML = feedbacks.map((f) => `<div class="feedback-item"><button class="feedback-item-delete" onclick="deleteFeedback(${f.id})" title="Delete">✕</button><div class="feedback-item-header"><span class="feedback-item-name">${escapeHtml(f.name)}</span><span class="feedback-item-cat">${escapeHtml(f.category)}</span><span class="feedback-item-time">${f.time}</span></div><div class="feedback-item-msg">${escapeHtml(f.message)}</div></div>`).join("");
};

function escapeHtml(text) { const div = document.createElement("div"); div.textContent = text; return div.innerHTML; }
window.deleteFeedback = function (id) { feedbacks = feedbacks.filter((f) => f.id !== id); localStorage.setItem(userKey("feedbacks"), JSON.stringify(feedbacks)); syncToFirestore("feedbacks", feedbacks); renderFeedbacks(); };
window.clearAllFeedback = function () { if (feedbacks.length === 0) return; if (!confirm("Delete all feedback?")) return; feedbacks = []; localStorage.setItem(userKey("feedbacks"), "[]"); syncToFirestore("feedbacks", feedbacks); renderFeedbacks(); };
window.downloadFeedback = function () { if (feedbacks.length === 0) { showToast("No feedback to download.", "error"); return; } const blob = new Blob([JSON.stringify(feedbacks, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "chemorbit-feedback-" + new Date().toISOString().slice(0, 10) + ".json"; a.click(); URL.revokeObjectURL(url); };

// ===== THEME =====
window.toggleThemeMenu = function (e) {
  const menu = document.getElementById("theme-menu");
  if (!menu) return;
  const isOpen = menu.classList.toggle("open");
  if (isOpen && e) {
    const btn = e.currentTarget || document.getElementById("theme-btn");
    if (btn) {
      const rect = btn.getBoundingClientRect();
      menu.style.top = (rect.bottom + 8) + "px";
      menu.style.right = (window.innerWidth - rect.right) + "px";
    }
  }
};

window.setTheme = function (theme) {
  if (theme === "neon") document.body.removeAttribute("data-theme");
  else document.body.setAttribute("data-theme", theme);

  if (typeof userKey === "function" && typeof getCurrentUser === "function" && getCurrentUser()) {
    localStorage.setItem(userKey("theme"), theme);
  } else {
    localStorage.setItem("theme", theme);
  }

  document.querySelectorAll(".theme-option").forEach((b) => {
    b.classList.toggle("active", b.dataset.theme === theme);
  });

  const menu = document.getElementById("theme-menu");
  if (menu) menu.classList.remove("open");
};

function loadUserTheme() {
  let theme = "neon";
  if (typeof userKey === "function" && typeof getCurrentUser === "function" && getCurrentUser()) {
    theme = localStorage.getItem(userKey("theme")) || "neon";
  } else {
    theme = localStorage.getItem("theme") || "neon";
  }
  if (theme === "neon") document.body.removeAttribute("data-theme");
  else document.body.setAttribute("data-theme", theme);
  document.querySelectorAll(".theme-option").forEach((b) => {
    b.classList.toggle("active", b.dataset.theme === theme);
  });
}

document.addEventListener("click", (e) => {
  const menu = document.getElementById("theme-menu");
  const btn = document.getElementById("theme-btn");
  if (!menu || !btn) return;
  if (!menu.contains(e.target) && !btn.contains(e.target)) {
    menu.classList.remove("open");
  }
});

// ===== INIT =====
document.getElementById("filters").addEventListener("click", (e) => {
  if (!e.target.classList.contains("filter-btn")) return;
  document.querySelectorAll("#filters .filter-btn").forEach((b) => b.classList.remove("active"));
  e.target.classList.add("active");
  currentCategory = e.target.dataset.cat;
  if (rdkitReady) renderCards();
});

loadUserTheme();
// ===== DAILY CHALLENGE + STREAK =====
let dailyCompound = null;
let dailyCompleted = false;

function getDailyData() {
  return JSON.parse(localStorage.getItem(userKey("dailyChallenge")) || '{"date":"","streak":0,"lastCompleted":""}');
}

function saveDailyData(data) {
  localStorage.setItem(userKey("dailyChallenge"), JSON.stringify(data));
  syncToFirestore("dailyChallenge", data);
}

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function renderDailyChallenge() {
  const box = document.getElementById("daily-content");
  const streakEl = document.getElementById("daily-streak-num");
  const hintEl = document.getElementById("daily-hint");
  if (!box) return;

  const data = getDailyData();
  const today = getTodayString();

  // Check if streak should reset (missed a day)
  if (data.lastCompleted && data.lastCompleted !== today) {
    const lastDate = new Date(data.lastCompleted);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) {
      data.streak = 0;
      saveDailyData(data);
    }
  }

  streakEl.textContent = data.streak || 0;

  // Already completed today?
  if (data.date === today && data.completed) {
    box.innerHTML = "<p class='daily-completed'>✅ You already completed today's challenge! Come back tomorrow for a new one.</p>";
    hintEl.textContent = "Great job! Keep the streak alive.";
    return;
  }

  // Pick today's compound (based on date, so same for everyone)
  const seed = today.split("-").join("");
  const idx = parseInt(seed.slice(-4)) % allCompounds.length;
  dailyCompound = allCompounds[idx];
  dailyCompleted = false;

  hintEl.textContent = "Answer today's compound to keep your streak alive!";
  box.innerHTML = `
    <div class="structure-box daily-structure" id="daily-structure">${drawStructure(dailyCompound.smiles, 400, 220)}</div>
    <p class="daily-question">What is the IUPAC name of this compound?</p>
    <div class="game-options" id="daily-options"></div>
    <p class="game-feedback" id="daily-feedback"></p>
  `;

  const wrongs = allCompounds.filter(c => c.iupac !== dailyCompound.iupac)
    .sort(() => Math.random() - 0.5).slice(0, 3).map(c => c.iupac);
  const options = [dailyCompound.iupac, ...wrongs].sort(() => Math.random() - 0.5);

  document.getElementById("daily-options").innerHTML = options
    .map(opt => `<button class="game-option" onclick="answerDaily('${opt.replace(/'/g, "\\'")}')">${opt}</button>`)
    .join("");
}

window.answerDaily = function (chosen) {
  if (dailyCompleted) return;
  dailyCompleted = true;
  const data = getDailyData();
  const today = getTodayString();
  const correct = dailyCompound.iupac;
  const feedback = document.getElementById("daily-feedback");

  document.querySelectorAll("#daily-options .game-option").forEach(b => {
    b.disabled = true;
    if (b.textContent === correct) b.classList.add("correct");
    else if (b.textContent === chosen && chosen !== correct) b.classList.add("wrong");
  });

  if (chosen === correct) {
    data.streak = (data.streak || 0) + 1;
    data.date = today;
    data.completed = true;
    data.lastCompleted = today;
    saveDailyData(data);
    feedback.textContent = "✅ Correct! Streak increased. 🎉";
    feedback.style.color = "#00e6a0";
    saveAttempt("Daily Challenge", 10, 10, "daily", 100);
  } else {
    data.date = today;
    data.completed = true;
    data.streak = 0;
    data.lastCompleted = today;
    saveDailyData(data);
    feedback.textContent = "❌ Wrong! Correct answer: " + correct;
    feedback.style.color = "#ff4d6d";
    saveAttempt("Daily Challenge", 0, 10, "daily", 0);
  }
  document.getElementById("daily-streak-num").textContent = data.streak || 0;
};

// ===== FLASHCARDS =====
let flashcardIndex = 0;
let flashcardDeck = [];
let flashcardFlipped = false;

function initFlashcards() {
  if (allCompounds.length === 0) return;
  flashcardDeck = [...allCompounds].sort(() => Math.random() - 0.5).slice(0, 20);
  flashcardIndex = 0;
  renderFlashcard();
}

function renderFlashcard() {
  const c = flashcardDeck[flashcardIndex];
  if (!c) return;
  const structEl = document.getElementById("flashcard-structure");
  const backEl = document.getElementById("flashcard-back");
  const card = document.getElementById("flashcard");
  if (!structEl || !backEl) return;

  card.classList.remove("flipped");
  flashcardFlipped = false;

  structEl.innerHTML = rdkitReady ? drawStructure(c.smiles, 320, 200) : "Loading...";
  backEl.innerHTML = `
    <h3>${c.iupac}</h3>
    <div class="fc-common">Common: ${c.common}</div>
    <div class="fc-type">Type: ${c.basic}</div>
    <div class="fc-uses">${c.uses || "No details available."}</div>
  `;
}

window.flipFlashcard = function () {
  const card = document.getElementById("flashcard");
  if (card) card.classList.toggle("flipped");
};

window.nextFlashcard = function () {
  flashcardIndex = (flashcardIndex + 1) % flashcardDeck.length;
  renderFlashcard();
};

window.shuffleFlashcards = function () {
  flashcardDeck = [...flashcardDeck].sort(() => Math.random() - 0.5);
  flashcardIndex = 0;
  renderFlashcard();
};

// ===== LEADERBOARD =====
async function renderLeaderboard() {
  const list = document.getElementById("leaderboard-list");
  if (!list) return;
  list.innerHTML = "<p class='leaderboard-empty'>Loading leaderboard...</p>";

  try {
    const { collection, getDocs } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const snap = await getDocs(collection(window.firebaseDb, "users"));
    const users = [];
    snap.forEach(doc => {
      const data = doc.data();
      users.push({
        username: data.username || "Unknown",
        name: data.name || "Anonymous",
        highScore: data.highScore || 0,
        totalAttempts: (data.quizAttempts || []).length
      });
    });

    // Sort by highScore desc
    users.sort((a, b) => b.highScore - a.highScore);

    if (users.length === 0) {
      list.innerHTML = "<p class='leaderboard-empty'>No students have played yet. Be the first!</p>";
      return;
    }

    list.innerHTML = users.slice(0, 20).map((u, i) => {
      const rankClass = i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : "";
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1);
      return `
        <div class="leaderboard-item">
          <span class="leaderboard-rank ${rankClass}">${medal}</span>
          <span class="leaderboard-name">${escapeHtml(u.name)} <span class="teacher-student-username">@${escapeHtml(u.username)}</span></span>
          <span class="leaderboard-score">🏆 ${u.highScore}</span>
        </div>
      `;
    }).join("");
  } catch (err) {
    console.error("Leaderboard error:", err);
    list.innerHTML = "<p class='leaderboard-empty'>Could not load leaderboard. Try again later.</p>";
  }
}

// ===== TEACHER / ADMIN VIEW =====
async function renderTeacherView() {
  const statsGrid = document.getElementById("teacher-stats-grid");
  const list = document.getElementById("teacher-students-list");
  if (!statsGrid || !list) return;

  statsGrid.innerHTML = "";
  list.innerHTML = "<p class='leaderboard-empty'>Loading students...</p>";

  try {
    const { collection, getDocs } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const snap = await getDocs(collection(window.firebaseDb, "users"));
    const students = [];
    snap.forEach(doc => {
      students.push({ id: doc.id, ...doc.data() });
    });

    // Stats
    const totalUsers = students.length;
    const totalAttempts = students.reduce((sum, s) => sum + (s.quizAttempts || []).length, 0);
    const avgHighScore = totalUsers > 0
      ? Math.round(students.reduce((sum, s) => sum + (s.highScore || 0), 0) / totalUsers)
      : 0;
    const activeToday = students.filter(s => {
      const attempts = s.quizAttempts || [];
      if (attempts.length === 0) return false;
      const lastAttempt = new Date(attempts[0].timestamp);
      const today = new Date();
      return lastAttempt.toDateString() === today.toDateString();
    }).length;

    statsGrid.innerHTML = `
      <div class="teacher-stat-card"><span class="teacher-stat-label">Total Students</span><span class="teacher-stat-value">${totalUsers}</span></div>
      <div class="teacher-stat-card"><span class="teacher-stat-label">Total Attempts</span><span class="teacher-stat-value">${totalAttempts}</span></div>
      <div class="teacher-stat-card"><span class="teacher-stat-label">Avg High Score</span><span class="teacher-stat-value">${avgHighScore}</span></div>
      <div class="teacher-stat-card"><span class="teacher-stat-label">Active Today</span><span class="teacher-stat-value">${activeToday}</span></div>
    `;

    if (students.length === 0) {
      list.innerHTML = "<p class='leaderboard-empty'>No students registered yet.</p>";
      return;
    }

    // Sort by createdAt desc
    students.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    list.innerHTML = students.map(s => {
      const joined = s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—";
      const attempts = (s.quizAttempts || []).length;
      return `
        <div class="teacher-student-item">
          <div>
            <div class="teacher-student-name">${escapeHtml(s.name || "Anonymous")}</div>
            <div class="teacher-student-username">@${escapeHtml(s.username || "unknown")}</div>
          </div>
          <div class="teacher-student-contact">${escapeHtml(s.contact || "—")}</div>
          <div class="teacher-student-joined">High Score: ${s.highScore || 0} • ${attempts} attempts</div>
          <div class="teacher-student-date">Joined: ${joined}</div>
        </div>
      `;
    }).join("");
  } catch (err) {
    console.error("Teacher view error:", err);
    list.innerHTML = "<p class='leaderboard-empty'>Could not load student data. Check Firestore rules.</p>";
  }
}
initRDKit();