import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { configured, auth } from "./auth.js";

// Already logged in? Go straight to the app page.
if (configured) {
  onAuthStateChanged(auth, function (user) {
    if (user) location.replace("app.html");
  });
}
