/* ==========================================================
   CONTENT.JS - replaces static content with database content.
   Notices, faculty and placements are each independent: if the
   database is not connected, a table is empty, or a request fails,
   the static HTML / data.js content simply stays (site never blank).
   ========================================================== */
(async function () {
  if (!window.sb) return;
  const $ = s => document.querySelector(s);
  const safeUrl = u => (/^https?:\/\//i.test(u || "") ? u : "");   /* blocks javascript: links */
  const get = (table, order) => {
    let q = sb.from(table).select("*");
    order.forEach(o => q = q.order(o[0], { ascending: o[1] }));
    return q.then(r => (r.error || !r.data ? [] : r.data), () => []);
  };

  const [notices, faculty, placements] = await Promise.all([
    get("notices", [["published_on", false], ["id", false]]),
    get("faculty", [["sort_order", true], ["id", true]]),
    get("placements", [["sort_order", true], ["id", true]])
  ]);

  /* ---- Notices (board + rolling ticker) ---- */
  if (notices.length && window.refreshNotices) {
    const M = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    NOTICES.splice(0, NOTICES.length, ...notices.slice(0, 20).map(n => {
      const d = new Date(n.published_on + "T00:00:00");
      return { day: String(d.getDate()).padStart(2, "0"), month: M[d.getMonth()], type: n.category,
               title: n.title, isNew: n.is_new, link: n.attachment_url, fromDb: true };
    }));
    refreshNotices();
  }

  /* ---- Faculty cards (same markup as the static cards) ---- */
  const grid = $(".faculty-grid");
  if (grid && faculty.length) {
    grid.innerHTML = faculty.map(f => {
      const photo = safeUrl(f.photo_url);
      const avatar = photo ? `<img src="${esc(photo)}" alt="${esc(f.name)}" loading="lazy">`
                           : esc((f.name || "?").charAt(0).toUpperCase());
      return `<div class="faculty-card"><div class="faculty-avatar">${avatar}</div>
        <h3>${esc(f.name)}</h3><p>${esc(f.designation)}</p><small>${esc(f.note)}</small></div>`;
    }).join("");
  }

  /* ---- Placement cards (same markup as the static cards) ---- */
  const track = $("#placementTrack");
  if (track && placements.length) {
    track.innerHTML = placements.map(p => `<div class="placement-card">
      <div class="company-logo">${esc((p.company || "?").charAt(0).toUpperCase())}</div>
      <h3>${esc(p.company)}</h3><p>${esc(p.sector)}</p><strong>${esc(p.tagline)}</strong></div>`).join("");
    if (window.refreshPlacements) window.refreshPlacements();
  }
})();
