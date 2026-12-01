/* ==========================================================
   VERIFY.JS - handles email verification confirmation &
   "Thank You for Registering" states on verify.html.
   Works directly with existing Supabase Auth (no backend edits).
   ========================================================== */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const escHtml = window.esc || (s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const panes = ["vWait", "vSent", "vSuccess", "vBad"];
  let settled = false;

  const showPane = activeId => {
    settled = true;
    panes.forEach(id => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== activeId);
    });
  };

  const say = (el, text, good) => {
    if (!el) return;
    el.style.color = good ? "#1d7a3a" : "#c65c16";
    el.textContent = text;
  };

  const nice = m => /rate limit|429|too many/i.test(m || "")
    ? "Too many requests right now. Please wait a few minutes and try again."
    : (m || "Something went wrong. Please try again.");

  const hash = window.__VERIFY_HASH || location.hash || "";
  const search = window.__VERIFY_SEARCH || location.search || "";
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));

  /* Resend verification handler used by both #vSent and #vBad */
  function wireResend(formId, inputId, msgId) {
    const form = $(formId), inp = $(inputId), out = $(msgId);
    if (!form || !inp) return;
    const prefill = params.get("email");
    if (prefill) inp.value = prefill;
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!window.sb) return say(out, "Backend not connected yet (see assets/js/config.js).");
      const btn = form.querySelector("button");
      const email = inp.value.trim();
      if (!email) return;
      btn.disabled = true;
      say(out, "Sending verification email...", true);
      const { error } = await sb.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: new URL("verify.html", location.href).href }
      });
      btn.disabled = false;
      if (error) return say(out, nice(error.message));
      say(out, `Verification email sent to ${email}. Please check your inbox and spam folder.`, true);
    });
  }

  wireResend("resendSentForm", "resendSentEmail", "resendSentMsg");
  wireResend("resendBadForm", "resendBadEmail", "resendBadMsg");

  function showSentScreen() {
    const email = params.get("email");
    const name = params.get("name");
    if (name && $("vSentName")) $("vSentName").textContent = ", " + name;
    if (email && $("vSentEmail")) {
      $("vSentEmail").textContent = email;
      $("vSentEmail").classList.remove("hidden");
    }
    showPane("vSent");
  }

  function showBadScreen(reason) {
    if (reason && $("vBadLead")) {
      $("vBadLead").textContent = reason + " If you already confirmed your email, you can sign in directly below.";
    }
    showPane("vBad");
  }

  async function showVerifiedScreen(sessionUser) {
    let user = sessionUser;
    let role = "student";
    if (window.getSession) {
      try {
        const s = await getSession();
        if (s && s.user) {
          user = s.user;
          role = (s.profile && s.profile.role) || "student";
        }
      } catch (e) { }
    }
    const fullName = user && user.user_metadata && user.user_metadata.full_name;
    if (fullName && $("vSuccessLead")) {
      $("vSuccessLead").innerHTML = `Welcome, <strong>${escHtml(fullName)}</strong>! Your email has been verified and your <strong>Department of MCA, OUTR Bhubaneswar</strong> account is now active.`;
    }
    if (user && user.email && $("vVerifiedEmail")) {
      $("vVerifiedEmail").textContent = user.email;
      $("vVerifiedEmail").classList.remove("hidden");
    }
    if ($("vDashBtn")) {
      $("vDashBtn").href = role === "admin" ? "admin.html" : "dashboard.html";
    }
    try { localStorage.setItem("loggedIn", user ? "1" : "0"); } catch (x) { }
    showPane("vSuccess");
  }

  /* Decide which state to show */
  if (params.get("sent") === "1") {
    showSentScreen();
    return;
  }

  const errDesc = hashParams.get("error_description") || params.get("error_description");
  if (/error=|error_code=/.test(hash) || params.get("error") || hashParams.get("error")) {
    showBadScreen(errDesc ? errDesc.replace(/\+/g, " ") : "");
    return;
  }

  if (params.get("verified") === "1") {
    showVerifiedScreen(null);
    return;
  }

  if (!window.sb) {
    showSentScreen();
    return;
  }

  const tokenHash = params.get("token_hash");
  const otpType = params.get("type") || "signup";
  const authCode = params.get("code");
  const hasToken = /access_token=|type=signup|type=email/.test(hash) || !!authCode || !!tokenHash;

  sb.auth.onAuthStateChange((ev, session) => {
    if (settled) return;
    if ((ev === "INITIAL_SESSION" || ev === "SIGNED_IN" || ev === "TOKEN_REFRESHED" || ev === "USER_UPDATED") && session) {
      showVerifiedScreen(session.user);
    }
  });

  (async () => {
    /* 1. Handle direct token_hash links (e.g. custom email templates) */
    if (tokenHash) {
      const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
      if (!settled) {
        if (error) return showBadScreen(error.message);
        if (data && (data.session || data.user)) return showVerifiedScreen(data.user || (data.session && data.session.user));
      }
    }

    /* 2. Check immediate session (handles INITIAL_SESSION race) */
    const first = await sb.auth.getSession();
    if (!settled && first.data && first.data.session) {
      return showVerifiedScreen(first.data.session.user);
    }

    /* 3. Handle PKCE ?code= if detectSessionInUrl didn't exchange it automatically */
    if (authCode && !settled) {
      const { data, error } = await sb.auth.exchangeCodeForSession(authCode);
      if (!settled) {
        if (data && data.session) return showVerifiedScreen(data.session.user);
        if (error && !/both auth code and code verifier/i.test(error.message || "")) {
          return showBadScreen(error.message);
        }
      }
    }

    /* 4. Poll briefly for implicit hash / async exchange on slower connections */
    if (hasToken) {
      for (let i = 0; i < 12; i++) {
        await new Promise(r => setTimeout(r, 400));
        if (settled) return;
        const { data: { session } } = await sb.auth.getSession();
        if (session) return showVerifiedScreen(session.user);
      }
      if (!settled) {
        showBadScreen("We could not complete automatic verification in this browser (the link may have expired, been used already, or been opened in a different browser).");
      }
    } else if (!settled) {
      showSentScreen();
    }
  })();
})();
