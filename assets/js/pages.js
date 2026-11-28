/* ==========================================================
   PAGES.JS - fills the Programme, Downloads, Events and Gallery
   pages from the Supabase database. Each block runs only if its
   page element exists, so the file is safe to load anywhere.
   If the database is unreachable the page shows a clear message
   instead of staying blank (Programme shows sample subjects).
   ========================================================== */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const E = s => (window.esc ? window.esc(s) : String(s ?? ""));
  const safeUrl = u => (/^https?:\/\//i.test(u || "") ? u : "");   /* blocks javascript: links */
  const MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];

  /* Returns an array (maybe empty) or null if the request failed / no connection */
  async function load(table, order) {
    if (!window.sb) return null;
    try {
      let q = sb.from(table).select("*");
      order.forEach(o => q = q.order(o[0], { ascending: o[1] }));
      const { data, error } = await q;
      return error ? null : (data || []);
    } catch (e) { return null; }
  }
  const empty = t => `<div class="p4-empty">${t}</div>`;
  const failed = "Could not load this content right now. Please check your connection and try again later.";

  /* Reusable chip filter: builds buttons into `box`, calls onPick(value) */
  function chips(box, items, onPick, start) {
    box.innerHTML = items.map(([v, label]) =>
      `<button type="button" class="chip${v === start ? " active" : ""}" data-v="${E(v)}">${E(label)}</button>`).join("");
    box.addEventListener("click", e => {
      const b = e.target.closest(".chip"); if (!b) return;
      box.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === b));
      onPick(b.dataset.v);
    });
  }

  /* ================= PROGRAMME & SYLLABUS ================= */
  if ($("courseRoot")) (async () => {
    /* Shown ONLY while the admin has not entered the real subjects. Replace via Admin -> Programme subjects. */
    const SAMPLE = [
      [1,"MCA101","Programming and Problem Solving","Theory",4],[1,"MCA102","Data Structures","Theory",4],[1,"MCA103","Computer Organisation and Architecture","Theory",4],
      [1,"MCA104","Discrete Mathematics","Theory",3],[1,"MCA105","Data Structures Lab","Practical",2],[1,"MCA106","Programming Lab","Practical",2],
      [2,"MCA201","Database Management Systems","Theory",4],[2,"MCA202","Operating Systems","Theory",4],[2,"MCA203","Object Oriented Programming","Theory",4],
      [2,"MCA204","Computer Networks","Theory",3],[2,"MCA205","DBMS Lab","Practical",2],[2,"MCA206","Web Technology Lab","Practical",2],
      [3,"MCA301","Software Engineering","Theory",4],[3,"MCA302","Design and Analysis of Algorithms","Theory",4],[3,"MCA303","Elective I","Elective",3],
      [3,"MCA304","Elective II","Elective",3],[3,"MCA305","Mini Project","Project",4],
      [4,"MCA401","Elective III","Elective",3],[4,"MCA402","Seminar","Project",2],[4,"MCA403","Major Project and Viva","Project",16]
    ].map((r, i) => ({ id: "s" + i, semester: r[0], code: r[1], title: r[2], kind: r[3], credits: r[4] }));

    let rows = await load("courses", [["semester", true], ["sort_order", true], ["id", true]]);
    let sample = false;
    if (!rows || !rows.length) {
      rows = SAMPLE; sample = true;
      $("courseNote").innerHTML = `<div class="p4-note"><strong>Sample structure.</strong> The official subject list has not been entered yet,
        so a typical MCA layout is shown. Please verify with the university's approved syllabus.</div>`;
    }
    const render = sem => {
      const sems = [1, 2, 3, 4].filter(n => sem === "all" || String(n) === sem);
      const html = sems.map(n => {
        const list = rows.filter(r => r.semester === n); if (!list.length) return "";
        const total = list.reduce((a, r) => a + (Number(r.credits) || 0), 0);
        return `<div class="sem-block"><h3>Semester ${n}<span>${list.length} subjects${total ? " · " + total + " credits" : ""}</span></h3>
          <div style="overflow-x:auto"><table class="course-table"><thead><tr><th class="hide-sm">Code</th><th>Subject</th><th>Type</th><th class="num">Credits</th></tr></thead><tbody>
          ${list.map(r => `<tr><td class="hide-sm">${E(r.code || "")}</td><td>${E(r.title)}</td>
            <td><span class="kind ${E(r.kind)}">${E(r.kind)}</span></td><td class="num">${Number(r.credits) ? E(r.credits) : "-"}</td></tr>`).join("")}
          </tbody></table></div></div>`;
      }).join("");
      $("courseRoot").innerHTML = html || empty("No subjects listed for this semester yet.");
    };
    chips($("semChips"), [["all", "All semesters"], ["1", "Semester 1"], ["2", "Semester 2"], ["3", "Semester 3"], ["4", "Semester 4"]], render, "all");
    render("all");
  })();

  /* ================= DOWNLOADS ================= */
  if ($("dlRoot")) (async () => {
    const rows = await load("downloads", [["created_at", false]]);
    if (rows === null) { $("dlRoot").innerHTML = empty(failed); return; }
    const CATS = ["Syllabus", "Question Paper", "Circular", "Study Material", "Form", "Other"];
    const fromUrl = new URLSearchParams(location.search).get("cat");
    const st = { cat: CATS.includes(fromUrl) ? fromUrl : "all", sem: "", q: "" };
    const ext = u => (String(u).split("?")[0].split(".").pop() || "").toUpperCase().slice(0, 4);
    const render = () => {
      const q = st.q.toLowerCase();
      const list = rows.filter(r => (st.cat === "all" || r.category === st.cat) &&
        (!st.sem || String(r.semester) === st.sem) &&
        (!q || (r.title + " " + (r.subject || "")).toLowerCase().includes(q)));
      $("dlRoot").innerHTML = !rows.length ? empty("No documents have been uploaded yet. Please check back soon.")
        : !list.length ? empty("No documents match your filters.")
        : list.map(r => { const u = safeUrl(r.file_url);
            return `<div class="dl-item"><div class="dl-main"><h4>${E(r.title)}</h4>
              <p><span class="dl-badge">${E(r.category)}</span>${r.semester ? "Semester " + E(r.semester) + " · " : ""}${r.subject ? E(r.subject) + " · " : ""}${E(new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }))}</p></div>
              ${u ? `<a class="btn" href="${E(u)}" target="_blank" rel="noopener">DOWNLOAD ${E(ext(u))} ↗</a>` : ""}</div>`; }).join("");
    };
    chips($("dlChips"), [["all", "All"]].concat(CATS.map(c => [c, c])), v => { st.cat = v; render(); }, st.cat);
    $("dlSem").onchange = e => { st.sem = e.target.value; render(); };
    $("dlSearch").oninput = e => { st.q = e.target.value.trim(); render(); };
    render();
  })();

  /* ================= EVENTS ================= */
  if ($("eventRoot")) (async () => {
    const rows = await load("events", [["event_date", false], ["id", false]]);
    if (rows === null) { $("eventRoot").innerHTML = empty(failed); return; }
    if (!rows.length) { $("eventRoot").innerHTML = empty("No events have been published yet. Please check back soon."); return; }
    const now = new Date(); const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const upcoming = rows.filter(r => r.event_date >= today).reverse();     /* soonest first */
    const past = rows.filter(r => r.event_date < today);                      /* newest first */
    const card = (r, isPast) => { const d = new Date(r.event_date + "T00:00:00"), img = safeUrl(r.image_url);
      return `<article class="event-card${isPast ? " past" : ""}">${img ? `<img src="${E(img)}" alt="${E(r.title)}" loading="lazy">` : ""}
        <div class="event-body"><div class="event-date"><strong>${String(d.getDate()).padStart(2, "0")}</strong><small>${MONTHS[d.getMonth()]} ${d.getFullYear()}</small></div>
        <div><h3>${E(r.title)}</h3>${r.venue ? `<p class="venue">${E(r.venue)}</p>` : ""}${r.description ? `<p>${E(r.description)}</p>` : ""}</div></div></article>`; };
    $("eventRoot").innerHTML =
      `<h3 class="p4-sub" style="margin-top:0">Upcoming events</h3>` +
      (upcoming.length ? `<div class="event-grid">${upcoming.map(r => card(r, false)).join("")}</div>` : empty("No upcoming events right now.")) +
      (past.length ? `<h3 class="p4-sub">Past events</h3><div class="event-grid">${past.map(r => card(r, true)).join("")}</div>` : "");
  })();

  /* ================= GALLERY + LIGHTBOX ================= */
  if ($("galleryRoot")) (async () => {
    const rows = await load("gallery", [["created_at", false]]);
    if (rows === null) { $("galleryRoot").innerHTML = empty(failed); return; }
    if (!rows.length) { $("galleryRoot").innerHTML = empty("No photos have been added yet. Please check back soon."); return; }
    const box = document.createElement("div"); box.className = "lightbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = `<button type="button" aria-label="Close photo">×</button><img alt=""><p></p>`; document.body.appendChild(box);
    let opener = null;
    const close = () => { box.classList.remove("show"); if (opener) opener.focus(); };
    box.addEventListener("click", e => { if (e.target !== box.querySelector("img")) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && box.classList.contains("show")) close(); });
    const render = cat => {
      const list = rows.filter(r => cat === "all" || r.category === cat);
      $("galleryRoot").innerHTML = list.length ? `<div class="gallery-grid">${list.map((r, i) => { const u = safeUrl(r.image_url);
        return u ? `<button type="button" class="g-item" data-i="${i}"><img src="${E(u)}" alt="${E(r.caption || "Department photo")}" loading="lazy">${r.caption ? `<span>${E(r.caption)}</span>` : ""}</button>` : ""; }).join("")}</div>`
        : empty("No photos in this category.");
      $("galleryRoot").onclick = e => { const b = e.target.closest(".g-item"); if (!b) return; const r = list[+b.dataset.i];
        opener = b; box.querySelector("img").src = safeUrl(r.image_url); box.querySelector("img").alt = r.caption || "Department photo";
        box.querySelector("p").textContent = r.caption || ""; box.classList.add("show"); box.querySelector("button").focus(); };
    };
    const cats = ["all"].concat([...new Set(rows.map(r => r.category))]);
    chips($("glChips"), cats.map(c => [c, c === "all" ? "All" : c]), render, "all");
    render("all");
  })();
})();
