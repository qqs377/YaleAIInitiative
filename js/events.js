/* =====================================================================
   Events & News
   ===================================================================== */
(function () {
  const A = window.AII;
  let items = [];
  let tab = 'upcoming';
  let inited = false;

  const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isUpcoming = (e) => e.kind === 'event' && e.event_date && new Date(e.end_date || e.event_date) >= startOfToday();

  function whenText(e) {
    if (!e.event_date) return '';
    const s = new Date(e.event_date);
    let t = `${A.fmtDate(s, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })} · ${A.fmtTime(s)}`;
    if (e.end_date) {
      const en = new Date(e.end_date);
      t += s.toDateString() === en.toDateString() ? ` – ${A.fmtTime(en)}` : ` – ${A.fmtDate(en)} ${A.fmtTime(en)}`;
    }
    return t;
  }

  A.eventCard = (e) => {
    A.cache.events[e.id] = e;
    const d = new Date(e.event_date || e.created_at);
    const link = A.safeUrl(e.link);
    const img = A.safeUrl(e.image_url);
    const upcoming = isUpcoming(e);
    return `
      <article class="event-card${e.is_featured ? ' featured' : ''}">
        ${img ? `<img class="event-img" src="${A.esc(img)}" alt="" loading="lazy">` : ''}
        <div class="event-inner">
          <div class="date-block">
            <span class="m">${d.toLocaleDateString(undefined, { month: 'short' })}</span>
            <span class="d">${d.getDate()}</span>
            <span class="y">${d.getFullYear()}</span>
          </div>
          <div class="event-content">
            <div class="chips">
              <span class="badge ${e.kind === 'news' ? 'badge-news' : 'badge-event'}">${e.kind === 'news' ? '📰 News' : '📅 Event'}</span>
              ${e.is_featured ? '<span class="badge badge-pin">★ Featured</span>' : ''}
              ${e.kind === 'event' && !upcoming ? '<span class="badge badge-muted">Past</span>' : ''}
            </div>
            <h3>${A.esc(e.title)}</h3>
            ${e.kind === 'event' ? `<p class="event-meta">${A.esc(whenText(e))}${e.location ? ` · 📍 ${A.esc(e.location)}` : ''}</p>` : ''}
            ${e.summary ? `<p>${A.richText(e.summary)}</p>` : ''}
            <div class="card-actions">
              ${e.body ? `<button class="btn btn-sm btn-ghost" data-action="event-details" data-id="${e.id}">Details</button>` : ''}
              ${e.kind === 'event' && upcoming ? `<button class="btn btn-sm btn-ghost" data-action="event-ics" data-id="${e.id}">📆 Add to calendar</button>` : ''}
              ${link ? `<a class="btn btn-sm btn-primary" href="${A.esc(link)}" target="_blank" rel="noopener">${upcoming ? 'Register / info ↗' : 'Learn more ↗'}</a>` : ''}
            </div>
          </div>
        </div>
      </article>`;
  };

  A.showEventDetails = (id) => {
    const e = A.cache.events[id];
    if (!e) return;
    const link = A.safeUrl(e.link);
    const img = A.safeUrl(e.image_url);
    A.modal.open(e.title, `
      ${img ? `<img class="modal-img" src="${A.esc(img)}" alt="">` : ''}
      ${e.kind === 'event' ? `<p class="event-meta">${A.esc(whenText(e))}${e.location ? ` · 📍 ${A.esc(e.location)}` : ''}</p>` : `<p class="muted">${A.fmtDate(e.event_date || e.created_at)}</p>`}
      ${e.summary ? `<p class="lead-sm">${A.richText(e.summary)}</p>` : ''}
      <div class="prose">${A.richText(e.body)}</div>
      <div class="card-actions">
        ${e.kind === 'event' && isUpcoming(e) ? `<button class="btn btn-ghost" data-action="event-ics" data-id="${e.id}">📆 Add to calendar</button>` : ''}
        ${link ? `<a class="btn btn-primary" href="${A.esc(link)}" target="_blank" rel="noopener">Open link ↗</a>` : ''}
      </div>`, { wide: true });
  };

  // used by the home page
  A.fetchFeaturedEvent = async () => {
    const { data, error } = await A.sb.from('aii_events').select('*')
      .eq('kind', 'event').gte('event_date', startOfToday().toISOString())
      .order('is_featured', { ascending: false }).order('event_date', { ascending: true }).limit(1);
    if (error) throw error;
    if (data && data.length) return data[0];
    const r = await A.sb.from('aii_events').select('*').order('event_date', { ascending: false, nullsFirst: false }).limit(1);
    if (r.error) throw r.error;
    return (r.data || [])[0] || null;
  };

  function render() {
    const list = document.getElementById('eventsList');
    let rows;
    if (tab === 'upcoming') rows = items.filter(isUpcoming).sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
    else if (tab === 'past') rows = items.filter((e) => e.kind === 'event' && !isUpcoming(e)).sort((a, b) => new Date(b.event_date || 0) - new Date(a.event_date || 0));
    else rows = items.filter((e) => e.kind === 'news').sort((a, b) => new Date(b.event_date || b.created_at) - new Date(a.event_date || a.created_at));
    const msg = { upcoming: 'No upcoming events yet — stay tuned! Join the community to get notified.', past: 'No past events yet.', news: 'No news yet.' };
    list.innerHTML = rows.length ? rows.map(A.eventCard).join('') : A.empty(msg[tab]);
  }

  A.modules.events = {
    async show() {
      if (!inited) {
        inited = true;
        document.getElementById('eventTabs').addEventListener('click', (e) => {
          const b = e.target.closest('[data-tab]');
          if (!b) return;
          tab = b.dataset.tab;
          document.querySelectorAll('#eventTabs [data-tab]').forEach((x) => x.classList.toggle('active', x === b));
          render();
        });
      }
      const list = document.getElementById('eventsList');
      list.innerHTML = A.loading();
      const { data, error } = await A.sb.from('aii_events').select('*').limit(500);
      if (error) { list.innerHTML = A.errorBox(error); return; }
      items = data || [];
      render();
    },
  };
})();
