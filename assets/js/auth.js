/* ==========================================================
   AUTH.JS - login, role portal switcher, registration,
   contact form, and navbar button state.
   Compatible with existing Supabase backend (no schema changes).
   ========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const say = (form, text, good, isHtml) => {
    const m = form.parentElement.querySelector(".form-msg");
    if (!m) return;
    m.style.color = good ? "#1d7a3a" : "#c65c16";
    if (isHtml) m.innerHTML = text;
    else m.textContent = text;
  };
  const escHtml = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nice = m => /rate limit|429/i.test(m)
    ? "Too many attempts right now. Please wait a few minutes and try again, or contact the department office."
    : m;
  const NOT_READY = "Backend not connected yet: fill in assets/js/config.js (see README).";

  /* Menu button: "STUDENT LOGIN" -> "DASHBOARD" once logged in */
  (async () => {
    const btn = $("navLogin"); if (!btn) return;
    btn.onclick = () => location.href =
      localStorage.getItem("loggedIn") === "1" ? "dashboard.html" : "login.html";
    if (!sb) return;
    try {
      const { data: { session } } = await sb.auth.getSession();
      localStorage.setItem("loggedIn", session ? "1" : "0");
      btn.textContent = session ? "DASHBOARD ↗" : "STUDENT LOGIN ↗";
      btn.onclick = () => location.href = session ? "dashboard.html" : "login.html";
    } catch (e) { }
  })();

  /* Password show/hide toggles */
  document.querySelectorAll(".pw-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      const inp = $(btn.dataset.target);
      if (!inp) return;
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      btn.textContent = show ? "HIDE" : "SHOW";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  /* Portal role switcher (Student / Admin) */
  let selectedRole = "student";
  const ROLE_INFO = {
    student: {
      badge: "STUDENT PORTAL",
      title: "Student Access & Registration",
      desc: "Sign in to view your personalized student dashboard, department notices, syllabus downloads, and academic updates.",
      items: [
        "Instant access to notices & exam circulars",
        "Download syllabus, question papers & notes",
        "Verified email registration for MCA students"
      ],
      btn: "SIGN IN AS STUDENT",
      placeholder: "student@example.com",
      note: ""
    },
    admin: {
      badge: "ADMINISTRATOR CONSOLE",
      title: "Department Admin Sign In",
      desc: "Sign in with your administrator credentials to publish notices, manage faculty, courses, downloads, gallery, and user roles.",
      items: [
        "Full control over notices, events & gallery",
        "Manage faculty directory, courses & placements",
        "Review messages & oversee portal users"
      ],
      btn: "SIGN IN AS ADMIN",
      placeholder: "admin@outr.ac.in",
      note: "Admin access is restricted to authorized department administrators. Registration is only for student accounts."
    }
  };

  function setPortalRole(role) {
    if (role !== "admin") role = "student";
    selectedRole = role;
    const cfg = ROLE_INFO[role];
    document.querySelectorAll(".role-btn").forEach(b => {
      const on = b.dataset.role === role;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    if ($("authRoleBadge")) $("authRoleBadge").textContent = cfg.badge;
    if ($("authRoleTitle")) $("authRoleTitle").textContent = cfg.title;
    if ($("authRoleDesc")) $("authRoleDesc").textContent = cfg.desc;
    if ($("authRoleList")) $("authRoleList").innerHTML = cfg.items.map(t => `<li>${t}</li>`).join("");
    if ($("loginSubmitBtn")) $("loginSubmitBtn").textContent = cfg.btn;
    if ($("lEmail")) $("lEmail").placeholder = cfg.placeholder;
    const tabs = $("authTabs");
    if (tabs) tabs.classList.toggle("hidden", role === "admin");
    if (role === "admin" && window.showAuth) window.showAuth("loginPane");
    const note = $("roleNote");
    if (note) {
      note.textContent = cfg.note;
      note.classList.toggle("hidden", !cfg.note);
    }
  }

  document.querySelectorAll(".role-btn").forEach(b => {
    b.addEventListener("click", () => setPortalRole(b.dataset.role));
  });

  if (document.querySelector(".role-switcher")) {
    const params = new URLSearchParams(location.search);
    const reqRole = params.get("role");
    const reqTab = params.get("tab");
    if (reqRole) setPortalRole(reqRole);
    if (reqTab === "register" && selectedRole === "student" && window.showAuth) window.showAuth("registerPane");
  }

  /* LOGIN */
  const lf = $("loginForm");
  if (lf) lf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(lf, NOT_READY);
    const btn = $("loginSubmitBtn");
    const email = $("lEmail").value.trim();
    if (btn) btn.disabled = true;
    say(lf, "Signing in...", true);
    const { error } = await sb.auth.signInWithPassword({
      email,
      password: $("lPass").value
    });
    if (error) {
      if (btn) btn.disabled = false;
      if (/email not confirmed/i.test(error.message || "")) {
        const resendUrl = `verify.html?sent=1&email=${encodeURIComponent(email)}`;
        return say(lf, `Please verify your email address before signing in. <a href="${resendUrl}" style="color:var(--navy);text-decoration:underline;font-weight:bold">Resend verification link →</a>`, false, true);
      }
      return say(lf, "Login failed: " + nice(error.message));
    }
    localStorage.setItem("loggedIn", "1");
    const s = await getSession();
    const role = (s && s.profile && s.profile.role) || "student";
    if (role === "admin") {
      say(lf, "Signed in as Admin! Opening Admin Console...", true);
      setTimeout(() => { location.href = "admin.html"; }, 650);
      return;
    }
    if (selectedRole === "admin") {
      say(lf, "Signed in as Student. This account does not have Admin privileges — opening Student Dashboard...", true);
      setTimeout(() => { location.href = "dashboard.html"; }, 1400);
      return;
    }
    say(lf, "Signed in successfully! Opening Student Dashboard...", true);
    setTimeout(() => { location.href = "dashboard.html"; }, 650);
  });

  /* REGISTER */
  const rf = $("registerForm");
  if (rf) rf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(rf, NOT_READY);
    const btn = $("regSubmitBtn");
    const fullName = $("rName").value.trim();
    const email = $("rEmail").value.trim();
    if (btn) btn.disabled = true;
    say(rf, "Creating account...", true);
    const emailRedirectTo = new URL("verify.html", location.href).href;
    const { data, error } = await sb.auth.signUp({
      email,
      password: $("rPass").value,
      options: {
        data: { full_name: fullName },
        emailRedirectTo
      }
    });
    if (error) {
      if (btn) btn.disabled = false;
      return say(rf, "Registration failed: " + nice(error.message));
    }
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      if (btn) btn.disabled = false;
      return say(rf, `An account for <strong>${escHtml(email)}</strong> is already registered. Please sign in or use Forgot Password.`, false, true);
    }
    if (data.session) {
      localStorage.setItem("loggedIn", "1");
      location.href = "verify.html?verified=1";
    } else {
      location.href = `verify.html?sent=1&email=${encodeURIComponent(email)}&name=${encodeURIComponent(fullName)}`;
    }
  });

  /* CONTACT / FEEDBACK -> saved in the "messages" table */
  const cf = $("contactForm");
  if (cf) cf.addEventListener("submit", async e => {
    e.preventDefault(); if (!sb) return say(cf, NOT_READY);
    if ($("cWebsite").value) return;
    say(cf, "Sending...");
    const { error } = await sb.from("messages").insert({
      name: $("cName").value.trim(), email: $("cEmail").value.trim(),
      kind: $("cType").value, body: $("cMsg").value.trim()
    });
    if (error) return say(cf, "Could not send: " + error.message);
    cf.reset(); say(cf, "Thank you! Your message has been received.", true);
  });
})();
