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

  /* LOGIN */
  const lf = $("loginForm");
  if (lf) lf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(lf, NOT_READY);
    say(lf, "Signing in...");
    const { error } = await sb.auth.signInWithPassword({ email: $("lEmail").value.trim(), password: $("lPass").value });
    if (error) return say(lf, "Login failed: " + nice(error.message));
    const s = await getSession();
    location.href = s.profile.role === "admin" ? "admin.html" : "dashboard.html";
  });

  /* REGISTER */
  const rf = $("registerForm");
  if (rf) rf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(rf, NOT_READY);
    say(rf, "Creating account...");
    const { data, error } = await sb.auth.signUp({
      email: $("rEmail").value.trim(), password: $("rPass").value,
      options: { data: { full_name: $("rName").value.trim() } }   /* trigger copies this into profiles */
    });
    if (error) return say(rf, "Registration failed: " + nice(error.message));
    if (data.session) location.href = "dashboard.html";
    else say(rf, "Account created. Check your email to confirm, then log in.", true);
  });

  /* CONTACT / FEEDBACK -> saved in the "messages" table */
  const cf = $("contactForm");
  if (cf) cf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(cf, NOT_READY);
    if ($("cWebsite").value) return;                    /* honeypot: bots fill this hidden field */
    say(cf, "Sending...");
    const { error } = await sb.from("messages").insert({
      name: $("cName").value.trim(), email: $("cEmail").value.trim(),
      kind: $("cType").value, body: $("cMsg").value.trim() });
    if (error) return say(cf, "Could not send: " + error.message);
    cf.reset(); say(cf, "Thank you! Your message has been received.", true);
  });
})(); 
