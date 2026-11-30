/* ==========================================================
   MAIN.JS - behaviour shared by every page.
   Every block checks the element exists first, so the same
   file is safe on all pages (no errors on pages without a slider).
   ========================================================== */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);

  /* ---------- 1. THEME + FONT SIZE (remembered between visits) ---------- */
  try { if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark"); } catch (e) { }
  window.toggleTheme = function () {
    document.body.classList.toggle("dark");
    try { localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light"); } catch (e) { }
  };
  let fontSize = 15;
  window.changeFont = function (n) {
    fontSize = Math.max(13, Math.min(19, fontSize + n));
    document.body.style.fontSize = fontSize + "px";
  };

  /* ---------- 2. MOBILE MENU + DROPDOWNS ---------- */
  window.toggleMenu = () => $("navLinks").classList.toggle("show");
  window.toggleDropdown = function (e) {
    if (window.innerWidth <= 760) { e.preventDefault(); e.currentTarget.parentElement.classList.toggle("open"); }
  };

  /* ---------- 3. SEARCH (searches ALL pages via SITE_PAGES in data.js) ---------- */
  window.toggleSearch = function () {
    $("searchPanel").classList.toggle("show"); $("searchInput").focus();
  };
  window.searchWebsite = function () {
    const q = $("searchInput").value.toLowerCase().trim(), out = $("searchResults");
    if (!q) { out.textContent = "Please enter a search term."; return; }
    const hits = SITE_PAGES.filter(p => (p.title + " " + p.keys).toLowerCase().includes(q));
    out.innerHTML = hits.length
      ? hits.map(p => `<a href="${p.url}">${p.title} →</a>`).join("")
      : "No matching page found.";
  };
  if ($("searchInput")) $("searchInput").addEventListener("keydown", e => { if (e.key === "Enter") searchWebsite(); });

  /* ---------- 4. NEWS TICKER (built from NOTICES, doubled for seamless loop) ---------- */
  /* esc() makes text from the database safe to show (blocks HTML injection) */
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function buildTicker() {
    if (!$("tickerTrack")) return;
    const items = NOTICES.map(n => `<a href="notices.html"><b>${esc(n.day)} ${esc(n.month)}</b>${esc(n.title)}</a>`).join("");
    $("tickerTrack").innerHTML = items + items;
  }
  buildTicker();

  /* ---------- 5. HERO SLIDER ---------- */
  const slides = document.querySelectorAll(".hero-slide");
  if (slides.length) {
    const heroEl = document.querySelector(".hero");
    const dots = document.querySelectorAll("#heroDots button");
    const content = document.querySelector(".hero-content");
    let idx = 0, timer, pausedHero = false;
    const startTimer = () => {
      clearInterval(timer);
      if (!pausedHero) timer = setInterval(() => showSlide(idx + 1), 5000);
    };
    window.showSlide = function (n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      const s = SLIDES[idx];
      $("heroTag").textContent = s[0];
      $("heroTitle").innerHTML = `${s[1]}<br><span class="accent">${s[2]}</span>`;
      $("heroDescription").textContent = s[3];
      $("heroCount").textContent = `0${idx + 1} / 0${slides.length}`;
      content.classList.remove("animate"); void content.offsetWidth; content.classList.add("animate"); /* replay text animation */
      startTimer();
    };
    window.moveSlide = n => showSlide(idx + n);
    dots.forEach((d, i) => d.onclick = () => showSlide(i));
    if (heroEl) {
      heroEl.addEventListener("mouseenter", () => { pausedHero = true; clearInterval(timer); });
      heroEl.addEventListener("mouseleave", () => { pausedHero = false; startTimer(); });
    }
    showSlide(0);
  }

  /* ---------- 6. PLACEMENT SLIDER (continuous) ---------- */
  const track = $("placementTrack");
  if (track) {
    const originals = Array.from(track.children);
    originals.forEach(card => {
      const clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });

    track.style.transition = "none";
    let pos = 0;
    let setWidth = 0;
    let paused = false;
    const speed = 0.9;   // bigger = faster

    const measure = () => {
      setWidth = track.children[originals.length].offsetLeft - track.children[0].offsetLeft;
    };
    measure();

    const wrap = () => {
      if (pos >= setWidth) pos -= setWidth;
      if (pos < 0) pos += setWidth;
    };

    const tick = () => {
      if (!paused) {
        pos += speed;
        wrap();
        track.style.transform = `translateX(${-pos}px)`;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    window.movePlacement = function (d) {
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      pos += d * step;
      wrap();
      track.style.transform = `translateX(${-pos}px)`;
    };

    track.addEventListener("mouseenter", () => (paused = true));
    track.addEventListener("mouseleave", () => (paused = false));
    track.addEventListener("touchstart", () => (paused = true), { passive: true });
    track.addEventListener("touchend", () => (paused = false));

    addEventListener("resize", measure);
  }
 

/* =========================================
   7. NOTICE BOARD - AUTO SCROLLING
========================================= */

let activeCat = "All";

/* Link shown under each notice: its attachment (only http/https allowed), else the university site */
function noticeLink(n) {
    const ok = /^https?:\/\//i.test(n.link || "");
    const href = ok ? n.link : "https://www.outr.ac.in/";
    const label = ok ? "VIEW ATTACHMENT ↗" : "CHECK UNIVERSITY WEBSITE ↗";
    return `<a href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
}

function renderNotices(cat = "All") {
    activeCat = cat;
    const list = $("noticeList");
    if (!list) return;

    const rows = cat === "All"
        ? NOTICES
        : NOTICES.filter(n => n.type === cat);

    // Generate notice HTML
    const noticeHTML = rows.map(n => `
        <div class="notice-item">
            <div class="notice-date">
                <strong>${esc(n.day)}</strong>
                ${esc(n.month)}
            </div>

            <div class="notice-info">
                <h4>
                    ${esc(n.title)}
                    ${n.isNew ? '<span class="new">NEW</span>' : ""}
                </h4>

                <p>${esc(n.type)}${n.fromDb ? "" : " · Demonstration content"}</p>

                ${noticeLink(n)}
            </div>
        </div>
    `).join("");

    // Handle empty categories
    if (!rows.length) {
        list.innerHTML = `
            <p class="notice-empty">
                No notices available in this category.
            </p>
        `;
        return;
    }

    // Create two identical groups for seamless scrolling
    list.innerHTML = `
        <div class="notice-track">
            <div class="notice-group">
                ${noticeHTML}
            </div>

            <div class="notice-group" aria-hidden="true" inert>
                ${noticeHTML}
            </div>
        </div>
    `;

    // Calculate scrolling speed
    requestAnimationFrame(() => {
        const track = list.querySelector(".notice-track");
        const firstGroup = list.querySelector(".notice-group");

        if (!track || !firstGroup) return;

        let contentHeight = firstGroup.scrollHeight;
        const viewportHeight = list.clientHeight;

        // Few notices: repeat them so the loop always fills the box and keeps scrolling
        if (contentHeight < viewportHeight) {
            const reps = Math.ceil(viewportHeight / contentHeight) + 1;
            list.querySelectorAll(".notice-group").forEach(g => { g.innerHTML = noticeHTML.repeat(reps); });
            contentHeight = firstGroup.scrollHeight;
        }

        // Approximately 25 pixels per second
        const duration = Math.max(18, contentHeight / 25);

        track.style.setProperty(
            "--notice-duration",
            `${duration}s`
        );

        track.classList.add("is-scrolling");
    });
}

// Category tab filtering
document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(t => {
            t.classList.remove("active");
        });

        tab.classList.add("active");

        renderNotices(tab.dataset.category);
    });
});

// Show all notices
window.showAllNotices = () => {
    const allTab = document.querySelector('[data-category="All"]');

    if (allTab) allTab.click();
};

// Initial rendering
renderNotices();

// Called by content.js when database notices arrive
window.refreshNotices = () => { buildTicker(); renderNotices(activeCat); };





  /* ---------- 8. STAT COUNTERS ---------- */
  const stats = document.querySelector(".stats");
  if (stats) {
    new IntersectionObserver((en, ob) => {
      if (!en[0].isIntersecting) return; ob.disconnect();
      document.querySelectorAll("[data-count]").forEach(c => {
        const target = +c.dataset.count, step = Math.max(1, Math.ceil(target / 35)); let n = 0;
        const t = setInterval(() => {
          n = Math.min(n + step, target); c.textContent = n + (target === 100 ? "+" : "");
          if (n >= target) clearInterval(t);
        }, 35);
      });
    }, { threshold: .4 }).observe(stats);
  }

  /* ---------- 9. LOGIN MODAL ---------- */
  const modal = $("loginModal");
  window.openLogin = () => modal.classList.add("show");
  window.closeLogin = () => modal.classList.remove("show");
  if (modal) modal.addEventListener("click", e => { if (e.target === modal) closeLogin(); });

  /* ---------- 10. DEMO FORMS (login, register, contact, feedback) ----------
     TODO Phase 2: replace the message below with a Supabase call.      */
  document.querySelectorAll("form[data-demo]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const msg = f.parentElement.querySelector(".form-msg");
    if (msg) msg.textContent = "Demo only - form works, but no backend is connected yet.";
  }));

  /* ---------- 11. NAVBAR SHADOW, BACK-TO-TOP, TAB SWITCH, YEAR ---------- */
  addEventListener("scroll", () => {
    $("topButton").classList.toggle("show", scrollY > 350);
    document.querySelector(".navbar").classList.toggle("scrolled", scrollY > 80);
  });
  window.showAuth = function (which) {          /* login.html tabs */
    ["loginPane", "registerPane"].forEach(id => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== which);
    });
    document.querySelectorAll(".auth-tabs .tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.pane === which);
    });
  };
  document.querySelectorAll(".nav-links a").forEach(a => a.addEventListener("click", () => {
    if (innerWidth <= 760 && !a.textContent.includes("▾")) $("navLinks").classList.remove("show");
  }));
  if ($("year")) $("year").textContent = new Date().getFullYear();
})();
