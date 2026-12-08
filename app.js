import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

var page = document.getElementById("page");
var side = document.getElementById("side");
var toggle = document.getElementById("toggle");
var logout = document.getElementById("logout");

if (!configured) {
  location.replace("login.html");
} else {
  // Not logged in? Back to the login page. Logged in? Show the page.
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    page.hidden = false;
  });
}

function setSide(open) {
  side.classList.toggle("open", open);
  side.setAttribute("aria-hidden", String(!open));
  logout.tabIndex = open ? 0 : -1;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close sidebar" : "Open sidebar");
}
toggle.addEventListener("click", function () { setSide(!side.classList.contains("open")); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") setSide(false); });

logout.addEventListener("click", function () {
  signOut(auth).then(function () { location.replace("login.html"); });
});

// Video creation is not released yet.
document.getElementById("prompt").addEventListener("keydown", function (e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (this.value.trim()) document.getElementById("status").textContent = "Video creation is not released yet. We will open it soon.";
  }
});
