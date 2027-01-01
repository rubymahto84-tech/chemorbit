// ===== FIREBASE AUTH + FIRESTORE =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBU6QuZOkEnxMeWCb1sTkKBqkeDgS6r4uY",
  authDomain: "chemorbit.firebaseapp.com",
  projectId: "chemorbit",
  storageBucket: "chemorbit.firebasestorage.app",
  messagingSenderId: "247881013618",
  appId: "1:247881013618:web:3ffcf797d507a41ceb65eb",
  measurementId: "G-YBLR983L7D"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

window.firebaseAuth = auth;
window.firebaseDb = db;
window.firebaseDoc = doc;
window.firebaseSetDoc = setDoc;
window.firebaseGetDoc = getDoc;
window.firebaseCollection = collection;
window.firebaseGetDocs = getDocs;

const CURRENT_USER_KEY = "chemorbit_current_user";

function getCurrentUser() {
  return localStorage.getItem(CURRENT_USER_KEY);
}
window.getCurrentUser = getCurrentUser;

function setCurrentUser(username) {
  localStorage.setItem(CURRENT_USER_KEY, username);
}
window.setCurrentUser = setCurrentUser;

function clearCurrentUser() {
  localStorage.removeItem(CURRENT_USER_KEY);
}
window.clearCurrentUser = clearCurrentUser;

function userKey(base) {
  const user = getCurrentUser();
  return user ? `${base}_${user}` : base;
}
window.userKey = userKey;

window.signupUser = async function () {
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
  if (password.length < 6) {
    errorEl.textContent = "Password kam se kam 6 characters ka ho.";
    return;
  }

  try {
    const email = `${username}@chemorbit.app`;
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCred.user.uid;

    await setDoc(doc(db, "users", uid), {
      name,
      contact,
      username,
      email,
      createdAt: new Date().toISOString()
    });

    setCurrentUser(username);
    showApp();
    showAuthMessage("Account ban gaya! Swagat hai, " + name + " 🎉");
  } catch (err) {
    console.error(err);
    if (err.code === "auth/email-already-in-use") {
      errorEl.textContent = "Ye username already exist karta hai. Dusra choose karo.";
    } else {
      errorEl.textContent = "Signup error: " + err.message;
    }
  }
};

window.loginUser = async function () {
  const username = document.getElementById("login-username").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");
  errorEl.textContent = "";

  if (!username || !password) {
    errorEl.textContent = "Username aur password dono bharo.";
    return;
  }

  try {
    const email = `${username}@chemorbit.app`;
    const userCred = await signInWithEmailAndPassword(auth, email, password);
    const uid = userCred.user.uid;

    const userDoc = await getDoc(doc(db, "users", uid));
    let name = username;
    if (userDoc.exists()) {
      name = userDoc.data().name || username;
    }

    setCurrentUser(username);
    showApp();
    showAuthMessage("Wapas swagat hai, " + name + "! 🎉 Aapka data load ho gaya.");
  } catch (err) {
    console.error(err);
    errorEl.textContent = "Username ya password galat hai.";
  }
};

window.logoutUser = async function () {
  if (!confirm("Log out karna hai? Aapka saved data safe rahega, dobara login karke wapas milega.")) return;
  try {
    await signOut(auth);
  } catch (e) {}
  clearCurrentUser();
  showAuthScreen();
};

window.switchAuthTab = function (tab) {
  document.querySelectorAll(".auth-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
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
  const userInfoEl = document.getElementById("current-user-info");
  if (userInfoEl) {
    userInfoEl.innerHTML = `👤 <strong>${username}</strong>`;
  }
  if (typeof reloadUserData === "function") reloadUserData();
}

function showAuthMessage(msg) {
  const el = document.getElementById("auth-message");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 4000);
}

onAuthStateChanged(auth, (user) => {
  const currentUser = getCurrentUser();
  if (user && currentUser) {
    showApp();
  } else {
    clearCurrentUser();
    showAuthScreen();
  }
});