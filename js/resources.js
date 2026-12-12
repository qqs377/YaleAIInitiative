/* =====================================================================
   Resource library + Core directory
   ===================================================================== */
(function () {
  const A = window.AII;
  const C = A.config;
  const $ = (id) => document.getElementById(id);

  const CAT_ICONS = {
    'AI tool': '🛠', 'Prompt / template': '📝', 'Guide / documentation': '📘', 'Code / script': '💻',
    'Policy & compliance': '🛡', 'Training / course': '🎓', 'Dataset / benchmark': '🗂', Other: '🔗',
  };

  /* ===================== Resources ===================== */
  let resources = [];
  let resInited = false;
  const rs = { category: '', q: '', tag: '' };

  function resourceCard(r) {
    const url = A.safeUrl(r.url);
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { /* ignore */ }
    return `
      <article class="res-card">
        <div class="res-icon">${CAT_ICONS[r.category] || '🔗'}</div>
        <div class="res-main">
          <h3>${url ? `<a href="${A.esc(url)}" target="_blank" rel="noopener">${A.esc(r.title)} ↗</a>` : A.esc(r.title)}</h3>
          <div class="small muted">${A.esc(r.category || 'Other')}${host ? ` · ${A.esc(host)}` : ''}${r.submitted_by ? ` · shared by ${A.esc(r.submitted_by)}` : ''}</div>
          ${r.description ? `<p>${A.esc(r.description)}</p>` : ''}
          ${(r.tags || []).length ? `<div class="chips">${r.tags.map((t) => `<button class="chip chip-btn" data-res-tag="${A.esc(t)}">#${A.esc(t)}</button>`).join('')}</div>` : ''}
        </div>
      </article>`;
  }

  function renderResources() {
    const q = rs.q;
    const rows = resources.filter((r) =>
      (!rs.category || r.category === rs.category) &&
      (!rs.tag || (r.tags || []).includes(rs.tag)) &&
      (!q || `${r.title} ${r.description || ''} ${(r.tags || []).join(' ')} ${r.url}`.toLowerCase().includes(q)));
    $('resTagFilter').innerHTML = rs.tag ? `Filtering by <span class="chip">#${A.esc(rs.tag)}</span> <button class="link-btn" data-res-tag="">clear</button>` : '';
    $('resList').innerHTML = rows.length ? rows.map(resourceCard).join('')
      : A.empty(resources.length ? 'No resources match your filters.' : 'No resources yet. <a href="#" data-action="suggest-resource">Share the first one!</a>');
  }

  A.openResourceForm = () => A.openFormModal({
    title: 'Share a resource',
    intro: '<p class="muted">Tools, prompts, scripts, guides, policies, courses… anything that helps cores use AI well. Appears after a quick review.</p>',
    fields: A.fields.resourcePublic,
    submitLabel: 'Submit for review',
    onSubmit: (d) => A.submitForReview('aii_resources', d),
  });

  A.modules.resources = {
    async show() {
      if (!resInited) {
        resInited = true;
        $('resCategory').innerHTML = '<option value="">All categories</option>' + C.RESOURCE_CATEGORIES.map((c) => `<option>${A.esc(c)}</option>`).join('');
        $('resCategory').addEventListener('change', (e) => { rs.category = e.target.value; renderResources(); });
        $('resSearch').addEventListener('input', A.debounce((e) => { rs.q = e.target.value.trim().toLowerCase(); renderResources(); }, 200));
        $('view-resources').addEventListener('click', (e) => {
          const b = e.target.closest('[data-res-tag]');
          if (!b) return;
          rs.tag = b.dataset.resTag; renderResources();
        });
      }
      $('resList').innerHTML = A.loading();
      const { data, error } = await A.sb.from('aii_resources').select('*').order('created_at', { ascending: false }).limit(1000);
      if (error) { $('resList').innerHTML = A.errorBox(error); return; }
      resources = data || [];
      renderResources();
    },
  };

  /* ===================== Core directory ===================== */
  let cores = [];
  let coreInited = false;
  let coreQ = '';

  function coreCard(c) {
    const site = A.safeUrl(c.website);
    const email = c.contact_email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.contact_email) ? c.contact_email : '';
    return `
      <article class="core-card">
        <h3>${A.esc(c.core_name)}</h3>
        ${c.department ? `<div class="small muted">${A.esc(c.department)}</div>` : ''}
        <p>${A.richText(c.description)}</p>
        ${c.ai_use_cases ? `<div class="core-ai"><strong>🤖 AI at this core</strong><div>${A.richText(c.ai_use_cases)}</div></div>` : ''}
        ${(c.tools || []).length ? `<div class="chips">${c.tools.map((t) => `<span class="chip">${A.esc(t)}</span>`).join('')}</div>` : ''}
        <div class="core-contact">
          ${c.contact_name ? `<span>👤 ${A.esc(c.contact_name)}</span>` : ''}
          ${email ? `<a href="mailto:${A.esc(email)}">✉️ ${A.esc(email)}</a>` : ''}
          ${site ? `<a href="${A.esc(site)}" target="_blank" rel="noopener">🌐 Website ↗</a>` : ''}
        </div>
      </article>`;
  }

  function renderCores() {
    const rows = cores.filter((c) => !coreQ ||
      `${c.core_name} ${c.department || ''} ${c.description} ${c.ai_use_cases || ''} ${(c.tools || []).join(' ')}`.toLowerCase().includes(coreQ));
    $('coreList').innerHTML = rows.length ? rows.map(coreCard).join('')
      : A.empty(cores.length ? 'No cores match your search.' : 'No cores listed yet. <a href="#" data-action="add-core">Add your core!</a>');
  }

  A.openCoreForm = () => A.openFormModal({
    title: 'Add your core to the directory',
    intro: '<p class="muted">Help others find who is working on what. Contact details you enter here will be shown publicly. Appears after a quick review.</p>',
    fields: A.fields.corePublic,
    submitLabel: 'Submit for review',
    wide: true,
    onSubmit: (d) => A.submitForReview('aii_cores', d),
  });

  A.modules.cores = {
    async show() {
      if (!coreInited) {
        coreInited = true;
        $('coreSearch').addEventListener('input', A.debounce((e) => { coreQ = e.target.value.trim().toLowerCase(); renderCores(); }, 200));
      }
      $('coreList').innerHTML = A.loading();
      const { data, error } = await A.sb.from('aii_cores').select('*').order('core_name', { ascending: true }).limit(500);
      if (error) { $('coreList').innerHTML = A.errorBox(error); return; }
      cores = data || [];
      renderCores();
    },
  };
})();
