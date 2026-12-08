import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

if (!configured) {
  location.replace("login.html");
} else {
  // Not logged in? Back to the login page. Logged in? Show the page.
  onAuthStateChanged(auth, function (user) {
    if (!user) { location.replace("login.html"); return; }
    document.getElementById("page").hidden = false;
    document.getElementById("logout").hidden = false;
  });
  document.getElementById("logout").addEventListener("click", function () {
    signOut(auth).then(function () { location.replace("login.html"); });
  });
}
