var note = document.getElementById("note");
document.querySelectorAll("[data-login]").forEach(function (b) {
  b.addEventListener("click", function () { note.showModal(); });
});
document.getElementById("close").addEventListener("click", function () { note.close(); });
