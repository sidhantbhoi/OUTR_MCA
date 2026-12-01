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


/* Instant menu-button state & Supabase auth redirect safety (runs before supabase-js) */
(function () {
  var b = document.getElementById("navLogin");
  if (b && localStorage.getItem("loggedIn") === "1") b.textContent = "DASHBOARD ↗";

  /* If Supabase falls back to the Site URL (index.html) instead of verify.html or reset-password.html,
     forward the auth parameters before supabase-client.js parses and strips them. */
  var page = (location.pathname.replace(/\/+$/, "").split("/").pop() || "index.html").toLowerCase().replace(/\.html$/, "");
  if (page !== "verify" && page !== "reset-password") {
    var h = location.hash || "", q = location.search || "", both = h + "&" + q;
    if (/type=recovery/i.test(both)) {
      location.replace("reset-password.html" + q + h);
    } else if (/(?:^|[?#&])(code=|token_hash=|access_token=|error_code=|type=signup|type=email)/i.test(both)) {
      location.replace("verify.html" + q + h);
    }
  }
})();