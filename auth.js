import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

export var configured = firebaseConfig.apiKey.indexOf("PASTE") === -1;
export var auth = null;

if (configured) {
  auth = getAuth(initializeApp(firebaseConfig));
  // Keep the user logged in after closing the tab or the browser.
  setPersistence(auth, browserLocalPersistence);
}
