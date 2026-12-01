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

  /* ---------- 5. HERO SLIDER, EXPLORER TRACKS & TYPING HIGHLIGHT ---------- */
  const trackData = [
    {
      title: "Distributed Systems & AI Labs",
      badge: "Core Track",
      text: "Hands-on training in cloud architectures, machine learning, DBMS, and scalable computing.",
      tags: ["Algorithms", "DBMS", "Cloud & AI"]
    },
    {
      title: "Full-Stack & Software Engineering",
      badge: "Applied Dev",
      text: "Production web technologies, APIs, operating systems, and semester-long team software projects.",
      tags: ["Java & Python", "Web Tech", "DevOps"]
    },
    {
      title: "Research, Seminars & Innovation",
      badge: "MCA Final Year",
      text: "Faculty-guided dissertations, IEEE-aligned technical seminars, and industry placement readiness.",
      tags: ["Minor Project", "Dissertation", "Placements"]
    }
  ];

  const syncTrackTab = i => {
    const tTabs = document.querySelectorAll("#heroTrackTabs .hero-track-tab");
    if (!tTabs.length) return;
    const item = trackData[i % trackData.length];
    tTabs.forEach((b, bi) => {
      const on = bi === (i % trackData.length);
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    if ($("heroTrackTitle")) $("heroTrackTitle").textContent = item.title;
    if ($("heroTrackBadge")) $("heroTrackBadge").textContent = item.badge;
    if ($("heroTrackText")) $("heroTrackText").textContent = item.text;
    if ($("heroTrackTags")) {
      $("heroTrackTags").innerHTML = item.tags.map(t => `<span>${esc(t)}</span>`).join("");
    }
  };

  document.querySelectorAll("#heroTrackTabs .hero-track-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      const n = Number(btn.dataset.track || 0);
      syncTrackTab(n);
      if (window.showSlide) window.showSlide(n);
    });
  });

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
      const targetSlide = slides[idx];
      if (targetSlide && targetSlide.dataset.bg && !targetSlide.style.backgroundImage) {
        targetSlide.style.backgroundImage = `url('${targetSlide.dataset.bg}')`;
      }
      slides.forEach((s, i) => s.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      syncTrackTab(idx);
      const s = typeof SLIDES !== "undefined" ? SLIDES[idx] : null;
      if (s && $("heroTag")) $("heroTag").textContent = s[0];
      if (s && $("heroTitle")) $("heroTitle").innerHTML = `${s[1]}<br><span class="accent">${s[2]}</span>`;
      if (s && $("heroDescription")) $("heroDescription").textContent = s[3];
      if ($("heroCount")) $("heroCount").textContent = `0${idx + 1} / 0${slides.length}`;
      if (content) {
        content.classList.remove("animate"); void content.offsetWidth; content.classList.add("animate");
      }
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

  const typedEl = $("heroTyped");
  if (typedEl) {
    const phrases = [
      "Next-Gen Cloud & Distributed Architectures",
      "Artificial Intelligence & Machine Learning",
      "Full-Stack Software Engineering",
      "Algorithms, Systems & Applied Research"
    ];
    let pIdx = 0, cIdx = phrases[0].length, deleting = false;
    const stepType = () => {
      const word = phrases[pIdx];
      if (!deleting) {
        cIdx++;
        typedEl.textContent = word.slice(0, cIdx);
        if (cIdx >= word.length) {
          deleting = true;
          return setTimeout(stepType, 2200);
        }
        return setTimeout(stepType, 42);
      } else {
        cIdx--;
        typedEl.textContent = word.slice(0, Math.max(2, cIdx));
        if (cIdx <= 2) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          return setTimeout(stepType, 260);
        }
        return setTimeout(stepType, 24);
      }
    };
    setTimeout(() => { deleting = true; stepType(); }, 2600);
  }

  /* ---------- 6. PLACEMENT SLIDER (continuous) ---------- */
  const track = $("placementTrack");
  if (track) {
    track.style.transition = "none";
    let pos = 0;
    let setWidth = 0;
    let paused = false;
    const speed = 0.9;   // bigger = faster

    const measure = () => {
      const count = Number(track.dataset.origCount || 0);
      if (count > 0 && track.children[count]) {
        setWidth = track.children[count].offsetLeft - track.children[0].offsetLeft;
      } else {
        setWidth = track.scrollWidth / 2;
      }
    };

    const prepareTrack = () => {
      track.querySelectorAll("[data-clone='1']").forEach(el => el.remove());
      const originals = Array.from(track.children);
      track.dataset.origCount = String(originals.length);
      originals.forEach(card => {
        const clone = card.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.setAttribute("data-clone", "1");
        track.appendChild(clone);
      });
      pos = 0;
      measure();
    };
    prepareTrack();
    window.refreshPlacements = prepareTrack;

    const wrap = () => {
      if (!setWidth) return;
      if (pos >= setWidth) pos -= setWidth;
      if (pos < 0) pos += setWidth;
    };

    const tick = () => {
      if (!paused && setWidth > 0) {
        pos += speed;
        wrap();
        track.style.transform = `translateX(${-pos}px)`;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    window.movePlacement = function (d) {
      if (track.children.length < 2) return;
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

// Category tab filtering (scoped to notice tabs so auth/other .tab buttons are untouched)
document.querySelectorAll("#noticeTabs .tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll("#noticeTabs .tab").forEach(t => {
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

function syncHeroLatestNotice() {
    const el = $("heroLatestNotice");
    if (!el || typeof NOTICES === "undefined" || !NOTICES.length) return;
    el.textContent = NOTICES[0].title;
}

// Initial rendering
renderNotices();
syncHeroLatestNotice();

// Called by content.js when database notices arrive
window.refreshNotices = () => { buildTicker(); renderNotices(activeCat); syncHeroLatestNotice(); };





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
    const topBtn = $("topButton");
    const navBar = document.querySelector(".navbar");
    if (topBtn) topBtn.classList.toggle("show", scrollY > 350);
    if (navBar) navBar.classList.toggle("scrolled", scrollY > 80);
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
