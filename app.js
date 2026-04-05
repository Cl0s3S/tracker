/* ============================================
   TRACKER — app.js
   Life Dashboard module
   ============================================ */

'use strict';

/* ═══════════════════════════════════════════
   STORAGE
═══════════════════════════════════════════ */
const STORAGE_KEY = 'tracker_v1';

function loadBooks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(e) { return []; }
}
function saveBooks(books) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

let books = loadBooks();

/* ═══════════════════════════════════════════
   UTILS
═══════════════════════════════════════════ */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function fmt(n) { return Math.round(n).toLocaleString('fr-FR'); }

function dateLabel(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysUntil(isoDate) {
  const diff = new Date(isoDate) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

const TYPE_EMOJI = { roman: '📖', manga: '🎌', bd: '🖼' };
const TYPE_LABEL = { roman: 'roman', manga: 'manga', bd: 'bd' };

/* ═══════════════════════════════════════════
   DATE HEADER
═══════════════════════════════════════════ */
document.getElementById('hdr-date').textContent =
  new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/* ═══════════════════════════════════════════
   GLOBAL STATS
═══════════════════════════════════════════ */
function renderGlobalStats() {
  const el = document.getElementById('global-stats');
  const total    = books.length;
  const reading  = books.filter(b => b.status === 'reading').length;
  const done     = books.filter(b => b.status === 'done').length;

  // Total pages lues tous livres confondus
  const totalPagesRead = books.reduce((acc, b) => {
    const cur = b.sessions.length ? b.sessions[b.sessions.length - 1].page : b.startPage;
    return acc + (cur - b.startPage);
  }, 0);

  el.innerHTML = `
    <div class="gs-item"><div class="gs-lbl">livres</div><div class="gs-val">${total}</div><div class="gs-sub">${reading} en cours</div></div>
    <div class="gs-item"><div class="gs-lbl">terminés</div><div class="gs-val">${done}</div><div class="gs-sub">sur ${total}</div></div>
    <div class="gs-item"><div class="gs-lbl">pages lues</div><div class="gs-val">${fmt(totalPagesRead)}</div><div class="gs-sub">au total</div></div>
    <div class="gs-item"><div class="gs-lbl">résumés</div><div class="gs-val">${books.reduce((a, b) => a + b.resumes.length, 0)}</div><div class="gs-sub">rédigés</div></div>`;
}

/* ═══════════════════════════════════════════
   LIBRARY VIEW
═══════════════════════════════════════════ */
let currentFilter = 'all';

function getCurrentPage(book) {
  if (!book.sessions.length) return book.startPage;
  return book.sessions[book.sessions.length - 1].page;
}

function getProgress(book) {
  const cur = getCurrentPage(book);
  return Math.min(((cur - book.startPage) / (book.totalPages - book.startPage)) * 100, 100);
}

function renderLibrary() {
  renderGlobalStats();
  const grid   = document.getElementById('books-grid');
  const empty  = document.getElementById('empty-state');

  let filtered = books;
  if (currentFilter === 'reading') filtered = books.filter(b => b.status === 'reading');
  else if (currentFilter === 'done')  filtered = books.filter(b => b.status === 'done');
  else if (['roman','manga','bd'].includes(currentFilter)) filtered = books.filter(b => b.type === currentFilter);

  grid.innerHTML = '';

  if (!filtered.length) {
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  filtered.forEach((book, i) => {
    const pct     = getProgress(book);
    const curPage = getCurrentPage(book);
    const card    = document.createElement('div');
    card.className = 'book-card';
    card.style.animationDelay = (i * 50) + 'ms';

    let deadlineHtml = '';
    if (book.deadline && book.status !== 'done') {
      const days = daysUntil(book.deadline);
      deadlineHtml = `<div class="book-deadline ${days <= 7 ? 'urgent' : ''}">📅 ${days > 0 ? `${days}j restants` : 'dépassé'}</div>`;
    }

    const doneHtml = book.status === 'done' ? '<div class="book-status-done">✓ terminé</div>' : '';

    card.innerHTML = `
      <div class="book-cover" style="background:${book.color}22; position:relative">
        <div class="book-cover-type">${TYPE_EMOJI[book.type] || '📖'}</div>
        <div class="book-cover-overlay"></div>
        ${doneHtml}
      </div>
      <div class="book-body">
        <div class="book-type-badge">${TYPE_LABEL[book.type]}</div>
        <div class="book-title">${book.title}</div>
        ${book.author ? `<div class="book-author">${book.author}</div>` : ''}
        ${deadlineHtml}
        <div class="book-progress-wrap">
          <div class="book-progress-bar-bg">
            <div class="book-progress-bar-fill" style="background:${book.color}; width:0%" data-w="${pct.toFixed(1)}"></div>
          </div>
          <div class="book-progress-row">
            <span>p.${curPage} / ${book.totalPages}</span>
            <span class="book-progress-pct">${pct.toFixed(0)}%</span>
          </div>
        </div>
      </div>`;

    card.addEventListener('click', () => openDetail(book.id));
    grid.appendChild(card);
  });

  // animate bars
  requestAnimationFrame(() => {
    document.querySelectorAll('.book-progress-bar-fill[data-w]').forEach(b => {
      b.style.width = b.dataset.w + '%';
    });
  });
}

/* ── filters ── */
document.querySelectorAll('.filter-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    currentFilter = pill.dataset.filter;
    renderLibrary();
  });
});

