var msg = document.getElementById("msg");

function show(text, isError) {
  msg.textContent = text;
  msg.className = "msg" + (isError ? " error" : "");
}

// Email + password
document.getElementById("login-form").addEventListener("submit", function (e) {
  e.preventDefault();
  var email = document.getElementById("email").value.trim();
  var password = document.getElementById("password").value;
  if (!email || email.indexOf("@") < 1) { show("Enter a valid email address.", true); return; }
  if (password.length < 6) { show("Your password must be at least 6 characters.", true); return; }
  // TODO: connect a real login here (for example Firebase Auth or Supabase).
  show("Login is not released yet. Please check back soon.", false);
});

// Google
document.getElementById("google").addEventListener("click", function () {
  // TODO: connect Google sign-in here (Firebase Auth or Google Identity Services).
  show("Google login is not released yet. Please check back soon.", false);
});
