// ----- AUTH SYSTEM (localStorage based) -----
const USERS_KEY = "chemorbit_users";
const CURRENT_USER_KEY = "chemorbit_current_user";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser() {
  return localStorage.getItem(CURRENT_USER_KEY);
}

function setCurrentUser(username) {
  localStorage.setItem(CURRENT_USER_KEY, username);
}

function clearCurrentUser() {
  localStorage.removeItem(CURRENT_USER_KEY);
}

// Simple hash (real security nahi, sirf plaintext avoid karne ke liye)
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return "h" + Math.abs(hash).toString(36);
}

// Per-user data keys
function userKey(base) {
  const user = getCurrentUser();
  return user ? `${base}_${user}` : base;
}

// Signup
window.signupUser = function () {
  const name = document.getElementById("signup-name").value.trim();
  const contact = document.getElementById("signup-contact").value.trim();
  const username = document.getElementById("signup-username").value.trim().toLowerCase();
  const password = document.getElementById("signup-password").value;
  const errorEl = document.getElementById("signup-error");

  errorEl.textContent = "";

  if (!name || !contact || !username || !password) {
    errorEl.textContent = "Saare fields bharna zaroori hai.";
    return;
  }
  if (username.length < 3) {
    errorEl.textContent = "Username kam se kam 3 letters ka ho.";
    return;
  }
  if (password.length < 4) {
    errorEl.textContent = "Password kam se kam 4 characters ka ho.";
    return;
  }

  const users = getUsers();
  if (users[username]) {
    errorEl.textContent = "Ye username already exist karta hai. Dusra choose karo.";
    return;
  }

  users[username] = {
    name,
    contact,
    passwordHash: simpleHash(password),
    createdAt: new Date().toISOString()
  };
  saveUsers(users);

  // Auto login after signup
  setCurrentUser(username);
  showApp();
  showAuthMessage("Account ban gaya! Swagat hai, " + name + " 🎉");
};

// Login
window.loginUser = function () {
  const username = document.getElementById("login-username").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");

  errorEl.textContent = "";

  if (!username || !password) {
    errorEl.textContent = "Username aur password dono bharo.";
    return;
  }

  const users = getUsers();
  const user = users[username];

  if (!user) {
    errorEl.textContent = "Ye username exist nahi karta. Pehle signup karo.";
    return;
  }
  if (user.passwordHash !== simpleHash(password)) {
    errorEl.textContent = "Password galat hai. Dobara try karo.";
    return;
  }

  setCurrentUser(username);
  showApp();
  showAuthMessage("Wapas swagat hai, " + user.name + "! 🎉 Aapka data load ho gaya.");
};

// Logout
window.logoutUser = function () {
  if (!confirm("Log out karna hai? Aapka saved data safe rahega, dobara login karke wapas milega.")) return;
  clearCurrentUser();
  showAuthScreen();
};

// Switch between login and signup tabs
window.switchAuthTab = function (tab) {
  document.querySelectorAll(".auth-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  document.getElementById("login-form").style.display = tab === "login" ? "flex" : "none";
  document.getElementById("signup-form").style.display = tab === "signup" ? "flex" : "none";
  document.getElementById("login-error").textContent = "";
  document.getElementById("signup-error").textContent = "";
};

function showAuthScreen() {
  document.getElementById("auth-screen").style.display = "flex";
  document.getElementById("app-root").style.display = "none";
  switchAuthTab("login");
}

function showApp() {
  document.getElementById("auth-screen").style.display = "none";
  document.getElementById("app-root").style.display = "block";

  const username = getCurrentUser();
  const users = getUsers();
  const user = users[username];
  const userInfoEl = document.getElementById("current-user-info");
  if (userInfoEl && user) {
    userInfoEl.innerHTML = `👤 <strong>${user.name}</strong> <span class="user-username">@${username}</span>`;
  }

  // Reload all user-specific data
  if (typeof reloadUserData === "function") reloadUserData();
}

function showAuthMessage(msg) {
  const el = document.getElementById("auth-message");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 4000);
}

// Initialize auth on page load
window.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();
  const users = getUsers();
  if (currentUser && users[currentUser]) {
    showApp();
  } else {
    showAuthScreen();
  }
});