/* ═══════════════════════════════════════════
   DETAIL VIEW
═══════════════════════════════════════════ */
function openDetail(bookId) {
  const book = books.find(b => b.id === bookId);
  if (!book) return;

  document.getElementById('view-library').style.display = 'none';
  const detailSec = document.getElementById('view-detail');
  detailSec.style.display = 'block';

  renderDetail(book);
  window.scrollTo(0, 0);
}

function closeDetail() {
  document.getElementById('view-detail').style.display  = 'none';
  document.getElementById('view-library').style.display = 'block';
  renderLibrary();
}

function renderDetail(book) {
  const el   = document.getElementById('detail-content');
  const pct  = getProgress(book);
  const cur  = getCurrentPage(book);

  /* ── stats ── */
  const sessions = book.sessions;
  let speedHtml = '';
  let projHtml  = '';
  let avgHtml   = '';
  let streakHtml = '';

  if (sessions.length >= 2) {
    // pages lues par session
    const pagesPerSession = sessions.map((s, i) => {
      const prev = i === 0 ? book.startPage : sessions[i - 1].page;
      const days = Math.max(1, Math.round((new Date(s.date) - new Date(i === 0 ? book.createdAt : sessions[i-1].date)) / 86400000));
      return (s.page - prev) / days;
    });
    const avgSpeed = pagesPerSession.reduce((a, b) => a + b, 0) / pagesPerSession.length;
    const remaining = book.totalPages - cur;
    const daysLeft  = avgSpeed > 0 ? Math.ceil(remaining / avgSpeed) : null;
    const projDate  = daysLeft != null ? new Date(Date.now() + daysLeft * 86400000) : null;

    speedHtml  = `<div class="stat-card"><div class="stat-card-lbl">vitesse moy.</div><div class="stat-card-val">${avgSpeed.toFixed(1)}</div><div class="stat-card-sub">pages / jour</div></div>`;
    avgHtml    = `<div class="stat-card"><div class="stat-card-lbl">sessions</div><div class="stat-card-val">${sessions.length}</div><div class="stat-card-sub">enregistrées</div></div>`;

    if (projDate && book.status !== 'done') {
      const daysUntilEnd = Math.ceil((projDate - new Date()) / 86400000);
      const isLate = book.deadline && projDate > new Date(book.deadline);
      projHtml = `<div class="stat-card"><div class="stat-card-lbl">fin estimée</div><div class="stat-card-val ${isLate ? 'stat-card-warn' : 'stat-card-ok'}">${projDate.toLocaleDateString('fr-FR', { day:'numeric', month:'short' })}</div><div class="stat-card-sub">dans ${daysUntilEnd}j</div></div>`;
    }
  } else if (sessions.length === 1) {
    avgHtml = `<div class="stat-card"><div class="stat-card-lbl">sessions</div><div class="stat-card-val">1</div><div class="stat-card-sub">enregistrée</div></div>`;
  }

  const pagesRead   = cur - book.startPage;
  const pagesLeft   = book.totalPages - cur;
  const resumesCount = book.resumes.length;

  /* ── sessions list ── */
  const sessionsHtml = sessions.length
    ? [...sessions].reverse().map((s, i) => {
        const idx     = sessions.length - 1 - i;
        const prevPg  = idx === 0 ? book.startPage : sessions[idx - 1].page;
        const read    = s.page - prevPg;
        return `
          <div class="session-item" style="animation-delay:${i*40}ms">
            <div class="session-dot" style="background:${book.color}"></div>
            <div class="session-info">
              <div class="session-date">${dateLabel(s.date)}</div>
              <div class="session-pages-read">+${read} pages lues</div>
            </div>
            <div class="session-page-num">p. ${s.page}</div>
          </div>`;
      }).join('')
    : `<div style="padding:16px 0;text-align:center;color:var(--muted);font-size:12px">aucune session enregistrée</div>`;

  /* ── resumes ── */
  const resumesHtml = book.resumes.length
    ? book.resumes.map((r, i) => `
        <div class="resume-card" id="resume-card-${r.id}">
          <div class="resume-card-hdr" onclick="toggleResume('${r.id}')">
            <div>
              <div class="resume-card-title">résumé ${i + 1}</div>
              <div class="resume-card-pages">p. ${r.fromPage} → ${r.toPage}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="resume-card-del" onclick="event.stopPropagation();deleteResume('${book.id}','${r.id}')">×</button>
              <span class="resume-card-arrow">›</span>
            </div>
          </div>
          <div class="resume-card-body">
            ${r.ideas ? `<div class="resume-section"><div class="resume-section-lbl">🔑 idées clés</div><div class="resume-section-text">${escHtml(r.ideas)}</div></div>` : ''}
            ${r.insights ? `<div class="resume-section"><div class="resume-section-lbl">💡 insights</div><div class="resume-section-text">${escHtml(r.insights)}</div></div>` : ''}
            ${r.questions ? `<div class="resume-section"><div class="resume-section-lbl">❓ questions</div><div class="resume-section-text">${escHtml(r.questions)}</div></div>` : ''}
          </div>
        </div>`).join('')
    : '';

  /* ── deadline ── */
  let deadlineBanner = '';
  if (book.deadline && book.status !== 'done') {
    const days = daysUntil(book.deadline);
    const cls  = days <= 7 ? 'stat-card-warn' : 'stat-card-ok';
    deadlineBanner = `<div class="stat-card" style="margin-bottom:8px"><div class="stat-card-lbl">date limite</div><div class="stat-card-val ${cls}">${dateLabel(book.deadline)}</div><div class="stat-card-sub">${days > 0 ? `${days} jours restants` : 'dépassée'}</div></div>`;
  }

  el.innerHTML = `
    <button class="detail-back" onclick="closeDetail()">← bibliothèque</button>

    <div class="detail-hero">
      <div class="detail-cover" style="background:${book.color}22">${TYPE_EMOJI[book.type] || '📖'}</div>
      <div class="detail-info">
        <div class="detail-type">${TYPE_LABEL[book.type]} · ajouté le ${dateLabel(book.createdAt)}</div>
        <div class="detail-title">${book.title}</div>
        ${book.author ? `<div class="detail-author">${book.author}</div>` : ''}
        <div class="detail-progress-big">
          <div class="detail-pct-big" style="color:${book.color}">${pct.toFixed(0)}%</div>
          <div class="detail-pages-sub">p. ${cur} sur ${book.totalPages} — ${pagesRead} lues · ${pagesLeft} restantes</div>
          <div class="detail-bar-bg">
            <div class="detail-bar-fill" style="background:${book.color};width:0%" id="detail-bar"></div>
          </div>
        </div>
        <div class="detail-actions">
          ${book.status !== 'done' ? `<button class="btn-action primary" onclick="openSessionModal('${book.id}')">📖 session de lecture</button>` : ''}
          <button class="btn-action" onclick="openResumeModal('${book.id}')">✍️ résumé</button>
          ${book.status !== 'done' ? `<button class="btn-action" onclick="markDone('${book.id}')">✓ terminer</button>` : ''}
          <button class="btn-action danger" onclick="deleteBook('${book.id}')">supprimer</button>
        </div>
      </div>
    </div>

    <!-- stats -->
    <div class="stats-section">
      <div class="section-title">statistiques</div>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-card-lbl">pages lues</div><div class="stat-card-val">${fmt(pagesRead)}</div><div class="stat-card-sub">sur ${fmt(book.totalPages)}</div></div>
        <div class="stat-card"><div class="stat-card-lbl">résumés</div><div class="stat-card-val">${resumesCount}</div><div class="stat-card-sub">rédigés</div></div>
        ${speedHtml}${avgHtml}${projHtml}${deadlineBanner}
      </div>
    </div>

    <!-- sessions -->
    <div class="section-title">historique des sessions</div>
    <div class="sessions-list">${sessionsHtml}</div>

    <!-- résumés -->
    <div class="section-title">résumés</div>
    <div class="resumes-list" id="resumes-list">${resumesHtml}</div>
    <button class="btn-add-resume" onclick="openResumeModal('${book.id}')">
      + ajouter un résumé (p. ${cur})
    </button>`;

  // animate progress bar
  setTimeout(() => {
    const bar = document.getElementById('detail-bar');
    if (bar) bar.style.width = pct.toFixed(1) + '%';
  }, 100);
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function toggleResume(rid) {
  const card = document.getElementById('resume-card-' + rid);
  if (card) card.classList.toggle('open');
}

/* ═══════════════════════════════════════════
   ADD BOOK MODAL
═══════════════════════════════════════════ */
let selectedType  = 'roman';
let selectedColor = '#e2ff7c';

function openAddModal() {
  document.getElementById('modal-add').style.display = 'flex';
  document.getElementById('add-title').value      = '';
  document.getElementById('add-author').value     = '';
  document.getElementById('add-pages').value      = '';
  document.getElementById('add-start-page').value = '1';
  document.getElementById('add-deadline').value   = '';
  selectedType  = 'roman';
  selectedColor = '#e2ff7c';
  document.querySelectorAll('.type-pill').forEach(p => p.classList.toggle('active', p.dataset.type === 'roman'));
  document.querySelectorAll('.color-swatch').forEach(s => s.classList.toggle('active', s.dataset.color === '#e2ff7c'));
  setTimeout(() => document.getElementById('add-title').focus(), 100);
}

document.getElementById('btn-open-add').addEventListener('click', openAddModal);
document.getElementById('modal-add-close').addEventListener('click', () => { document.getElementById('modal-add').style.display = 'none'; });
document.getElementById('modal-add').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.style.display = 'none'; });

