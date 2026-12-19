import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { initNexData } from "./nex-data.js";

const firebaseConfig = {
  "apiKey": "AIzaSyARiystwHlevMcBQQRtmhn6ABbLz72Dzos",
  "authDomain": "nexhub-github.firebaseapp.com",
  "projectId": "nexhub-github",
  "storageBucket": "nexhub-github.firebasestorage.app",
  "messagingSenderId": "558198861790",
  "appId": "1:558198861790:web:f1fad95dae2894e6c1b74f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
initNexData(app, auth);
provider.setCustomParameters({ prompt: "select_account" });

const signInButton = document.querySelector("#google-signin");
const signInLabel = signInButton.querySelector("span");
const signInText = signInLabel.textContent;
const signOutButton = document.querySelector("#signout");
const signedOutPanel = document.querySelector("#signed-out");
const signedInPanel = document.querySelector("#signed-in");
const message = document.querySelector("#message");
const avatar = document.querySelector("#avatar");
const accountName = document.querySelector("#account-name");
const accountEmail = document.querySelector("#account-email");

const MOBILE_UA = /Mobi|Android|iPhone|iPad|iPod/i;

const knownErrors = {
  "auth/popup-blocked":
    "Your browser blocked the sign-in popup. Allow popups for this site, then try again.",
  "auth/popup-closed-by-user":
    "Sign-in was cancelled before it finished. You can try again any time.",
  "auth/cancelled-popup-request":
    "Sign-in was cancelled. You can try again any time.",
  "auth/unauthorized-domain": function () {
    return (
      "This domain (" +
      location.hostname +
      ") is not authorized for Google sign-in yet. Add it under Authentication > Settings > Authorized domains in the Firebase console."
    );
  },
  "auth/operation-not-allowed":
    "Google sign-in is not enabled for this Firebase project yet. Enable the Google provider in Firebase Authentication.",
  "auth/network-request-failed":
    "Network error while contacting Google. Check your connection and try again.",
  "auth/too-many-requests":
    "Too many sign-in attempts. Wait a moment, then try again.",
  "auth/invalid-api-key":
    "This site's Firebase API key is invalid. Check the web app configuration.",
  "auth/api-key-not-valid":
    "This site's Firebase API key is invalid. Check the web app configuration.",
  "auth/web-storage-unsupported":
    "Your browser blocks storage, which sign-in needs. Allow cookies and site storage for this page.",
  "auth/operation-not-supported-in-this-environment":
    "Sign-in is not supported in this browser context. Open the site in a regular browser tab.",
};

function describeError(error) {
  const code = error && error.code ? error.code : "";
  const known = knownErrors[code];
  if (known) {
    return typeof known === "function" ? known() : known;
  }
  const detail = error && error.message ? " " + error.message : "";
  return "Sign-in failed" + (code ? " (" + code + ")" : "") + "." + detail;
}

function showMessage(text, kind) {
  message.textContent = text;
  message.dataset.kind = kind || "error";
  message.hidden = false;
  message.focus({ preventScroll: true });
}

function clearMessage() {
  message.textContent = "";
  message.hidden = true;
  delete message.dataset.kind;
}

function setSignInBusy(busy) {
  signInButton.disabled = busy;
  signInButton.setAttribute("aria-busy", String(busy));
  signInLabel.textContent = busy ? "Opening Google..." : signInText;
}

function setSignOutBusy(busy) {
  signOutButton.disabled = busy;
  signOutButton.setAttribute("aria-busy", String(busy));
  signOutButton.textContent = busy ? "Signing out..." : "Sign out";
}

function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

async function startSignIn() {
  clearMessage();
  setSignInBusy(true);
  try {
    if (MOBILE_UA.test(navigator.userAgent)) {
      await signInWithRedirect(auth, provider);
      return;
    }
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = error && error.code ? error.code : "";
    if (code === "auth/popup-blocked") {
      try {
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirectError) {
        showMessage(describeError(redirectError));
        return;
      }
    }
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      showMessage(describeError(error), "info");
      return;
    }
    showMessage(describeError(error));
  } finally {
    setSignInBusy(false);
  }
}

signInButton.addEventListener("click", startSignIn);

signOutButton.addEventListener("click", async function () {
  clearMessage();
  setSignOutBusy(true);
  try {
    await signOut(auth);
  } catch (error) {
    showMessage(describeError(error));
  } finally {
    setSignOutBusy(false);
  }
});

