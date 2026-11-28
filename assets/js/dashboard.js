/* ==========================================================
   DASHBOARD.JS - used by dashboard.html (students) and
   admin.html (admins). Access is enforced TWICE:
   1) here (redirects), 2) by database policies (the real lock).
   ========================================================== */
(async function () {
  const $ = id => document.getElementById(id);
  const needAdmin = !!$("adminRoot");
  if (!sb) { document.querySelector("main, .section").innerHTML =
    '<div class="container"><p class="form-msg">Backend not connected: fill in assets/js/config.js.</p></div>'; return; }
  const s = await getSession();
  if (!s) return location.href = "login.html";
  if (needAdmin && s.profile.role !== "admin") return location.href = "dashboard.html";

  /* ---- student dashboard ---- */
  if ($("dashRoot")) {
    $("dName").textContent = s.profile.full_name || "Student";
    $("dEmail").textContent = s.user.email;
    $("dRole").textContent = s.profile.role;
    if (s.profile.role === "admin") $("adminLink").classList.remove("hidden");
  }
  const lo = $("logoutBtn"); if (lo) lo.onclick = logout;

  /* ---- admin dashboard ---- */
  if (needAdmin) {
    /* Upload a PDF/image to the "media" bucket, return its public URL */
    const upload = async (file, folder) => {
      if (file.size > 5 * 1024 * 1024) throw new Error("File is larger than 5 MB.");
      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type });
      if (error) throw error;
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    };

    /* ONE reusable add / edit / delete manager, used for notices, faculty and placements.
       cfg.fields: [{ id: form input id, col: db column, req?: required, check?: checkbox, num?: number }]
       cfg.file:   { id: file input id, col: column that receives the uploaded URL, folder } (optional) */
    /* If a table is missing, tell the admin exactly what to do */
    const explain = m => /schema cache|does not exist|relation|could not find the function/i.test(m || "")
      ? m + " -> Run the matching script from the supabase folder (phase3_migration.sql or phase4_migration.sql) in the Supabase SQL Editor, then reload this page." : m;
    function manager(cfg) {
      const form = $(cfg.form), msg = $(cfg.msg), list = $(cfg.list), btn = form.querySelector("button[type=submit]");
      const cancel = form.querySelector(".cancel-edit");
      let rows = [], editing = null;
      const say = (t, good) => { msg.style.color = good ? "#1d7a3a" : "#c65c16"; msg.textContent = t; };
      const reset = () => { form.reset(); editing = null; btn.textContent = cfg.addLabel; cancel.classList.add("hidden"); };

      const load = async () => {
        let q = sb.from(cfg.table).select("*");
        cfg.order.forEach(o => q = q.order(o[0], { ascending: o[1] }));
        const { data, error } = await q;
        if (error) { list.innerHTML = `<p class="form-msg">${esc(explain(error.message))}</p>`; return; }
        rows = data || [];
        list.innerHTML = rows.map(r => `<div class="notice-item"><div class="notice-info">
          ${cfg.row(r)}
          <a href="#" data-t="${cfg.table}" data-act="edit" data-id="${r.id}">EDIT</a> &nbsp;
          <a href="#" data-t="${cfg.table}" data-act="del" data-id="${r.id}">DELETE</a></div></div>`).join("")
          || "<p>Nothing added yet.</p>";
      };

      form.addEventListener("submit", async e => {
        e.preventDefault(); say("Saving...", true); btn.disabled = true;
        try {
          const rec = {};
          cfg.fields.forEach(f => {
            const el = $(f.id), v = f.check ? el.checked : el.value.trim();
            rec[f.col] = f.check ? v : f.nullNum ? (v === "" ? null : Number(v))        /* optional number: empty -> null */
                       : f.num ? (Number(v) || 0) : (v === "" && !f.req ? null : v);
          });
          const picked = cfg.file ? Array.from($(cfg.file.id).files) : [];
          if (cfg.multi && !editing && picked.length > 1) {                              /* several files at once: one row each */
            for (let i = 0; i < picked.length; i++) {
              say(`Uploading ${i + 1} of ${picked.length}...`, true);
              const { error } = await sb.from(cfg.table).insert({ ...rec, [cfg.file.col]: await upload(picked[i], cfg.file.folder) });
              if (error) throw error;
            }
            say(`${picked.length} items added.`, true); reset(); load();
          } else {
            if (picked[0]) rec[cfg.file.col] = await upload(picked[0], cfg.file.folder);
            if (cfg.validate) { const m = cfg.validate(rec); if (m) throw new Error(m); }
            const { error } = editing
              ? await sb.from(cfg.table).update(rec).eq("id", editing)
              : await sb.from(cfg.table).insert(rec);
            if (error) throw error;
            say(editing ? "Changes saved." : "Added successfully.", true); reset(); load();
          }
        } catch (err) { say("Error: " + explain(err.message || String(err))); }
        btn.disabled = false;
      });
      cancel.addEventListener("click", () => { reset(); say(""); });

      /* clicks on EDIT / DELETE links inside this list */
      list.addEventListener("click", async e => {
        const a = e.target.closest("a[data-act]"); if (!a) return; e.preventDefault();
        const r = rows.find(x => String(x.id) === a.dataset.id); if (!r) return;
        if (a.dataset.act === "del") {
          if (!confirm("Delete permanently?")) return;
          const { error } = await sb.from(cfg.table).delete().eq("id", r.id);
          return error ? say("Error: " + error.message) : load();
        }
        cfg.fields.forEach(f => { const el = $(f.id); f.check ? (el.checked = !!r[f.col]) : (el.value = r[f.col] ?? ""); });
        editing = r.id; btn.textContent = "SAVE CHANGES"; cancel.classList.remove("hidden");
        say("Editing - change the fields and click SAVE CHANGES. (Choosing a new file replaces the old one.)", true);
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      load();
    }

    manager({ table: "notices", form: "noticeForm", msg: "nMsg", list: "aNotices", addLabel: "PUBLISH",
      order: [["published_on", false], ["id", false]],
      fields: [{ id: "nTitle", col: "title", req: true }, { id: "nCat", col: "category", req: true },
               { id: "nNew", col: "is_new", check: true }, { id: "nLink", col: "attachment_url" }],
      file: { id: "nFile", col: "attachment_url", folder: "notices" },
      row: r => `<h4>${esc(r.title)} ${r.is_new ? '<span class="new">NEW</span>' : ""}</h4>
        <p>${esc(r.category)} · ${esc(r.published_on)}${r.attachment_url ? " · 📎 attachment" : ""}</p>` });

    manager({ table: "faculty", form: "facultyForm", msg: "fMsg", list: "aFaculty", addLabel: "ADD FACULTY",
      order: [["sort_order", true], ["id", true]],
      fields: [{ id: "fName", col: "name", req: true }, { id: "fDesig", col: "designation" },
               { id: "fNote", col: "note" }, { id: "fPhoto", col: "photo_url" }, { id: "fOrder", col: "sort_order", num: true }],
      file: { id: "fFile", col: "photo_url", folder: "faculty" },
      row: r => `<h4>${esc(r.name)}</h4><p>${esc(r.designation)} · order ${esc(r.sort_order)}</p>` });

    manager({ table: "placements", form: "placementForm", msg: "pMsg", list: "aPlacements", addLabel: "ADD COMPANY",
      order: [["sort_order", true], ["id", true]],
      fields: [{ id: "pCompany", col: "company", req: true }, { id: "pSector", col: "sector" },
               { id: "pTag", col: "tagline" }, { id: "pOrder", col: "sort_order", num: true }],
      row: r => `<h4>${esc(r.company)}</h4><p>${esc(r.sector)} · order ${esc(r.sort_order)}</p>` });

    /* ---- Phase 4: programme subjects, downloads, events, gallery ---- */
    manager({ table: "courses", form: "courseForm", msg: "crsMsg", list: "aCourses", addLabel: "ADD SUBJECT",
      order: [["semester", true], ["sort_order", true], ["id", true]],
      fields: [{ id: "crsSem", col: "semester", num: true }, { id: "crsCode", col: "code" }, { id: "crsTitle", col: "title", req: true },
               { id: "crsKind", col: "kind", req: true }, { id: "crsCredits", col: "credits", nullNum: true }, { id: "crsOrder", col: "sort_order", num: true }],
      row: r => `<h4>Sem ${esc(r.semester)} · ${esc(r.code || "")} ${esc(r.title)}</h4><p>${esc(r.kind)} · ${r.credits == null ? "no" : esc(r.credits)} credits · order ${esc(r.sort_order)}</p>` });

    manager({ table: "downloads", form: "downloadForm", msg: "dlMsg", list: "aDownloads", addLabel: "ADD DOWNLOAD",
      order: [["created_at", false]],
      fields: [{ id: "dlTitle", col: "title", req: true }, { id: "dlCat", col: "category", req: true }, { id: "dlSemSel", col: "semester", nullNum: true },
               { id: "dlSubject", col: "subject" }, { id: "dlLink", col: "file_url" }],
      file: { id: "dlFile", col: "file_url", folder: "downloads" },
      validate: rec => rec.file_url ? "" : "Add a file link or upload a file.",
      row: r => `<h4>${esc(r.title)}</h4><p>${esc(r.category)}${r.semester ? " · Semester " + esc(r.semester) : ""}${r.subject ? " · " + esc(r.subject) : ""}</p>` });

    manager({ table: "events", form: "eventForm", msg: "evMsg", list: "aEvents", addLabel: "ADD EVENT",
      order: [["event_date", false], ["id", false]],
      fields: [{ id: "evTitle", col: "title", req: true }, { id: "evDate", col: "event_date", req: true }, { id: "evVenue", col: "venue" },
               { id: "evDesc", col: "description" }, { id: "evLink", col: "image_url" }],
      file: { id: "evFile", col: "image_url", folder: "events" },
      row: r => `<h4>${esc(r.title)}</h4><p>${esc(r.event_date)}${r.venue ? " · " + esc(r.venue) : ""}</p>` });

    manager({ table: "gallery", form: "galleryForm", msg: "glMsg", list: "aGallery", addLabel: "ADD PHOTO", multi: true,
      order: [["created_at", false]],
      fields: [{ id: "glCaption", col: "caption" }, { id: "glCat", col: "category", req: true }, { id: "glLink", col: "image_url" }],
      file: { id: "glFile", col: "image_url", folder: "gallery" },
      validate: rec => rec.image_url ? "" : "Add an image link or upload a photo.",
      row: r => `<div style="display:flex;gap:12px;align-items:center"><img src="${esc(r.image_url)}" alt="" style="width:84px;height:56px;object-fit:cover;border-radius:3px">
        <div><h4>${esc(r.caption || "(no caption)")}</h4><p>${esc(r.category)}</p></div></div>` });

    /* ---- user management: list users, promote / demote through the set_user_role database function ---- */
    let users = [];
    const showUsers = () => {
      const q = $("usrSearch").value.trim().toLowerCase();
      const list = users.filter(u => !q || ((u.full_name || "") + " " + (u.email || "")).toLowerCase().includes(q));
      $("aUsers").innerHTML = list.map(u => `<div class="notice-item"><div class="notice-info">
        <h4>${esc(u.full_name || "(no name)")} <span class="role-badge ${esc(u.role)}">${esc(u.role)}</span></h4>
        <p>${esc(u.email || "email not recorded")} · joined ${esc(new Date(u.created_at).toLocaleDateString())}</p>
        ${u.id === s.user.id ? "<p>This is you.</p>"
          : `<a href="#" data-role-id="${esc(u.id)}" data-role-to="${u.role === "admin" ? "student" : "admin"}">${u.role === "admin" ? "MAKE STUDENT" : "MAKE ADMIN"}</a>`}
        </div></div>`).join("") || "<p>No users found.</p>";
    };
    const loadUsers = async () => {
      const { data, error } = await sb.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) { $("aUsers").innerHTML = `<p class="form-msg">${esc(explain(error.message))}</p>`; return; }
      users = data || []; showUsers();
    };
    $("usrSearch").addEventListener("input", showUsers);
    $("aUsers").addEventListener("click", async e => {
      const a = e.target.closest("a[data-role-id]"); if (!a) return; e.preventDefault();
      const u = users.find(x => x.id === a.dataset.roleId), to = a.dataset.roleTo, m = $("usrMsg");
      if (!confirm(`${to === "admin" ? "Give admin access to" : "Remove admin access from"} ${(u && (u.full_name || u.email)) || "this user"}?`)) return;
      const { error } = await sb.rpc("set_user_role", { target: a.dataset.roleId, new_role: to });
      m.style.color = error ? "#c65c16" : "#1d7a3a";
      m.textContent = error ? "Error: " + explain(error.message) : "Role updated.";
      if (!error) loadUsers();
    });
    loadUsers();

    /* ---- contact messages ---- */
    const loadMessages = async () => {
      const { data } = await sb.from("messages").select("*").order("created_at", { ascending: false }).limit(50);
      $("aMessages").innerHTML = (data || []).map(m => `
        <div class="notice-item"><div class="notice-info">
          <h4>${esc(m.kind)} from ${esc(m.name)} (${esc(m.email)})</h4>
          <p>${esc(m.body)}</p><p>${new Date(m.created_at).toLocaleString()}</p>
          <a href="#" data-delmsg="${m.id}">DELETE</a></div></div>`).join("") || "<p>No messages yet.</p>";
    };
    $("aMessages").addEventListener("click", async e => {
      const id = e.target.dataset.delmsg; if (!id) return; e.preventDefault();
      if (!confirm("Delete permanently?")) return;
      await sb.from("messages").delete().eq("id", id); loadMessages();
    });
    loadMessages();
  }
})();
