/* ==========================================================
   AUTH.JS - login, registration, contact form, menu button.
   ========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const say = (form, text, good) => {                 /* show a message under a form */
    const m = form.parentElement.querySelector(".form-msg");
    m.style.color = good ? "#1d7a3a" : "#c65c16"; m.textContent = text;
  };
  /* Turn technical Supabase errors into plain language */
  const nice = m => /rate limit|429/i.test(m) ? "Too many attempts right now. Please wait a few minutes and try again, or contact the department office." : m;
  const NOT_READY = "Backend not connected yet: fill in assets/js/config.js (see README).";

  /* Menu button: "STUDENT LOGIN" -> "DASHBOARD" once logged in */
  (async () => {
    const btn = $("navLogin"); if (!btn) return;
    btn.onclick = () => location.href =
      localStorage.getItem("loggedIn") === "1" ? "dashboard.html" : "login.html";
    if (!sb) return;
    const { data: { session } } = await sb.auth.getSession();   /* reads the browser, no database call */
    localStorage.setItem("loggedIn", session ? "1" : "0");
    btn.textContent = session ? "DASHBOARD ↗" : "STUDENT LOGIN ↗";
    btn.onclick = () => location.href = session ? "dashboard.html" : "login.html";
  })();
