/* =====================================================================
   Community Board — anonymous questions, challenges, offers of help
   ===================================================================== */
(function () {
  const A = window.AII;
  const C = A.config;
  let posts = [];
  let inited = false;
  const openSet = new Set();
  const state = { type: 'all', category: '', status: '', q: '', sort: 'active' };
  const $ = (id) => document.getElementById(id);
  const find = (id) => posts.find((p) => p.id === id);

  /* ---------- rendering ---------- */
  A.postSummary = (p) => {
    const t = C.POST_TYPES[p.post_type] || C.POST_TYPES.question;
    return `
      <a class="mini-post" href="#board/${p.id}">
        <span class="badge type-${p.post_type}">${t.icon} ${t.label}</span>
        <strong>${A.esc(p.title)}</strong>
        <span class="muted small">${p.reply_count} ${p.reply_count === 1 ? 'reply' : 'replies'} · ${A.timeAgo(p.last_activity_at || p.created_at)}${p.status === 'resolved' ? ' · ✓ resolved' : ''}</span>
      </a>`;
  };

  function postCard(p) {
    const t = C.POST_TYPES[p.post_type] || C.POST_TYPES.question;
    const mine = !!A.tokens.get('post', p.id);
    const voted = A.votes.has('post', p.id);
    const replies = p.reply_count ? `💬 ${p.reply_count} ${p.reply_count === 1 ? 'reply' : 'replies'}` : (p.post_type === 'offer' ? '💬 Respond' : '💬 Reply / help out');
    return `
      <article class="post-card${p.is_pinned ? ' pinned' : ''}${p.status === 'resolved' ? ' resolved' : ''}" id="post-${p.id}" data-id="${p.id}">
        <div class="post-vote">
          <button class="vote-btn${voted ? ' voted' : ''}" data-act="vote" ${voted ? 'disabled' : ''} title="${p.post_type === 'offer' ? 'Useful' : 'Me too'}">▲</button>
          <span class="vote-count">${p.upvotes}</span>
          <small>${p.post_type === 'offer' ? 'useful' : 'me too'}</small>
        </div>
        <div class="post-main">
          <div class="chips">
            ${p.is_pinned ? '<span class="badge badge-pin">📌 Pinned</span>' : ''}
            <span class="badge type-${p.post_type}">${t.icon} ${t.label}</span>
            ${p.category ? `<span class="chip">${A.esc(p.category)}</span>` : ''}
            ${p.status === 'resolved' ? '<span class="badge badge-ok">✓ Resolved</span>' : ''}
            ${mine ? '<span class="badge badge-mine">Your post</span>' : ''}
          </div>
          <h3 class="post-title">${A.esc(p.title)}</h3>
          <div class="post-body clamp">${A.richText(p.body)}</div>
          <div class="post-meta">by <strong>${A.esc(p.alias || 'Anonymous')}</strong>${p.core ? ` · ${A.esc(p.core)}` : ''} · <time title="${A.esc(new Date(p.created_at).toLocaleString())}">${A.timeAgo(p.created_at)}</time></div>
          <div class="card-actions">
            <button class="btn btn-sm btn-ghost" data-act="toggle">${replies}</button>
            <button class="btn btn-sm btn-ghost" data-act="share">🔗 Copy link</button>
            ${mine ? `<button class="btn btn-sm btn-ghost" data-act="${p.status === 'resolved' ? 'reopen' : 'resolve'}">${p.status === 'resolved' ? '↺ Reopen' : '✓ Mark resolved'}</button>
                      <button class="btn btn-sm btn-ghost danger" data-act="delete-post">🗑 Delete</button>` : ''}
          </div>
          <div class="replies" hidden></div>
        </div>
      </article>`;
  }

  function replyHtml(r, postToken) {
    const mine = !!A.tokens.get('reply', r.id);
    const voted = A.votes.has('reply', r.id);
    return `
      <div class="reply${r.is_helpful ? ' helpful' : ''}" data-rid="${r.id}">
        ${r.is_helpful ? '<div class="helpful-tag">✓ Marked helpful by the author</div>' : ''}
        <div class="reply-body">${A.richText(r.body)}</div>
        <div class="reply-meta">
          <span><strong>${A.esc(r.alias || 'Anonymous')}</strong> · ${A.timeAgo(r.created_at)}</span>
          <span class="reply-actions">
            <button class="vote-btn sm${voted ? ' voted' : ''}" data-act="vote-reply" ${voted ? 'disabled' : ''} title="Helpful">▲ <span class="vote-count">${r.upvotes}</span></button>
            ${postToken ? `<button class="link-btn" data-act="helpful">${r.is_helpful ? 'Unmark helpful' : '✓ Mark helpful'}</button>` : ''}
            ${mine ? '<button class="link-btn danger" data-act="delete-reply">Delete</button>' : ''}
          </span>
        </div>
      </div>`;
  }

  function filtered() {
    const q = state.q;
    const list = posts.filter((p) =>
      (state.type === 'all' || p.post_type === state.type) &&
      (!state.category || p.category === state.category) &&
      (!state.status || p.status === state.status) &&
      (!q || `${p.title} ${p.body} ${p.category || ''} ${p.core || ''} ${p.alias || ''}`.toLowerCase().includes(q)));
    const ts = (d) => new Date(d).getTime();
    const sorters = {
      active: (a, b) => ts(b.last_activity_at) - ts(a.last_activity_at),
      newest: (a, b) => ts(b.created_at) - ts(a.created_at),
      votes: (a, b) => (b.upvotes - a.upvotes) || ts(b.created_at) - ts(a.created_at),
      unanswered: (a, b) => (a.reply_count - b.reply_count) || ts(b.created_at) - ts(a.created_at),
    };
    return list.sort((a, b) => (b.is_pinned - a.is_pinned) || sorters[state.sort](a, b));
  }

  function render() {
    const rows = filtered();
    const open = posts.filter((p) => p.status === 'open').length;
    $('boardSummary').textContent = `${rows.length} of ${posts.length} posts · ${open} open · ${posts.length - open} resolved`;
    $('boardList').innerHTML = rows.length ? rows.map(postCard).join('')
      : A.empty(posts.length ? 'No posts match your filters.' : 'No posts yet. <a href="#board/new">Start the first discussion!</a>');
    openSet.forEach((id) => { if (document.getElementById('post-' + id)) expand(id); });
  }

  async function load() {
    $('boardList').innerHTML = A.loading();
    const { data, error } = await A.sb.from('aii_posts').select('*')
      .order('is_pinned', { ascending: false }).order('last_activity_at', { ascending: false }).limit(500);
    if (error) { $('boardList').innerHTML = A.errorBox(error); $('boardSummary').textContent = ''; return false; }
    posts = data || [];
    render();
    return true;
  }

  /* ---------- replies ---------- */
  async function loadReplies(card, id) {
    const box = card.querySelector('.replies');
    box.innerHTML = A.loading('Loading replies…');
    const { data, error } = await A.sb.from('aii_replies').select('*').eq('post_id', id)
      .order('is_helpful', { ascending: false }).order('created_at', { ascending: true });
    if (error) { box.innerHTML = A.errorBox(error); return; }
    const postToken = A.tokens.get('post', id);
    box.innerHTML = `
      ${data.length ? data.map((r) => replyHtml(r, postToken)).join('') : '<p class="muted small">No replies yet — be the first to help!</p>'}
      <form class="reply-form" data-post="${id}">
        <textarea name="body" rows="3" required minlength="2" maxlength="5000" placeholder="Share an answer, a suggestion, a resource, or offer to connect…"></textarea>
        <div class="reply-form-row">
          <input name="alias" maxlength="60" placeholder="Display name (optional — default: Anonymous)">
          <button class="btn btn-primary btn-sm" type="submit">Post reply</button>
        </div>
        <small class="muted">Please don't include PHI / patient data, credentials, or confidential information.</small>
      </form>`;
  }

  function expand(id) {
    const card = document.getElementById('post-' + id);
    if (!card) return;
    card.querySelector('.replies').hidden = false;
    card.querySelector('.post-body').classList.remove('clamp');
    loadReplies(card, id);
  }

  function refreshCard(id) {
    const old = document.getElementById('post-' + id);
    const p = find(id);
    if (!old || !p) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = postCard(p).trim();
    old.replaceWith(tmp.firstElementChild);
    if (openSet.has(id)) expand(id);
  }

  /* ---------- actions ---------- */
  async function ownerAction(kind, id, action) {
    const { error } = await A.sb.rpc('aii_owner_action', { p_kind: kind, p_id: id, p_token: A.tokens.get(kind, id), p_action: action });
    if (error) throw error;
  }

  async function vote(kind, id, btn) {
    if (A.votes.has(kind, id)) return;
    btn.disabled = true;
    const { data, error } = await A.sb.rpc('aii_upvote', { p_kind: kind, p_id: id });
    if (error) { btn.disabled = false; throw error; }
    A.votes.add(kind, id);
    btn.classList.add('voted');
    const c = btn.parentElement.querySelector('.vote-count');
    if (c) c.textContent = data;
    if (kind === 'post') { const p = find(id); if (p) p.upvotes = data; }
  }

  async function onListClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.post-card');
    const id = card.dataset.id;
    const p = find(id);
    const rid = btn.closest('.reply') ? btn.closest('.reply').dataset.rid : null;
    try {
      switch (btn.dataset.act) {
        case 'toggle': {
          const box = card.querySelector('.replies');
          if (box.hidden) { openSet.add(id); expand(id); }
          else { openSet.delete(id); box.hidden = true; card.querySelector('.post-body').classList.add('clamp'); }
          break;
        }
        case 'vote': await vote('post', id, btn); break;
        case 'vote-reply': await vote('reply', rid, btn); break;
        case 'share': A.copyText(`${location.origin}${location.pathname}#board/${id}`); break;
        case 'resolve':
        case 'reopen':
          await ownerAction('post', id, btn.dataset.act);
          p.status = btn.dataset.act === 'resolve' ? 'resolved' : 'open';
          A.toast(p.status === 'resolved' ? 'Marked as resolved — glad it worked out!' : 'Reopened', 'success');
          refreshCard(id);
          break;
        case 'delete-post':
          if (!confirm('Delete this post and all of its replies? This cannot be undone.')) return;
          await ownerAction('post', id, 'delete');
          posts = posts.filter((x) => x.id !== id);
          openSet.delete(id);
          A.toast('Post deleted', 'success');
          render();
          break;
        case 'delete-reply':
          if (!confirm('Delete your reply?')) return;
          await ownerAction('reply', rid, 'delete');
          p.reply_count = Math.max(0, p.reply_count - 1);
          refreshCard(id);
          break;
        case 'helpful': {
          const { data, error } = await A.sb.rpc('aii_mark_helpful', { p_reply_id: rid, p_post_token: A.tokens.get('post', id) });
          if (error) throw error;
          if (data) { p.status = 'resolved'; A.toast('Marked helpful — thanks for closing the loop!', 'success'); }
          refreshCard(id);
          break;
        }
        default: break;
      }
    } catch (err) { A.handleError(err); }
  }

  async function onReplySubmit(e) {
    const form = e.target.closest('.reply-form');
    if (!form) return;
    e.preventDefault();
    const postId = form.dataset.post;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    const token = A.newToken();
    try {
      const { data, error } = await A.sb.rpc('aii_create_reply', {
        p_post_id: postId,
        p_body: form.elements.body.value.trim(),
        p_alias: form.elements.alias.value.trim(),
        p_token: token,
      });
      if (error) throw error;
      A.tokens.set('reply', data, token);
      const p = find(postId);
      if (p) { p.reply_count += 1; p.last_activity_at = new Date().toISOString(); }
      A.toast('Reply posted — thank you for helping!', 'success');
      refreshCard(postId);
    } catch (err) { A.handleError(err); btn.disabled = false; }
  }

  A.openNewPost = () => A.openFormModal({
    title: 'Start a discussion',
    intro: `<div class="notice">
        <strong>🕶 Anonymous by default.</strong> No login is needed and your post is not linked to your identity in the database.
        This browser keeps a private key so <em>you</em> can later mark your post resolved or delete it.<br>
        <strong>⚠️ Never include</strong> PHI / patient data, passwords, or confidential/unpublished information.
      </div>`,
    fields: A.fields.post,
    values: { post_type: 'question' },
    submitLabel: 'Post',
    wide: true,
    onSubmit: async (d) => {
      const token = A.newToken();
      const { data, error } = await A.sb.rpc('aii_create_post', {
        p_title: d.title, p_body: d.body, p_post_type: d.post_type, p_category: d.category,
        p_alias: d.alias, p_core: d.core, p_token: token,
      });
      if (error) throw error;
      A.tokens.set('post', data, token);
      A.toast('Posted! Thanks for sharing with the community.', 'success');
      if (location.hash !== '#board') location.hash = '#board';
      else await load();
    },
  });

  function focusPost(id) {
    let card = document.getElementById('post-' + id);
    if (!card && find(id)) {
      Object.assign(state, { type: 'all', category: '', status: '', q: '' });
      syncControls();
      render();
      card = document.getElementById('post-' + id);
    }
    if (!card) { A.toast('That post was not found (it may have been removed).', 'error'); return; }
    openSet.add(id);
    expand(id);
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.classList.add('flash');
    setTimeout(() => card.classList.remove('flash'), 2000);
  }

  function syncControls() {
    document.querySelectorAll('#boardTypeTabs [data-type]').forEach((b) => b.classList.toggle('active', b.dataset.type === state.type));
    $('boardCategory').value = state.category;
    $('boardStatus').value = state.status;
    $('boardSearch').value = state.q;
  }

  function init() {
    inited = true;
    $('boardTypeTabs').innerHTML = `<button class="pill active" data-type="all">All</button>` +
      Object.entries(C.POST_TYPES).map(([k, t]) => `<button class="pill" data-type="${k}">${t.icon} ${t.label}</button>`).join('');
    $('boardCategory').innerHTML = '<option value="">All topics</option>' + C.BOARD_CATEGORIES.map((c) => `<option>${A.esc(c)}</option>`).join('');
    $('boardTypeTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      state.type = b.dataset.type; syncControls(); render();
    });
    $('boardCategory').addEventListener('change', (e) => { state.category = e.target.value; render(); });
    $('boardStatus').addEventListener('change', (e) => { state.status = e.target.value; render(); });
    $('boardSort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
    $('boardSearch').addEventListener('input', A.debounce((e) => { state.q = e.target.value.trim().toLowerCase(); render(); }, 200));
    $('boardRefresh').addEventListener('click', load);
    $('boardList').addEventListener('click', onListClick);
    $('boardList').addEventListener('submit', onReplySubmit);
  }

  A.modules.board = {
    async show(param) {
      if (!inited) init();
      const ok = await load();
      if (param === 'new') { history.replaceState(null, '', '#board'); A.openNewPost(); }
      else if (param && ok) focusPost(param);
    },
  };
})();
