/* =====================================================================
   Tutorials — YouTube / Vimeo links or video files stored in the repo
   ===================================================================== */
(function () {
  const A = window.AII;
  const C = A.config;
  let items = [];
  let inited = false;
  const state = { level: '', category: '', q: '' };
  const $ = (id) => document.getElementById(id);

  A.tutorialCard = (t) => {
    A.cache.tutorials[t.id] = t;
    const thumb = A.videoThumb(t.video_url);
    const lvl = (t.level || '').toLowerCase();
    return `
      <article class="tut-card">
        <button class="tut-thumb" data-action="play-video" data-id="${t.id}" aria-label="Play ${A.esc(t.title)}">
          ${thumb ? `<img src="${A.esc(thumb)}" alt="" loading="lazy">` : '<div class="thumb-placeholder">🎬</div>'}
          <span class="play-icon">▶</span>
          ${t.duration ? `<span class="duration">${A.esc(t.duration)}</span>` : ''}
        </button>
        <div class="tut-body">
          <div class="chips">
            ${t.level ? `<span class="badge level-${A.esc(lvl)}">${A.esc(t.level)}</span>` : ''}
            ${t.category ? `<span class="chip">${A.esc(t.category)}</span>` : ''}
          </div>
          <h3>${A.esc(t.title)}</h3>
          ${t.description ? `<p class="muted clamp-3">${A.esc(t.description)}</p>` : ''}
          ${t.presenter ? `<p class="small muted">🎤 ${A.esc(t.presenter)}</p>` : ''}
        </div>
      </article>`;
  };

  A.playTutorial = (id) => {
    const t = A.cache.tutorials[id];
    if (!t) return;
    const ext = A.safeUrl(t.video_url);
    A.modal.open(t.title, `
      <div class="video-wrap">${A.videoEmbed(t.video_url)}</div>
      <div class="chips" style="margin-top:12px">
        ${t.level ? `<span class="badge">${A.esc(t.level)}</span>` : ''}
        ${t.category ? `<span class="chip">${A.esc(t.category)}</span>` : ''}
        ${t.duration ? `<span class="chip">⏱ ${A.esc(t.duration)}</span>` : ''}
        ${t.presenter ? `<span class="chip">🎤 ${A.esc(t.presenter)}</span>` : ''}
      </div>
      ${t.description ? `<div class="prose">${A.richText(t.description)}</div>` : ''}
      ${ext ? `<p class="small"><a href="${A.esc(ext)}" target="_blank" rel="noopener">Open in a new tab ↗</a></p>` : ''}`, { wide: true });
  };

  A.openTutorialForm = () => A.openFormModal({
    title: 'Suggest a tutorial video',
    intro: '<p class="muted">Recorded a demo, or found a great video? Share the link — it appears after a quick review.</p>',
    fields: A.fields.tutorialPublic,
    submitLabel: 'Submit for review',
    onSubmit: (d) => A.submitForReview('aii_tutorials', d),
  });

  function render() {
    const q = state.q;
    const rows = items.filter((t) =>
      (!state.level || t.level === state.level) &&
      (!state.category || t.category === state.category) &&
      (!q || `${t.title} ${t.description || ''} ${t.presenter || ''} ${t.category || ''}`.toLowerCase().includes(q)));
    $('tutList').innerHTML = rows.length ? rows.map(A.tutorialCard).join('')
      : A.empty(items.length ? 'No tutorials match your filters.' : 'No tutorials yet. <a href="#" data-action="suggest-tutorial">Suggest one!</a>');
  }

  A.modules.tutorials = {
    async show() {
      if (!inited) {
        inited = true;
        $('tutLevel').innerHTML = '<option value="">All levels</option>' + C.TUTORIAL_LEVELS.map((l) => `<option>${A.esc(l)}</option>`).join('');
        $('tutCategory').innerHTML = '<option value="">All categories</option>' + C.TUTORIAL_CATEGORIES.map((l) => `<option>${A.esc(l)}</option>`).join('');
        $('tutLevel').addEventListener('change', (e) => { state.level = e.target.value; render(); });
        $('tutCategory').addEventListener('change', (e) => { state.category = e.target.value; render(); });
        $('tutSearch').addEventListener('input', A.debounce((e) => { state.q = e.target.value.trim().toLowerCase(); render(); }, 200));
      }
      $('tutList').innerHTML = A.loading();
      const { data, error } = await A.sb.from('aii_tutorials').select('*').order('created_at', { ascending: false }).limit(500);
      if (error) { $('tutList').innerHTML = A.errorBox(error); return; }
      items = data || [];
      render();
    },
  };
})();