getRedirectResult(auth).catch(function (error) {
  showMessage(describeError(error));
});

onAuthStateChanged(auth, function (user) {
  if (user) {
    const name = user.displayName || (user.email ? user.email.split("@")[0] : "Signed in");
    accountName.textContent = name;
    accountEmail.textContent = user.email || "";
    avatar.textContent = initials(name);
    signedOutPanel.hidden = true;
    signedInPanel.hidden = false;
    clearMessage();
  } else {
    signedInPanel.hidden = true;
    signedOutPanel.hidden = false;
    accountName.textContent = "";
    accountEmail.textContent = "";
    avatar.textContent = "";
  }
});

// ---- Theme toggle (added): light default, stored choice ----
(() => {
  const btn = document.querySelector('#theme-toggle');
  const sun = btn?.querySelector('.icon-sun');
  const moon = btn?.querySelector('.icon-moon');
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (btn) btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (sun) sun.style.display = dark ? 'none' : '';
    if (moon) moon.style.display = dark ? '' : 'none';
  };
  sync();
  btn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('nex-theme', next); } catch {}
    sync();
  });
})();

// ---- Product site: tabs, auth gate, interactive demo (added) ----
const siteTabs = document.querySelectorAll('.site-tabs a');
siteTabs.forEach((a) => a.addEventListener('click', () => {
  siteTabs.forEach((x) => x.classList.remove('active'));
  a.classList.add('active');
}));
if (window.location.hash) {
  const currentTab = document.querySelector(`.site-tabs a[href="${window.location.hash}"]`);
  if (currentTab) {
    siteTabs.forEach((x) => x.classList.remove('active'));
    currentTab.classList.add('active');
  }
}

document.querySelectorAll('[data-gate-signin]').forEach((btn) => btn.addEventListener('click', () => {
  document.querySelector('#google-signin')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}));

onAuthStateChanged(auth, (user) => {
  document.body.classList.toggle('signed-in', Boolean(user));
});

// Sample OS capability matrix: filter and support summary (demo only)
const MATRIX = [
  ['System information, uptime, architecture', 'Supported', 'Supported', 'Supported'],
  ['CPU / RAM / network metrics', 'Supported', 'Supported', 'Supported'],
  ['Disk I/O rate', 'Supported', 'Unsupported', 'Supported'],
  ['GPU information', 'Supported', 'Supported', 'Partial'],
  ['Process owner', 'Supported', 'Partial', 'Partial'],
  ['Services inventory', 'Supported', 'Supported', 'Supported'],
  ['Pending restart', 'Supported', 'Unsupported', 'Unsupported'],
  ['Privacy controls', 'Supported', 'Windows only', 'Windows only'],
  ['Automation (predefined only)', 'Supported', 'Supported', 'Supported'],
];
const matrixRows = document.querySelector('#demo-rows');
const matrixSearch = document.querySelector('#demo-search');
const matrixOnlyAll = document.querySelector('#demo-supported');
const matrixFoot = document.querySelector('#demo-foot');
if (matrixRows && matrixSearch && matrixOnlyAll && matrixFoot) {
  const badge = (value) => {
    const cls = value === 'Supported' ? 'cap-yes' : value === 'Partial' ? 'cap-part' : 'cap-no';
    return `<span class="cap ${cls}">${value}</span>`;
  };
  const renderMatrix = () => {
    const query = matrixSearch.value.trim().toLowerCase();
    const rows = MATRIX.filter((r) =>
      (!query || r[0].toLowerCase().includes(query)) &&
      (!matrixOnlyAll.checked || (r[1] === 'Supported' && r[2] === 'Supported' && r[3] === 'Supported')));
    matrixRows.innerHTML = rows.map((r) =>
      `<tr><td>${r[0]}</td><td>${badge(r[1])}</td><td>${badge(r[2])}</td><td>${badge(r[3])}</td></tr>`
    ).join('') || '<tr><td colspan="4">No sample capabilities match.</td></tr>';
    matrixFoot.textContent = `${rows.length} of ${MATRIX.length} sample capabilities shown · statuses describe the source implementation, not a verified build on that OS.`;
  };
  matrixSearch.addEventListener('input', renderMatrix);
  matrixOnlyAll.addEventListener('change', renderMatrix);
  renderMatrix();
}

