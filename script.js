document.getElementById("wl").addEventListener("submit",function(e){
  e.preventDefault();
  var n=document.getElementById("name").value.trim();
  if(n)document.getElementById("msg").textContent="Thanks, "+n+". You’re on the list.";
});
