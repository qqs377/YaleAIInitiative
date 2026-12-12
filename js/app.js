/* =====================================================================
   App shell: router, home dashboard, join form, global click actions
   ===================================================================== */
(function () {
  const A = window.AII;
  const $ = (id) => document.getElementById(id);
  const ROUTES = ['home', 'events', 'highlights', 'board', 'tutorials', 'resources', 'cores', 'about', 'admin'];

  /* ---------------- Home ---------------- */
  async function section(id, fn) {
    const el = $(id);
    try { await fn(el); } catch (err) { el.innerHTML = A.errorBox(err); }
  }

  A.modules.home = {
    show() {
      section('homeStats', async (el) => {
        const { data, error } = await A.sb.rpc('aii_stats');
        if (error) throw error;
        const s = data || {};
        const tiles = [
          ['members', 'Members'], ['cores', 'Cores listed'], ['posts', 'Discussions'],
          ['replies', 'Replies'], ['tutorials', 'Tutorials'], ['resources', 'Resources'],
        ];
        el.innerHTML = tiles.map(([k, l]) => `<div class="stat"><span class="stat-n">${Number(s[k] || 0).toLocaleString()}</span><span class="stat-l">${l}</span></div>`).join('');
      });

      section('homeEvent', async (el) => {
        el.innerHTML = A.loading();
        const e = await A.fetchFeaturedEvent();
        el.innerHTML = e ? A.eventCard(e) : A.empty('No events yet — stay tuned!');
      });

      section('homeHighlights', async (el) => {
        el.innerHTML = A.loading();
        const { data, error } = await A.sb.from('aii_highlights').select('*')
          .order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(3);
        if (error) throw error;
        el.innerHTML = data.length ? data.map(A.highlightCard).join('') : A.empty('No highlights yet.');
      });

      section('homePosts', async (el) => {
        el.innerHTML = A.loading();
        const { data, error } = await A.sb.from('aii_posts').select('*')
          .order('last_activity_at', { ascending: false }).limit(6);
        if (error) throw error;
        el.innerHTML = data.length ? data.map(A.postSummary).join('') : A.empty('No discussions yet. <a href="#board/new">Start one!</a>');
      });

      section('homeTutorials', async (el) => {
        el.innerHTML = A.loading();
        const { data, error } = await A.sb.from('aii_tutorials').select('*').order('created_at', { ascending: false }).limit(3);
        if (error) throw error;
        el.innerHTML = data.length ? data.map(A.tutorialCard).join('') : A.empty('No tutorials yet.');
      });
    },
  };

  /* ---------------- About / Join ---------------- */
  let aboutInited = false;
  A.modules.about = {
    show() {
      if (aboutInited) return;
      aboutInited = true;
      const form = $('joinForm');
      form.querySelector('.form-grid').innerHTML = A.form.html(A.fields.member, { wants_updates: true });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('[type=submit]');
        btn.disabled = true;
        try {
          const { error } = await A.sb.from('aii_members').insert(A.form.read(form, A.fields.member));
          if (error) throw error;
          form.innerHTML = `<div class="state state-success">🎉 Welcome to the community! The organizers will be in touch about upcoming events.<br>
            <a href="#board/new">Introduce yourself on the board →</a></div>`;
          try { localStorage.setItem('aii_joined', '1'); } catch (x) { /* ignore */ }
        } catch (err) { A.handleError(err); btn.disabled = false; }
      });
      if (A.config.CONTACT_EMAIL) {
        $('contactLine').innerHTML = `Questions? Email <a href="mailto:${A.esc(A.config.CONTACT_EMAIL)}">${A.esc(A.config.CONTACT_EMAIL)}</a>.`;
      }
    },
  };

  /* ---------------- Router ---------------- */
  function parseHash() {
    const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [r, ...rest] = raw.split('/');
    return { route: ROUTES.includes(r) ? r : 'home', param: rest.join('/') || null };
  }

  function route() {
    const { route: r, param } = parseHash();
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== 'view-' + r; });
    document.querySelectorAll('#mainNav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + r));
    $('mainNav').classList.remove('open');
    A.modal.close();
    if (!param) window.scrollTo({ top: 0 });
    const mod = A.modules[r];
    if (mod && mod.show) Promise.resolve(mod.show(param)).catch(A.handleError);
  }

  /* ---------------- Global delegated actions ---------------- */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { A.modal.close(); return; }
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const id = t.dataset.id;
    switch (t.dataset.action) {
      case 'event-details': A.showEventDetails(id); break;
      case 'event-ics': A.downloadIcs(A.cache.events[id]); break;
      case 'play-video': A.playTutorial(id); break;
      case 'like-highlight': A.likeHighlight(t); break;
      case 'share-highlight': e.preventDefault(); A.openHighlightForm(); break;
      case 'suggest-tutorial': e.preventDefault(); A.openTutorialForm(); break;
      case 'suggest-resource': e.preventDefault(); A.openResourceForm(); break;
      case 'add-core': e.preventDefault(); A.openCoreForm(); break;
      default: break;
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('modal').hidden) A.modal.close(); });

  window.addEventListener('hashchange', route);
  $('navToggle').addEventListener('click', () => $('mainNav').classList.toggle('open'));
  $('year').textContent = new Date().getFullYear();
  route();
})();