// type pills
document.querySelectorAll('.type-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    selectedType = pill.dataset.type;
    document.querySelectorAll('.type-pill').forEach(p => p.classList.toggle('active', p === pill));
  });
});

// color swatches
document.querySelectorAll('.color-swatch').forEach(swatch => {
  swatch.addEventListener('click', () => {
    selectedColor = swatch.dataset.color;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.toggle('active', s === swatch));
  });
});

// submit
document.getElementById('btn-add-submit').addEventListener('click', () => {
  const title     = document.getElementById('add-title').value.trim();
  const author    = document.getElementById('add-author').value.trim();
  const pages     = parseInt(document.getElementById('add-pages').value);
  const startPage = parseInt(document.getElementById('add-start-page').value) || 1;
  const deadline  = document.getElementById('add-deadline').value;

  if (!title)          { showToast('Titre obligatoire'); return; }
  if (!pages || pages < 1) { showToast('Nombre de pages invalide'); return; }

  const book = {
    id: uid(), title, author, type: selectedType,
    color: selectedColor, totalPages: pages,
    startPage: startPage, deadline: deadline || null,
    status: 'reading', createdAt: new Date().toISOString(),
    sessions: [], resumes: [],
  };

  books.unshift(book);
  saveBooks(books);
  document.getElementById('modal-add').style.display = 'none';
  renderLibrary();
  showToast(`"${title}" ajouté ✓`);
});

