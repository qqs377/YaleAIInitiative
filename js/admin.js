/* =====================================================================
   Organizer panel (#admin) — passcode-protected via Supabase functions.
   The passcode is checked server-side (bcrypt); it is only kept in this
   tab's sessionStorage while you are logged in.
   ===================================================================== */
(function () {
  const A = window.AII;
  const F = A.fields;
  const KEY = 'aii_admin_code';
  const $ = (id) => document.getElementById(id);
  let code = sessionStorage.getItem(KEY);
  let current = 'aii_events';
  let rows = [];
  let pending = {};
  let inited = false;

  const C = A.config;
  const typeLabel = (t) => (C.POST_TYPES[t] || {}).label || t;

  const SCHEMAS = {
    aii_events: {
      label: '📅 Events & News', fields: F.event, newValues: { kind: 'event' },
      title: (r) => r.title,
      meta: (r) => `${r.kind} · ${r.event_date ? new Date(r.event_date).toLocaleString() : 'no date'}${r.location ? ' · ' + r.location : ''}`,
    },
    aii_highlights: {
      label: '💡 Highlights', fields: F.highlight, newValues: { approved: true, tag: 'Idea' },
      title: (r) => r.title, meta: (r) => `${r.tag || ''} · ${r.author || 'anonymous'} · ♥ ${r.likes} · ${A.fmtDate(r.created_at)}`,
      detail: (r) => A.truncate(r.body, 300),
    },
    aii_tutorials: {
      label: '🎬 Tutorials', fields: F.tutorial, newValues: { approved: true },
      title: (r) => r.title, meta: (r) => `${r.level || ''} · ${r.category || ''} · ${r.video_url}`,
    },
    aii_resources: {
      label: '📚 Resources', fields: F.resource, newValues: { approved: true },
      title: (r) => r.title, meta: (r) => `${r.category || ''} · ${r.url} · ${r.submitted_by || 'anonymous'}`,
      detail: (r) => r.description || '',
    },
    aii_cores: {
      label: '🏛 Core directory', fields: F.core, newValues: { approved: true },
      title: (r) => r.core_name, meta: (r) => `${r.department || ''} · ${r.contact_name || ''} ${r.contact_email || ''}`,
      detail: (r) => A.truncate(r.description, 300),
    },
    aii_posts: {
      label: '💬 Board posts', fields: F.adminPost, newValues: { post_type: 'idea', alias: 'Initiative organizers', status: 'open' },
      title: (r) => r.title,
      meta: (r) => `${typeLabel(r.post_type)} · ${r.category || ''} · ${r.status} · ▲${r.upvotes} · ${r.reply_count} replies · ${r.alias} · ${A.fmtDate(r.created_at)}`,
      detail: (r) => A.truncate(r.body, 400),
    },
    aii_replies: {
      label: '↩ Board replies', noCreate: true, noEdit: true,
      title: (r) => A.truncate(r.body, 120), meta: (r) => `${r.alias} · ▲${r.upvotes}${r.is_helpful ? ' · helpful' : ''} · ${A.fmtDate(r.created_at)}`,
      link: (r) => `#board/${r.post_id}`,
    },
    aii_members: {
      label: '👥 Members', noCreate: true, noEdit: true, csv: true,
      title: (r) => `${r.name} — ${r.email}`,
      meta: (r) => `${r.core}${r.role ? ' · ' + r.role : ''} · ${r.wants_updates ? 'wants updates' : 'no emails'} · joined ${A.fmtDate(r.created_at)}`,
      detail: (r) => [r.interests && `Interests: ${r.interests}`, r.can_help && `Can help with: ${r.can_help}`].filter(Boolean).join('  |  '),
    },
  };

  async function rpc(name, args) {
    const { data, error } = await A.sb.rpc(name, Object.assign({ p_code: code }, args || {}));
    if (error) {
      if (/Not authorized/i.test(error.message || '')) logout(true);
      throw error;
    }
    return data;
  }

  function logout(expired) {
    code = null;
    sessionStorage.removeItem(KEY);
    renderShell();
    if (expired) A.toast('Organizer session ended — please log in again.', 'error');
  }

  /* ---------- views ---------- */
  function renderShell() {
    const root = $('adminRoot');
    if (!code) {
      root.innerHTML = `
        <div class="card login-card">
          <h2>Organizer login</h2>
          <p class="muted">Manage events, highlights, tutorials, resources, the core directory, board moderation and member sign-ups.</p>
          <form id="adminLogin" class="aii-form">
            <div class="field"><label for="adminCode">Passcode</label><input id="adminCode" type="password" required autocomplete="current-password"></div>
            <div class="form-actions"><button class="btn btn-primary" type="submit">Log in</button></div>
          </form>
        </div>`;
      $('adminLogin').addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = $('adminCode').value;
        const { data, error } = await A.sb.rpc('aii_is_admin', { p_code: val });
        if (error) { A.handleError(error); return; }
        if (!data) { A.toast('Incorrect passcode', 'error'); return; }
        code = val;
        sessionStorage.setItem(KEY, val);
        renderShell();
      });
      return;
    }
    root.innerHTML = `
      <div class="admin-top">
        <div class="pills" id="adminTabs"></div>
        <div class="admin-top-actions">
          <button class="btn btn-sm btn-ghost" id="adminPass">🔑 Change passcode</button>
          <button class="btn btn-sm btn-ghost" id="adminLogout">Log out</button>
        </div>
      </div>
      <div class="admin-toolbar">
        <h2 id="adminTitle"></h2>
        <div class="toolbar-right">
          <select id="adminFilter">
            <option value="">All</option><option value="pending">Pending / hidden only</option>
          </select>
          <input id="adminSearch" type="search" placeholder="Search…">
          <span id="adminExtra"></span>
        </div>
      </div>
      <div id="adminList"></div>`;
    $('adminLogout').addEventListener('click', () => logout(false));
    $('adminPass').addEventListener('click', changePasscode);
    $('adminTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      current = b.dataset.t;
      loadTable();
    });
    $('adminFilter').addEventListener('change', renderList);
    $('adminSearch').addEventListener('input', A.debounce(renderList, 200));
    $('adminList').addEventListener('click', onListClick);
    loadTable();
  }

  function renderTabs() {
    $('adminTabs').innerHTML = Object.entries(SCHEMAS).map(([t, s]) => {
      const n = pending[t];
      const badge = n ? `<span class="count-badge" title="${t === 'aii_members' ? 'new this week' : 'pending review'}">${n}</span>` : '';
      return `<button class="pill${t === current ? ' active' : ''}" data-t="${t}">${s.label}${badge}</button>`;
    }).join('');
  }

  async function loadTable() {
    const s = SCHEMAS[current];
    renderTabs();
    $('adminTitle').textContent = s.label;
    $('adminExtra').innerHTML = [
      s.noCreate ? '' : '<button class="btn btn-sm btn-primary" data-adm="new">＋ New</button>',
      s.csv ? '<button class="btn btn-sm btn-ghost" data-adm="csv">⬇ Export CSV</button>' : '',
    ].join(' ');
    $('adminExtra').onclick = (e) => {
      const b = e.target.closest('[data-adm]');
      if (!b) return;
      if (b.dataset.adm === 'new') openEditor(null);
      if (b.dataset.adm === 'csv') exportCsv();
    };
    $('adminList').innerHTML = A.loading();
    try {
      const [list, pend] = await Promise.all([rpc('aii_admin_list', { p_table: current }), rpc('aii_admin_pending')]);
      rows = list || [];
      pending = pend || {};
      renderTabs();
      renderList();
    } catch (err) {
      if ($('adminList')) $('adminList').innerHTML = A.errorBox(err);
    }
  }

  function renderList() {
    const s = SCHEMAS[current];
    const q = ($('adminSearch').value || '').trim().toLowerCase();
    const onlyPending = $('adminFilter').value === 'pending';
    let list = rows.filter((r) => (!q || JSON.stringify(r).toLowerCase().includes(q)) &&
      (!onlyPending || r.approved === false || r.is_hidden === true));
    list = list.slice().sort((a, b) => ((a.approved === false) ? 0 : 1) - ((b.approved === false) ? 0 : 1));
    $('adminList').innerHTML = list.length ? list.map((r) => itemHtml(s, r)).join('') : A.empty('Nothing here yet.');
  }

  function itemHtml(s, r) {
    const chips = [];
    if ('approved' in r) chips.push(r.approved ? '<span class="badge badge-ok">Approved</span>' : '<span class="badge badge-warn">Pending review</span>');
    if (r.is_hidden) chips.push('<span class="badge badge-warn">Hidden</span>');
    if (r.is_pinned) chips.push('<span class="badge badge-pin">📌 Pinned</span>');
    if (r.is_featured) chips.push('<span class="badge badge-pin">★ Featured</span>');
    const btns = [];
    if ('approved' in r) btns.push(`<button class="btn btn-sm ${r.approved ? 'btn-ghost' : 'btn-primary'}" data-adm="toggle" data-field="approved">${r.approved ? 'Unpublish' : 'Approve'}</button>`);
    if ('is_pinned' in r) btns.push(`<button class="btn btn-sm btn-ghost" data-adm="toggle" data-field="is_pinned">${r.is_pinned ? 'Unpin' : 'Pin'}</button>`);
    if ('is_hidden' in r) btns.push(`<button class="btn btn-sm btn-ghost" data-adm="toggle" data-field="is_hidden">${r.is_hidden ? 'Unhide' : 'Hide'}</button>`);
    if (s.link) btns.push(`<a class="btn btn-sm btn-ghost" href="${A.esc(s.link(r))}">View</a>`);
    if (!s.noEdit) btns.push('<button class="btn btn-sm btn-ghost" data-adm="edit">Edit</button>');
    btns.push('<button class="btn btn-sm btn-ghost danger" data-adm="delete">Delete</button>');
    const detail = s.detail ? s.detail(r) : '';
    return `
      <div class="adm-item${r.approved === false || r.is_hidden ? ' needs-attention' : ''}" data-id="${r.id}">
        <div class="adm-main">
          <div class="adm-title">${A.esc(s.title(r))} ${chips.join(' ')}</div>
          <div class="adm-meta">${A.esc(s.meta(r))}</div>
          ${detail ? `<div class="adm-detail">${A.esc(detail)}</div>` : ''}
        </div>
        <div class="adm-actions">${btns.join('')}</div>
      </div>`;
  }

  async function onListClick(e) {
    const b = e.target.closest('[data-adm]');
    if (!b) return;
    const id = b.closest('.adm-item').dataset.id;
    const r = rows.find((x) => x.id === id);
    try {
      if (b.dataset.adm === 'toggle') {
        const f = b.dataset.field;
        b.disabled = true;
        await rpc('aii_admin_upsert', { p_table: current, p_data: { id, [f]: !r[f] } });
        A.toast('Updated', 'success');
        await loadTable();
      } else if (b.dataset.adm === 'edit') {
        openEditor(r);
      } else if (b.dataset.adm === 'delete') {
        if (!confirm('Delete this item permanently?')) return;
        await rpc('aii_admin_delete', { p_table: current, p_id: id });
        A.toast('Deleted', 'success');
        await loadTable();
      }
    } catch (err) { A.handleError(err); b.disabled = false; }
  }

  function openEditor(r) {
    const s = SCHEMAS[current];
    A.openFormModal({
      title: r ? `Edit — ${s.label}` : `New — ${s.label}`,
      fields: s.fields,
      values: r || s.newValues || {},
      submitLabel: r ? 'Save changes' : 'Create',
      wide: true,
      onSubmit: async (d) => {
        if (r) d.id = r.id;
        await rpc('aii_admin_upsert', { p_table: current, p_data: d });
        A.toast('Saved', 'success');
        loadTable();
      },
    });
  }

  function exportCsv() {
    if (!rows.length) { A.toast('No members yet', 'error'); return; }
    const cols = ['name', 'email', 'core', 'role', 'interests', 'can_help', 'wants_updates', 'created_at'];
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = [cols.join(',')].concat(rows.map((r) => cols.map((c) => cell(r[c])).join(','))).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `aii_members_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function changePasscode() {
    const fields = [
      { k: 'p1', label: 'New passcode (min 10 characters)', type: 'password', req: true, min: 10 },
      { k: 'p2', label: 'Repeat new passcode', type: 'password', req: true, min: 10 },
    ];
    A.openFormModal({
      title: 'Change organizer passcode',
      fields,
      submitLabel: 'Change passcode',
      onSubmit: async (d) => {
        if (d.p1 !== d.p2) throw new Error('Passcodes do not match');
        await rpc('aii_admin_change_passcode', { p_new: d.p1 });
        code = d.p1;
        sessionStorage.setItem(KEY, code);
        A.toast('Passcode changed. Share it only with organizers.', 'success');
      },
    });
  }

  A.modules.admin = {
    show() {
      if (!inited) inited = true;
      renderShell();
    },
  };
})();
