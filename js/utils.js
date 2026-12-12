/* =====================================================================
   Shared helpers: escaping, dates, toasts, modal, forms, video, storage
   ===================================================================== */
(function () {
  const A = window.AII;
  A.modules = A.modules || {};
  A.cache = { events: {}, tutorials: {} };

  /* ---------- escaping & safe links ---------- */
  A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  A.safeUrl = (u) => {
    if (!u) return '';
    try {
      const url = new URL(String(u).trim(), window.location.href);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : '';
    } catch (e) { return ''; }
  };

  // escape, then turn URLs into links and newlines into <br>
  A.richText = (s) => A.esc(s)
    .replace(/https?:\/\/(?:[^\s<&]|&amp;)+/g, (m) => {
      const trail = (m.match(/[.,;:!?)\]]+$/) || [''])[0];
      const url = trail ? m.slice(0, -trail.length) : m;
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${trail}`;
    })
    .replace(/\n/g, '<br>');

  A.truncate = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* ---------- dates ---------- */
  A.fmtDate = (d, opts) => d ? new Date(d).toLocaleDateString(undefined, opts || { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  A.fmtTime = (d) => d ? new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
  A.timeAgo = (d) => {
    const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return 'just now';
    const units = [[60, 'minute'], [24, 'hour'], [7, 'day'], [4.345, 'week'], [12, 'month'], [Infinity, 'year']];
    let v = s / 60;
    for (const [div, name] of units) {
      if (v < div) { const n = Math.floor(v); return `${n} ${name}${n === 1 ? '' : 's'} ago`; }
      v /= div;
    }
    return A.fmtDate(d);
  };
  A.toLocalInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso); const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  A.debounce = (fn, ms) => { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; };

  /* ---------- UI states ---------- */
  A.loading = (t) => `<div class="state"><span class="spinner"></span>${A.esc(t || 'Loading…')}</div>`;
  A.empty = (html) => `<div class="state state-empty">${html}</div>`;

  A.errMsg = (err) => {
    const m = (err && (err.message || err.error_description || err.details)) || String(err);
    if (/does not exist|Could not find the (table|function)|schema cache/i.test(m))
      return 'The database is not set up yet — run supabase_setup.sql in the Supabase SQL editor.';
    if (/violates check constraint/i.test(m)) return 'Some fields are too short or too long — please check your input.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Network error — please check your connection and try again.';
    if (/Not authorized/i.test(m)) return 'Not authorized — wrong or expired organizer passcode.';
    return m;
  };
  A.errorBox = (err) => `<div class="state state-error">⚠️ ${A.esc(A.errMsg(err))}</div>`;
  A.handleError = (err) => { console.error(err); A.toast(A.errMsg(err), 'error'); };

  /* ---------- toast ---------- */
  A.toast = (msg, type) => {
    const box = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = `toast ${type || ''}`;
    t.textContent = msg;
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, type === 'error' ? 6000 : 3500);
  };

  /* ---------- modal ---------- */
  A.modal = {
    open(title, html, opts) {
      const m = document.getElementById('modal');
      m.querySelector('.modal-dialog').classList.toggle('wide', !!(opts && opts.wide));
      document.getElementById('modalTitle').textContent = title || '';
      const body = document.getElementById('modalBody');
      body.innerHTML = html || '';
      m.hidden = false;
      document.body.classList.add('no-scroll');
      const first = body.querySelector('input:not([type=checkbox]), select, textarea');
      if (first) setTimeout(() => first.focus(), 50);
      return body;
    },
    close() {
      const m = document.getElementById('modal');
      m.hidden = true;
      document.getElementById('modalBody').innerHTML = ''; // also stops any playing video
      document.body.classList.remove('no-scroll');
    },
  };

  /* ---------- schema-driven forms ---------- */
  function optionList(f, v) {
    const opts = (f.options || []).map((o) => Array.isArray(o) ? o : [o, o]);
    const blank = f.req ? '<option value="" disabled' + (v ? '' : ' selected') + '>Select…</option>' : '<option value="">—</option>';
    return blank + opts.map(([val, lab]) =>
      `<option value="${A.esc(val)}"${String(v) === String(val) ? ' selected' : ''}>${A.esc(lab)}</option>`).join('');
  }

  A.form = {
    html(fields, values) {
      values = values || {};
      return fields.map((f) => {
        const v = values[f.k];
        const id = 'f_' + f.k;
        const attrs = [
          `id="${id}"`, `name="${f.k}"`,
          f.req ? 'required' : '',
          f.max ? `maxlength="${f.max}"` : '',
          f.min ? `minlength="${f.min}"` : '',
          f.ph ? `placeholder="${A.esc(f.ph)}"` : '',
        ].join(' ');
        const help = f.help ? `<small class="help">${A.esc(f.help)}</small>` : '';
        const cls = `field${f.full ? ' full' : ''}`;
        if (f.type === 'checkbox') {
          return `<div class="${cls} field-check"><label><input type="checkbox" ${attrs} ${v ? 'checked' : ''}> <span>${A.esc(f.label)}</span></label>${help}</div>`;
        }
        let input;
        if (f.type === 'textarea') input = `<textarea ${attrs} rows="${f.rows || 4}">${A.esc(v)}</textarea>`;
        else if (f.type === 'select') input = `<select ${attrs}>${optionList(f, v)}</select>`;
        else if (f.type === 'tags') input = `<input type="text" ${attrs} value="${A.esc((v || []).join(', '))}">`;
        else if (f.type === 'datetime-local') input = `<input type="datetime-local" ${attrs} value="${A.esc(A.toLocalInput(v))}">`;
        else input = `<input type="${f.type || 'text'}" ${attrs} value="${A.esc(v)}">`;
        return `<div class="${cls}"><label for="${id}">${A.esc(f.label)}${f.req ? ' <span class="req">*</span>' : ''}</label>${input}${help}</div>`;
      }).join('');
    },
    read(form, fields) {
      const out = {};
      fields.forEach((f) => {
        if (f.noSave) return;
        const el = form.elements[f.k];
        if (!el) return;
        if (f.type === 'checkbox') out[f.k] = el.checked;
        else if (f.type === 'tags') out[f.k] = el.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15);
        else if (f.type === 'datetime-local') out[f.k] = el.value ? new Date(el.value).toISOString() : null;
        else { const v = el.value.trim(); out[f.k] = v === '' ? null : v; }
      });
      return out;
    },
  };

  // Opens a modal with a generated form. onSubmit(data) may throw to keep the modal open.
  A.openFormModal = ({ title, intro, fields, values, submitLabel, onSubmit, wide }) => {
    const body = A.modal.open(title, `${intro || ''}
      <form class="aii-form">
        <div class="form-grid">${A.form.html(fields, values)}</div>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${A.esc(submitLabel || 'Submit')}</button>
        </div>
      </form>`, { wide });
    const form = body.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type=submit]');
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Saving…';
      try {
        await onSubmit(A.form.read(form, fields));
        A.modal.close();
      } catch (err) {
        A.handleError(err);
        btn.disabled = false; btn.textContent = label;
      }
    });
  };

  // Generic "submit for review" (rows land with approved = false)
  A.submitForReview = async (table, data) => {
    const { error } = await A.sb.from(table).insert({ ...data, approved: false });
    if (error) throw error;
    A.toast('Thanks! Your submission will appear after a quick review by the organizers.', 'success');
  };

  /* ---------- anonymous ownership keys & votes (kept in this browser) ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full / blocked */ } };

  A.newToken = () => {
    const a = new Uint8Array(24);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  };
  A.tokens = {
    get(kind, id) { return (load('aii_owner_keys', {})[kind] || {})[id] || null; },
    set(kind, id, token) {
      const all = load('aii_owner_keys', {});
      all[kind] = all[kind] || {};
      all[kind][id] = token;
      save('aii_owner_keys', all);
    },
  };
  A.votes = {
    has(kind, id) { return (load('aii_votes', {})[kind] || []).includes(id); },
    add(kind, id) {
      const all = load('aii_votes', {});
      all[kind] = all[kind] || [];
      if (!all[kind].includes(id)) all[kind].push(id);
      save('aii_votes', all);
    },
  };

  A.copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); A.toast('Link copied to clipboard', 'success'); }
    catch (e) { window.prompt('Copy this link:', text); }
  };

  /* ---------- video helpers ---------- */
  A.youtubeId = (url) => {
    try {
      const u = new URL(url);
      let id = null;
      if (u.hostname.endsWith('youtu.be')) id = u.pathname.slice(1).split('/')[0];
      else if (u.hostname.endsWith('youtube.com') || u.hostname.endsWith('youtube-nocookie.com')) {
        id = u.searchParams.get('v');
        if (!id) { const m = u.pathname.match(/\/(embed|shorts|live|v)\/([^/?#]+)/); if (m) id = m[2]; }
      }
      return id && /^[\w-]{6,20}$/.test(id) ? id : null;
    } catch (e) { return null; }
  };
  A.vimeoId = (url) => { const m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? m[1] : null; };
  A.isVideoFile = (url) => /\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i.test(String(url));

  A.videoThumb = (url) => { const id = A.youtubeId(url); return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ''; };

  A.videoEmbed = (url) => {
    const yt = A.youtubeId(url);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" title="Video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    const vm = A.vimeoId(url);
    if (vm) return `<iframe src="https://player.vimeo.com/video/${vm}?autoplay=1" title="Video player" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    const safe = A.safeUrl(url);
    if (safe && A.isVideoFile(url)) return `<video src="${A.esc(safe)}" controls autoplay playsinline></video>`;
    if (safe) return `<div class="video-fallback"><a class="btn btn-primary" href="${A.esc(safe)}" target="_blank" rel="noopener">Open video ↗</a></div>`;
    return '<div class="video-fallback">Invalid video link.</div>';
  };

  /* ---------- calendar (.ics) ---------- */
  A.downloadIcs = (e) => {
    if (!e || !e.event_date) return;
    const fmt = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const end = e.end_date || new Date(new Date(e.event_date).getTime() + 3600000).toISOString();
    const x = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yale Cores AI Initiative//EN', 'BEGIN:VEVENT',
      `UID:${e.id}@yale-cores-ai`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(e.event_date)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${x(e.title)}`,
      `DESCRIPTION:${x([e.summary, e.link].filter(Boolean).join('\n'))}`,
      `LOCATION:${x(e.location)}`,
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = (e.title || 'event').replace(/[^\w]+/g, '_').slice(0, 60) + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
  };
})();
