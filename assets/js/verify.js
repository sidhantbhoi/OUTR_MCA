/* ==========================================================
   VERIFY.JS - handles email verification confirmation &
   "Thank You for Registering" states on verify.html.
   Works directly with existing Supabase Auth (no backend edits).
   ========================================================== */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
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

  async function showVerifiedScreen(sessionUser) {
    let user = sessionUser;
    let role = "student";
    if (window.getSession) {
      const s = await getSession();
      if (s && s.user) {
        user = s.user;
        role = (s.profile && s.profile.role) || "student";
      }
    }
    const fullName = user && user.user_metadata && user.user_metadata.full_name;
    if (fullName && $("vSuccessLead")) {
      $("vSuccessLead").innerHTML = `Welcome, <strong>${esc(fullName)}</strong>! Your email has been verified and your <strong>Department of MCA, OUTR Bhubaneswar</strong> account is now active.`;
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

  if (/error=|error_code=/.test(hash) || params.get("error")) {
    showPane("vBad");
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

  const hasToken = /access_token=|type=signup|type=email/.test(hash) || params.has("code");

  sb.auth.onAuthStateChange((ev, session) => {
    if (settled) return;
    if ((ev === "SIGNED_IN" || ev === "USER_UPDATED") && session) {
      showVerifiedScreen(session.user);
    }
  });

  setTimeout(async () => {
    if (settled) return;
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      showVerifiedScreen(session.user);
    } else if (hasToken) {
      showPane("vBad");
    } else {
      showSentScreen();
    }
  }, 1500);
})();
