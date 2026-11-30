  /* REGISTER */
  const rf = $("registerForm");

  if (rf) rf.addEventListener("submit", async e => {
    e.preventDefault();

    if (!sb) return say(rf, NOT_READY);

    say(rf, "Creating account...");

    const { data, error } = await sb.auth.signUp({
      email: $("rEmail").value.trim(),
      password: $("rPass").value,

      options: {
        data: {
          full_name: $("rName").value.trim()
        },

        // Redirect to the deployed website's login page
        emailRedirectTo: new URL("login.html", window.location.href).href
      }
    });

    if (error) {
      return say(rf, "Registration failed: " + nice(error.message));
    }

    if (data.session) {
      location.href = "dashboard.html";
    } else {
      say(
        rf,
        "Account created successfully! Please check your email and confirm your account before logging in.",
        true
      );
    }
  });
