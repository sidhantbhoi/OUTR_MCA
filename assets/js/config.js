/* ==========================================================
   CONFIG - paste your two Supabase values here (Phase 2).
   Supabase dashboard -> Project Settings -> API
   - Project URL
   - anon public key   (safe to put in website code)
   NEVER paste the "service_role" key here.
   While these still say YOUR_..., the site runs in static/demo mode.
   ========================================================== */
window.SUPABASE_URL = "https://mapdkxnytbgoeinnvlks.supabase.co";
window.SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hcGRreG55dGJnb2Vpbm52bGtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzczNjMsImV4cCI6MjExMTQxMzM2M30.kR4ERMeUNjvrXM9zfWGmrjHHouInwKUieDBz3QngqcY";


/* Instant menu-button state: runs before the Supabase library loads */
(function () {
  var b = document.getElementById("navLogin");
  if (b && localStorage.getItem("loggedIn") === "1") b.textContent = "DASHBOARD ↗";
})();