/* ═══════════════════════════════════════════
   SESSION MODAL
═══════════════════════════════════════════ */
let sessionBookId = null;

function openSessionModal(bookId) {
  const book = books.find(b => b.id === bookId);
  if (!book) return;
  sessionBookId = bookId;
  document.getElementById('session-book-title').textContent = book.title;
  document.getElementById('session-page').value = getCurrentPage(book);
  document.getElementById('modal-session').style.display = 'flex';
  setTimeout(() => document.getElementById('session-page').focus(), 100);
}

document.getElementById('modal-session-close').addEventListener('click', () => { document.getElementById('modal-session').style.display = 'none'; });
document.getElementById('modal-session').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.style.display = 'none'; });

document.getElementById('btn-session-submit').addEventListener('click', () => {
  const book  = books.find(b => b.id === sessionBookId);
  if (!book) return;
  const page  = parseInt(document.getElementById('session-page').value);
  const cur   = getCurrentPage(book);

  if (!page || page < 1)             { showToast('Page invalide'); return; }
  if (page <= cur && cur !== book.startPage) { showToast(`Tu étais déjà à la page ${cur}`); return; }
  if (page > book.totalPages)        { showToast(`Le livre n'a que ${book.totalPages} pages`); return; }

  book.sessions.push({ date: new Date().toISOString(), page });
  if (page >= book.totalPages) book.status = 'done';

  saveBooks(books);
  document.getElementById('modal-session').style.display = 'none';

  const read = page - cur;
  showToast(`+${read} pages enregistrées ✓`);

  // refresh
  if (document.getElementById('view-detail').style.display !== 'none') {
    renderDetail(book);
  } else {
    renderLibrary();
  }
});

