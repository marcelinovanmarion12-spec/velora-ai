import { GoogleAuthProvider, linkWithPopup, reauthenticateWithPopup } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { fbAppId } from "./connect-config.js";

var LABEL = { youtube: "YouTube", instagram: "Instagram" }, conn = {}, fbReady = null;
try { conn = JSON.parse(sessionStorage.getItem("velora:conn")) || {}; } catch (e) {}
function saveConn() { try { sessionStorage.setItem("velora:conn", JSON.stringify(conn)); } catch (e) {} }
export function platforms() { return Object.keys(conn).filter(function (k) { return conn[k] && conn[k].exp > Date.now(); }); }
export function clearConn() { try { sessionStorage.removeItem("velora:conn"); } catch (e) {} }

function connectYouTube(me) {
  var p = new GoogleAuthProvider();
  p.addScope("https://www.googleapis.com/auth/youtube.upload");
  p.addScope("https://www.googleapis.com/auth/youtube.readonly");
  var hasGoogle = me.providerData.some(function (x) { return x.providerId === "google.com"; });
  var run = hasGoogle ? reauthenticateWithPopup(me, p) : linkWithPopup(me, p);
  return run.then(function (r) {
    var token = GoogleAuthProvider.credentialFromResult(r).accessToken;
    return fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: "Bearer " + token } })
      .then(function (res) { return res.json(); })
      .then(function (d) {
        if (!d.items || !d.items.length) throw new Error("No YouTube channel found on this Google account.");
        conn.youtube = { name: d.items[0].snippet.title, token: token, exp: Date.now() + 55 * 60000 };
      });
  });
}
function loadFB() {
  if (fbReady) return fbReady;
  fbReady = new Promise(function (res, rej) {
    window.fbAsyncInit = function () { FB.init({ appId: fbAppId, version: "v21.0" }); res(); };
    var s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/sdk.js"; s.async = true;
    s.onerror = function () { rej(new Error("Could not load Facebook.")); };
    document.head.appendChild(s);
  });
  return fbReady;
}
function connectInstagram() {
  if (fbAppId.indexOf("PASTE") !== -1) return Promise.reject(new Error("Add your Facebook App ID in connect-config.js first."));
  if (!window.FB || !window.FB.login) return Promise.reject(new Error("Facebook is still loading. Try again in a moment."));
  return new Promise(function (res, rej) {
    FB.login(function (r) { if (r.authResponse) res(r.authResponse.accessToken); else rej(new Error("Facebook login was cancelled.")); },
      { scope: "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement" });
  }).then(function (token) {
    return fetch("https://graph.facebook.com/v21.0/me/accounts?fields=name,instagram_business_account{id,username}&access_token=" + encodeURIComponent(token))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var page = (d.data || []).filter(function (x) { return x.instagram_business_account; })[0];
        if (!page) throw new Error("No Instagram professional account is linked to your Facebook Pages.");
        var ig = page.instagram_business_account;
        conn.instagram = { name: "@" + ig.username, id: ig.id, token: token, exp: Date.now() + 55 * 60000 };
      });
  });
}

export function initConnectors(me, say) {
  if (fbAppId.indexOf("PASTE") === -1) loadFB().catch(function () {});
  function render() {
    var on = platforms();
    document.querySelectorAll("[data-c]").forEach(function (b) {
      var c = b.dataset.c, ok = on.indexOf(c) > -1;
      b.textContent = ok ? "Disconnect" : "Connect"; b.classList.toggle("on", ok);
      b.parentNode.firstElementChild.textContent = LABEL[c] + (ok ? " — " + conn[c].name : "");
    });
  }
  document.querySelectorAll("[data-c]").forEach(function (b) {
    b.addEventListener("click", function () {
      var c = b.dataset.c;
      if (conn[c]) { delete conn[c]; saveConn(); render(); say(LABEL[c] + " disconnected."); return; }
      say("Connecting to " + LABEL[c] + "…");
      (c === "youtube" ? connectYouTube(me) : connectInstagram())
        .then(function () { saveConn(); render(); say("Connected to " + LABEL[c] + " as " + conn[c].name + "."); })
        .catch(function (e) { say("Could not connect: " + (e.message || e.code)); });
    });
  });
  render(); setInterval(render, 30000);
}
