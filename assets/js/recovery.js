/* ==========================================================
   RECOVERY.JS - forgot-password and reset-password pages.
   Flow: forgot page asks Supabase to email a link ->
   the link opens reset-password.html with a short-lived recovery
   session in the address bar -> user saves a new password.
   ========================================================== */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const say = (el, text, good) => { el.style.color = good ? "#1d7a3a" : "#c65c16"; el.textContent = text; };
  const nice = m => /rate limit|429|too many/i.test(m || "")
    ? "Too many requests right now. Please wait a few minutes and try again." : (m || "Something went wrong. Please try again.");
  const NOT_READY = "The login service is not connected yet (see assets/js/config.js).";

  /* ---------- Page 1: ask for the email ---------- */
  const ff = $("forgotForm");
  if (ff) ff.addEventListener("submit", async e => {
    e.preventDefault(); const out = $("fpMsg");
    if (!window.sb) return say(out, NOT_READY);
    const btn = ff.querySelector("button"); btn.disabled = true; say(out, "Sending...", true);
    const redirectTo = new URL("reset-password.html", location.href).href;     /* must be allowed in Supabase -> Auth -> URL Configuration */
    const { error } = await sb.auth.resetPasswordForEmail($("fpEmail").value.trim(), { redirectTo });
    btn.disabled = false;
    if (error) return say(out, nice(error.message));
    /* Same message whether or not the email exists, so nobody can probe which emails are registered */
    say(out, "If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.", true);
    ff.reset();
  });

  /* ---------- Page 2: choose the new password ---------- */
  const rf = $("resetForm");
  if (rf) {
    const out = $("rpMsg"); let shown = false;
    const showForm = () => { if (shown) return; shown = true; $("rpWait").classList.add("hidden"); $("rpBad").classList.add("hidden"); $("rpForm").classList.remove("hidden"); };
    const showBad = () => { if (shown) return; $("rpWait").classList.add("hidden"); $("rpBad").classList.remove("hidden"); };
    if (!window.sb) { $("rpWait").classList.add("hidden"); say(out, NOT_READY); }
    else {
      const hash = window.__RECOVERY_HASH || location.hash || "";
      const params = new URLSearchParams(location.search || "");
      const tokenHash = params.get("token_hash");
      const code = params.get("code");
      if (/error=|error_code=/.test(hash) || params.get("error")) showBad();   /* expired or already-used link */
      sb.auth.onAuthStateChange((ev, session) => {
        if (ev === "PASSWORD_RECOVERY" || ((ev === "INITIAL_SESSION" || ev === "SIGNED_IN") && session && /type=recovery/.test(hash))) {
          showForm();
        }
      });
      (async () => {
        if (tokenHash && (params.get("type") || "recovery") === "recovery") {
          const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
          if (error) return showBad();
          if (data && (data.session || data.user)) return showForm();
        }
        if (code) {
          const { data } = await sb.auth.exchangeCodeForSession(code);
          if (data && data.session) return showForm();
        }
        for (let i = 0; i < 8; i++) {
          if (shown) return;
          const { data: { session } } = await sb.auth.getSession();
          if (session && (/type=recovery/.test(hash) || code || tokenHash)) return showForm();
          await new Promise(r => setTimeout(r, 350));
        }
        if (!shown) showBad();
      })();

      rf.addEventListener("submit", async e => {
        e.preventDefault();
        const p1 = $("rpPass").value, p2 = $("rpPass2").value;
        if (p1.length < 8) return say(out, "Password must be at least 8 characters.");
        if (p1 !== p2) return say(out, "The two passwords do not match.");
        const btn = rf.querySelector("button"); btn.disabled = true; say(out, "Saving...", true);
        const { error } = await sb.auth.updateUser({ password: p1 });
        if (error) { btn.disabled = false; return say(out, nice(error.message)); }
        say(out, "Password changed. Redirecting you to the login page...", true);
        try { localStorage.setItem("loggedIn", "0"); } catch (x) { }
        await sb.auth.signOut();                                                  /* make them log in with the new password */
        setTimeout(() => location.href = "login.html", 2200);
      });
    }
  }
})();
