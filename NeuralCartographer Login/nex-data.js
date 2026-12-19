// Sign-in records and the inquiry form for this site.
// Writes go to the shared Firestore database in the nexhub-github project,
// namespaced under projects/<slug>/ so each product's data stays separate.
// A failed write never blocks the page: sign-in keeps working and the inquiry
// form reports honestly that nothing was stored.
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const PROJECT = "neuralcartographer";

export function initNexData(app, auth) {
  const db = getFirestore(app);

  onAuthStateChanged(auth, async (user) => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          displayName: user.displayName || "",
          email: user.email || "",
          lastSeenAt: serverTimestamp(),
        },
        { merge: true },
      );
      await addDoc(collection(db, "projects", PROJECT, "signins"), {
        uid: user.uid,
        project: PROJECT,
        email: user.email || "",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn(
        "[" + PROJECT + "] Sign-in record was not saved:",
        (error && (error.code || error.message)) || error,
      );
    }
  });

  const form = document.querySelector("#inquiry-form");
  if (!form) return;

  const nameField = form.querySelector("#inquiry-name");
  const emailField = form.querySelector("#inquiry-email");
  const messageField = form.querySelector("#inquiry-message");
  const submitButton = form.querySelector("#inquiry-submit");
  const statusLine = form.querySelector("#inquiry-status");
  const emailError = form.querySelector("#inquiry-email-error");
  const messageError = form.querySelector("#inquiry-message-error");
  const messageCount = form.querySelector("#inquiry-message-count");
  const submitText = submitButton.textContent;

  function setFieldError(field, errorNode, text) {
    if (text) {
      errorNode.textContent = text;
      errorNode.hidden = false;
      field.setAttribute("aria-invalid", "true");
    } else {
      errorNode.textContent = "";
      errorNode.hidden = true;
      field.removeAttribute("aria-invalid");
    }
  }

  function setStatus(text, kind) {
    statusLine.textContent = text;
    if (kind) statusLine.dataset.kind = kind;
    else delete statusLine.dataset.kind;
    statusLine.hidden = !text;
  }

  function validateEmail() {
    const value = emailField.value.trim();
    if (!value) {
      setFieldError(emailField, emailError, "Enter your email address.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFieldError(emailField, emailError, "Enter a valid email address, like name@example.com.");
      return false;
    }
    setFieldError(emailField, emailError, "");
    return true;
  }

  function validateMessage() {
    if (!messageField.value.trim()) {
      setFieldError(messageField, messageError, "Write a message.");
      return false;
    }
    setFieldError(messageField, messageError, "");
    return true;
  }

  function updateCount() {
    messageCount.textContent = messageField.value.length + " / 4000";
  }

  updateCount();

  messageField.addEventListener("input", function () {
    updateCount();
    if (!messageError.hidden) validateMessage();
  });

  emailField.addEventListener("input", function () {
    if (!emailError.hidden) validateEmail();
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    setStatus("", "");

    const emailOk = validateEmail();
    const messageOk = validateMessage();
    if (!emailOk) {
      emailField.focus();
      return;
    }
    if (!messageOk) {
      messageField.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Sending...";

    try {
      const entry = {
        message: messageField.value.trim(),
        email: emailField.value.trim(),
        createdAt: serverTimestamp(),
        project: PROJECT,
      };
      const nameValue = nameField.value.trim();
      if (nameValue) entry.name = nameValue;

      await addDoc(collection(db, "projects", PROJECT, "inquiries"), entry);
      setStatus("Sent", "success");
      form.reset();
      updateCount();
    } catch (error) {
      const code = (error && error.code) || "";
      if (
        code === "permission-denied" ||
        code === "unavailable" ||
        code === "not-found" ||
        code === "failed-precondition"
      ) {
        setStatus("Could not send - the database is not configured yet", "error");
      } else if (code === "resource-exhausted") {
        setStatus("Could not send - too many requests right now. Try again in a minute.", "error");
      } else {
        setStatus("Could not send - check your connection and try again", "error");
      }
      console.warn(
        "[" + PROJECT + "] Inquiry was not saved:",
        code || (error && error.message) || error,
      );
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
      submitButton.textContent = submitText;
    }
  });
}
