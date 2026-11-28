/* ==========================================================
   SUPABASE CLIENT - creates ONE connection used by all pages.
   window.sb stays null if config.js is not filled in, and every
   other script checks for that, so the site never breaks.
   ========================================================== */
(function () {
  const ok = window.supabase && !String(window.SUPABASE_URL).includes("YOUR_");
  window.sb = ok ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;

  /* Escape text from the database before putting it in HTML (blocks XSS). */
  window.esc = s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Returns { user, profile } or null when nobody is logged in. */
  window.getSession = async function () {
    if (!sb) return null;
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const { data: profile } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
    return { user: session.user, profile: profile || { role: "student" } };
  };
    window.logout = async () => {
    localStorage.setItem("loggedIn", "0");
    await sb.auth.signOut();
    location.href = "index.html";
  };
})();