/* ═══════════════════════════════════════════
   RESUME MODAL
═══════════════════════════════════════════ */
let resumeBookId = null;

function openResumeModal(bookId) {
  const book = books.find(b => b.id === bookId);
  if (!book) return;
  resumeBookId = bookId;

  const lastResume = book.resumes.length ? book.resumes[book.resumes.length - 1] : null;
  const fromPage   = lastResume ? lastResume.toPage : book.startPage;
  const toPage     = getCurrentPage(book);

  document.getElementById('resume-modal-title').textContent = `résumé ${book.resumes.length + 1}`;
  document.getElementById('resume-pages-label').textContent = `pages ${fromPage} → ${toPage} · ${book.title}`;
  document.getElementById('resume-ideas').value     = '';
  document.getElementById('resume-insights').value  = '';
  document.getElementById('resume-questions').value = '';
  document.getElementById('modal-resume').style.display = 'flex';
  setTimeout(() => document.getElementById('resume-ideas').focus(), 100);
}

document.getElementById('modal-resume-close').addEventListener('click', () => { document.getElementById('modal-resume').style.display = 'none'; });
document.getElementById('modal-resume').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.style.display = 'none'; });

document.getElementById('btn-resume-submit').addEventListener('click', () => {
  const book = books.find(b => b.id === resumeBookId);
  if (!book) return;

  const ideas     = document.getElementById('resume-ideas').value.trim();
  const insights  = document.getElementById('resume-insights').value.trim();
  const questions = document.getElementById('resume-questions').value.trim();

  if (!ideas && !insights && !questions) { showToast('Remplis au moins un champ'); return; }

  const lastResume = book.resumes.length ? book.resumes[book.resumes.length - 1] : null;
  const fromPage   = lastResume ? lastResume.toPage : book.startPage;
  const toPage     = getCurrentPage(book);

  book.resumes.push({
    id: uid(), fromPage, toPage,
    ideas, insights, questions,
    createdAt: new Date().toISOString(),
  });

  saveBooks(books);
  document.getElementById('modal-resume').style.display = 'none';
  showToast('Résumé sauvegardé ✓');

  if (document.getElementById('view-detail').style.display !== 'none') {
    renderDetail(book);
  }
});

/* ═══════════════════════════════════════════
   ACTIONS
═══════════════════════════════════════════ */
function markDone(bookId) {
  const book = books.find(b => b.id === bookId);
  if (!book) return;
  book.status = 'done';
  // Ajouter une session "fin" si pas déjà à la dernière page
  const cur = getCurrentPage(book);
  if (cur < book.totalPages) {
    book.sessions.push({ date: new Date().toISOString(), page: book.totalPages });
  }
  saveBooks(books);
  showToast(`"${book.title}" terminé ! 🎉`);
  renderDetail(book);
}

function deleteBook(bookId) {
  if (!confirm('Supprimer ce livre et tous ses résumés ?')) return;
  books = books.filter(b => b.id !== bookId);
  saveBooks(books);
  closeDetail();
  showToast('Livre supprimé');
}

function deleteResume(bookId, resumeId) {
  if (!confirm('Supprimer ce résumé ?')) return;
  const book = books.find(b => b.id === bookId);
  if (!book) return;
  book.resumes = book.resumes.filter(r => r.id !== resumeId);
  saveBooks(books);
  renderDetail(book);
  showToast('Résumé supprimé');
}

/* expose to global (used in inline onclick) */
window.openAddModal    = openAddModal;
window.openDetail      = openDetail;
window.closeDetail     = closeDetail;
window.openSessionModal = openSessionModal;
window.openResumeModal = openResumeModal;
window.toggleResume    = toggleResume;
window.deleteResume    = deleteResume;
window.deleteBook      = deleteBook;
window.markDone        = markDone;

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
renderLibrary();
