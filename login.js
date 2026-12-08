import {
  GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

var msg = document.getElementById("msg");
var form = document.getElementById("login-form");

function show(text, isError) {
  msg.textContent = text;
  msg.className = "msg" + (isError ? " error" : "");
}

function friendly(err) {
  var map = {
    "auth/invalid-credential": "Wrong email or password.",
    "auth/user-not-found": "No account with this email.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/email-already-in-use": "This email already has an account. Log in instead.",
    "auth/weak-password": "Choose a password of at least 6 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/popup-closed-by-user": "The Google window was closed before logging in.",
    "auth/unauthorized-domain": "This website address is not allowed yet. Add it in Firebase under Authentication > Settings > Authorized domains.",
    "auth/operation-not-allowed": "This login method is not turned on in Firebase yet."
  };
  return map[err.code] || "Something went wrong (" + (err.code || err.message) + ").";
}

if (configured) {
  // Logged in (now or from an earlier visit)? Go to the app page.
  onAuthStateChanged(auth, function (user) {
    if (user) location.replace("app.html");
  });
}

function ready() {
  if (!configured) { show("Login is not set up yet. Add your Firebase settings in firebase-config.js.", true); return false; }
  return true;
}

function readFields() {
  var email = document.getElementById("email").value.trim();
  var password = document.getElementById("password").value;
  if (!email || email.indexOf("@") < 1) { show("Enter a valid email address.", true); return null; }
  if (password.length < 6) { show("Your password must be at least 6 characters.", true); return null; }
  return { email: email, password: password };
}

document.getElementById("google").addEventListener("click", function () {
  if (!ready()) return;
  signInWithPopup(auth, new GoogleAuthProvider()).catch(function (e) { show(friendly(e), true); });
});

form.addEventListener("submit", function (e) {
  e.preventDefault();
  if (!ready()) return;
  var f = readFields(); if (!f) return;
  signInWithEmailAndPassword(auth, f.email, f.password).catch(function (err) { show(friendly(err), true); });
});

document.getElementById("create").addEventListener("click", function () {
  if (!ready()) return;
  var f = readFields(); if (!f) return;
  createUserWithEmailAndPassword(auth, f.email, f.password).catch(function (err) { show(friendly(err), true); });
});

if (!configured) show("Login is not set up yet. Add your Firebase settings in firebase-config.js.", true);
