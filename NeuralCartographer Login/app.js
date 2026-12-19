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
  "appId": "1:558198861790:web:9ea234e5eccb2c4fc1b74f"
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

// ---- Product site: tabs, auth gate, interactive demo (added) ----
const tabs = document.querySelectorAll('.site-tabs a');
tabs.forEach(a => a.addEventListener('click', () => {
  tabs.forEach(x => x.classList.remove('active'));
  a.classList.add('active');
}));
if (window.location.hash) {
  const a = document.querySelector(`.site-tabs a[href="${window.location.hash}"]`);
  if (a) a.classList.add('active');
}
import { onAuthStateChanged as _oasc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
_oasc(auth, (user) => {
  document.body.classList.toggle('signed-in', Boolean(user));
  document.querySelectorAll('#gate-signin, #gate-signin-docs').forEach(gateBtn => gateBtn.addEventListener('click', () => {
    document.querySelector('#google-signin')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
});
const DEMO = window.DEMO_DATA;
if (DEMO) {
  const tbody = document.querySelector('#demo-rows');
  const search = document.querySelector('#demo-search');
  const statCards = document.querySelector('#demo-stats');
  let sortCol = -1, sortAsc = true, query = '';
  function visibleRows() {
    let rows = DEMO.rows.filter(r => !query || r.join(' ').toLowerCase().includes(query));
    if (sortCol >= 0) {
      const num = (v) => parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
      rows = [...rows].sort((a, b) => {
        const na = num(a[sortCol]), nb = num(b[sortCol]);
        const cmp = (!isNaN(na) && !isNaN(nb)) ? na - nb : String(a[sortCol]).localeCompare(String(b[sortCol]));
        return sortAsc ? cmp : -cmp;
      });
    }
    return rows;
  }
  function render() {
    const rows = visibleRows();
    tbody.innerHTML = rows.map(r => '<tr>' + r.map(c => `<td>${String(c).replace(/[<>&"]/g, '')}</td>`).join('') + '</tr>').join('')
      || '<tr><td colspan="' + DEMO.cols.length + '">No sample rows match.</td></tr>';
    const money = (v) => parseFloat(String(v).replace(/[^0-9.\-]/g, '')) || 0;
    let stat2 = DEMO.rows.length;
    if (DEMO.numeric != null) stat2 = DEMO.rows.reduce((s, r) => s + money(r[DEMO.numeric]), 0);
    const flagged = DEMO.rows.filter(r => /high|critical|overdue|declin|down|expired|conflict|degrad/i.test(r.join(' '))).length;
    statCards.innerHTML = [
      ['Sample rows', DEMO.rows.length],
      [DEMO.stat2, Number.isInteger(stat2) ? stat2 : stat2.toFixed(1)],
      ['Needs attention', flagged],
      ['Showing', rows.length],
    ].map(([k, v]) => `<div class="demo-stat"><span>${k}</span><strong>${v}</strong></div>`).join('');
  }
  document.querySelectorAll('.demo-table th').forEach((th, i) => {
    th.addEventListener('click', () => {
      if (sortCol === i) sortAsc = !sortAsc; else { sortCol = i; sortAsc = true; }
      render();
    });
  });
  search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); render(); });
  render();
}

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

