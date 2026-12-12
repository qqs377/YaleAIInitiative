/* =====================================================================
   Highlights — ideas, tips, use cases (community submissions reviewed)
   ===================================================================== */
(function () {
  const A = window.AII;
  let items = [];
  let tag = '';
  let inited = false;

  A.highlightCard = (h) => {
    const link = A.safeUrl(h.link);
    const voted = A.votes.has('highlight', h.id);
    return `
      <article class="hl-card${h.is_pinned ? ' pinned' : ''}">
        <div class="chips">
          <span class="chip chip-accent">${A.esc(h.tag || 'Idea')}</span>
          ${h.is_pinned ? '<span class="badge badge-pin">📌 Pinned</span>' : ''}
        </div>
        <h3>${A.esc(h.title)}</h3>
        <div class="hl-body">${A.richText(h.body)}</div>
        ${link ? `<a class="link-arrow" href="${A.esc(link)}" target="_blank" rel="noopener">Learn more →</a>` : ''}
        <div class="hl-foot">
          <span class="muted small">${h.author ? A.esc(h.author) + ' · ' : ''}${A.fmtDate(h.created_at)}</span>
          <button class="like-btn${voted ? ' voted' : ''}" data-action="like-highlight" data-id="${h.id}" ${voted ? 'disabled' : ''} title="Like">♥ <span class="vote-count">${h.likes || 0}</span></button>
        </div>
      </article>`;
  };

  A.likeHighlight = async (btn) => {
    const id = btn.dataset.id;
    if (A.votes.has('highlight', id)) return;
    btn.disabled = true;
    const { data, error } = await A.sb.rpc('aii_upvote', { p_kind: 'highlight', p_id: id });
    if (error) { btn.disabled = false; A.handleError(error); return; }
    A.votes.add('highlight', id);
    document.querySelectorAll(`[data-action="like-highlight"][data-id="${id}"]`).forEach((b) => {
      b.classList.add('voted'); b.disabled = true;
      b.querySelector('.vote-count').textContent = data;
    });
    const it = items.find((x) => x.id === id); if (it) it.likes = data;
  };

  A.openHighlightForm = () => A.openFormModal({
    title: 'Share an idea or highlight',
    intro: '<p class="muted">Got an idea, a tip, or a small win with AI in your core? Share it! Submissions appear after a quick review.</p>',
    fields: A.fields.highlightPublic,
    submitLabel: 'Submit for review',
    onSubmit: (d) => A.submitForReview('aii_highlights', d),
  });

  function render() {
    const tags = [...new Set(items.map((h) => h.tag || 'Idea'))].sort();
    document.getElementById('hlTags').innerHTML =
      [`<button class="pill${tag === '' ? ' active' : ''}" data-tag="">All</button>`]
        .concat(tags.map((t) => `<button class="pill${tag === t ? ' active' : ''}" data-tag="${A.esc(t)}">${A.esc(t)}</button>`)).join('');
    const rows = items.filter((h) => !tag || (h.tag || 'Idea') === tag);
    document.getElementById('hlList').innerHTML = rows.length ? rows.map(A.highlightCard).join('')
      : A.empty('No highlights yet. <a href="#" data-action="share-highlight">Share the first idea!</a>');
  }

  A.modules.highlights = {
    async show() {
      if (!inited) {
        inited = true;
        document.getElementById('hlTags').addEventListener('click', (e) => {
          const b = e.target.closest('[data-tag]');
          if (!b) return;
          tag = b.dataset.tag; render();
        });
      }
      const list = document.getElementById('hlList');
      list.innerHTML = A.loading();
      const { data, error } = await A.sb.from('aii_highlights').select('*')
        .order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(300);
      if (error) { list.innerHTML = A.errorBox(error); return; }
      items = data || [];
      render();
    },
  };
})();
