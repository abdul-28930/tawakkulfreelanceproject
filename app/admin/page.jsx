'use client';
import { useState, useEffect, useRef, useMemo } from 'react';

const CATEGORIES = ['Iman', 'Tawakkul', 'Dhikr', 'Quran', 'Sunnah', 'Dua', 'Reflection', 'Life', 'Ramadan', 'Other'];

const EMPTY_FORM = { title: '', excerpt: '', content: '', category: 'Iman', tags: '', published: false };

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AdminPage() {
  const [view, setView]           = useState('login'); // login | dashboard | editor
  const [sessionPw, setSessionPw] = useState('');
  const [articles, setArticles]   = useState([]);
  const [editingSlug, setEditingSlug] = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [editorTab, setEditorTab] = useState('write');
  const [preview, setPreview]     = useState('');
  const [pwInput, setPwInput]     = useState('');
  const [pwError, setPwError]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [toast, setToast]         = useState({ msg: '', type: '', show: false });
  const toastTimer = useRef(null);

  // Parse markdown preview client-side
  useEffect(() => {
    if (editorTab !== 'preview') return;
    import('marked').then(({ marked }) => setPreview(marked(form.content || '')));
  }, [editorTab, form.content]);

  function showToast(msg, type = '') {
    setToast({ msg, type, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), 3000);
  }

  function setField(key, val) {
    setForm(f => ({ ...f, [key]: val }));
  }

  /* ── Login ── */
  async function doLogin() {
    const pw = pwInput.trim();
    if (!pw) return;
    setLoading(true); setPwError('');
    try {
      const r = await fetch('/api/articles?all=1', {
        headers: { 'x-admin-pw': pw },
      });
      // Validate password by POSTing a dummy check
      const check = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw, title: '__auth_check__', published: false }),
      });
      if (check.status === 401) throw new Error('Incorrect password.');
      // Clean up auth check article if created
      if (check.ok) {
        const cd = await check.json();
        if (cd.slug) await fetch(`/api/articles/${cd.slug}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pw }),
        });
      }
      setSessionPw(pw);
      await loadArticles(pw);
      setView('dashboard');
      setPwInput('');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setLoading(false);
    }
  }

  /* ── Load articles ── */
  async function loadArticles(pw = sessionPw) {
    try {
      const r = await fetch('/api/articles?all=1');
      const d = await r.json();
      setArticles(d.articles || []);
    } catch {}
  }

  /* ── New article ── */
  function openNew() {
    setEditingSlug(null);
    setForm(EMPTY_FORM);
    setEditorTab('write');
    setView('editor');
  }

  /* ── Edit article ── */
  async function openEdit(slug) {
    setLoading(true);
    try {
      const r = await fetch(`/api/articles/${slug}`);
      const d = await r.json();
      if (d.article) {
        setEditingSlug(slug);
        setForm({
          title: d.article.title || '',
          excerpt: d.article.excerpt || '',
          content: d.article.content || '',
          category: d.article.category || 'Iman',
          tags: d.article.tags || '',
          published: !!d.article.published,
        });
        setEditorTab('write');
        setView('editor');
      }
    } catch { showToast('Failed to load article.', 'error'); }
    finally { setLoading(false); }
  }

  /* ── Save article ── */
  async function saveArticle() {
    if (!form.title.trim()) { showToast('Title is required.', 'error'); return; }
    setLoading(true);
    try {
      let r;
      if (editingSlug) {
        r = await fetch(`/api/articles/${editingSlug}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: sessionPw, ...form }),
        });
      } else {
        r = await fetch('/api/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: sessionPw, ...form }),
        });
      }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed.');
      showToast(form.published ? '✓ Article published!' : '✓ Saved as draft.', 'success');
      await loadArticles();
      setView('dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  /* ── Toggle publish ── */
  async function togglePublish(article) {
    try {
      await fetch(`/api/articles/${article.slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: sessionPw, published: !article.published }),
      });
      showToast(!article.published ? '✓ Published!' : 'Moved to draft.', 'success');
      await loadArticles();
    } catch { showToast('Failed.', 'error'); }
  }

  /* ── Delete ── */
  async function deleteArticle(slug) {
    if (!confirm('Delete this article? This cannot be undone.')) return;
    try {
      await fetch(`/api/articles/${slug}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: sessionPw }),
      });
      showToast('Article deleted.', '');
      await loadArticles();
    } catch { showToast('Failed to delete.', 'error'); }
  }

  const stats = useMemo(() => ({
    total: articles.length,
    published: articles.filter(a => a.published).length,
    drafts: articles.filter(a => !a.published).length,
  }), [articles]);

  /* ─────────────── RENDER ─────────────── */

  if (view === 'login') return (
    <div className="admin-page">
      <div className="admin-login-wrap">
        <div className="admin-login-box">
          <div className="admin-login-icon">✦</div>
          <h1 className="admin-login-title">Admin</h1>
          <p className="admin-login-sub">Sign in to write and manage your articles.</p>
          <input
            className="admin-input"
            type="password"
            placeholder="Password"
            value={pwInput}
            onChange={e => setPwInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && doLogin()}
            autoFocus
          />
          <div className="admin-error">{pwError}</div>
          <button className="admin-btn" onClick={doLogin} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </div>
      </div>
      <Toast toast={toast} />
    </div>
  );

  if (view === 'editor') return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-header-brand">
          {editingSlug ? 'Edit Article' : 'New Article'}
        </div>
        <div className="admin-header-right">
          <button className="admin-small-btn" onClick={() => setView('dashboard')}>← Dashboard</button>
          <button className="admin-small-btn primary" onClick={saveArticle} disabled={loading}>
            {loading ? 'Saving…' : form.published ? 'Publish' : 'Save Draft'}
          </button>
        </div>
      </header>

      <div className="editor-wrap">
        {/* Title */}
        <input
          className="editor-title-input"
          style={{ marginBottom: 14 }}
          type="text"
          placeholder="Article title…"
          value={form.title}
          onChange={e => setField('title', e.target.value)}
        />

        {/* Meta fields */}
        <div className="editor-fields">
          <select className="admin-select" value={form.category} onChange={e => setField('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            className="admin-select"
            type="text"
            placeholder="Tags (comma-separated)"
            value={form.tags}
            onChange={e => setField('tags', e.target.value)}
          />
          <div style={{ display: 'flex', alignItems: 'center' }} />
        </div>

        {/* Excerpt */}
        <textarea
          className="editor-excerpt"
          rows={2}
          placeholder="Short excerpt shown on the blog listing…"
          value={form.excerpt}
          onChange={e => setField('excerpt', e.target.value)}
        />

        {/* Content tabs */}
        <div className="editor-tabs">
          <button className={`editor-tab${editorTab === 'write' ? ' active' : ''}`} onClick={() => setEditorTab('write')}>Write</button>
          <button className={`editor-tab${editorTab === 'preview' ? ' active' : ''}`} onClick={() => setEditorTab('preview')}>Preview</button>
        </div>

        {editorTab === 'write' ? (
          <textarea
            className="editor-textarea"
            placeholder={`Write your article in Markdown…\n\n# Heading\n\nYour content here…\n\n> A blockquote`}
            value={form.content}
            onChange={e => setField('content', e.target.value)}
          />
        ) : (
          <div
            className="editor-preview article-content"
            dangerouslySetInnerHTML={{ __html: preview || '<p style="color:var(--text-xs)">Nothing to preview yet.</p>' }}
          />
        )}

        {/* Publish row */}
        <div className="editor-publish-row">
          <label className="publish-toggle" onClick={() => setField('published', !form.published)}>
            <div className={`toggle-switch${form.published ? ' on' : ''}`}>
              <div className="toggle-knob" />
            </div>
            {form.published ? 'Published' : 'Draft'}
          </label>
          <div className="editor-actions">
            <button className="admin-small-btn" onClick={() => setView('dashboard')}>Cancel</button>
            <button className="admin-small-btn primary" onClick={saveArticle} disabled={loading}>
              {loading ? 'Saving…' : form.published ? '✓ Publish' : 'Save Draft'}
            </button>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  );

  // Dashboard
  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-header-brand">Tawakkulways</div>
        <div className="admin-header-right">
          <span className="admin-tag">Admin</span>
          <button className="admin-small-btn primary" onClick={openNew}>+ New Article</button>
          <button className="admin-small-btn" onClick={() => { setSessionPw(''); setView('login'); }}>Log out</button>
        </div>
      </header>

      <div className="admin-body">
        {/* Stats */}
        <div className="admin-stats">
          <div className="stat-card"><div className="stat-num">{stats.total}</div><div className="stat-label">Total</div></div>
          <div className="stat-card"><div className="stat-num">{stats.published}</div><div className="stat-label">Published</div></div>
          <div className="stat-card"><div className="stat-num">{stats.drafts}</div><div className="stat-label">Drafts</div></div>
        </div>

        {/* Article list */}
        <div className="admin-section-title">Articles</div>
        {articles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-xs)', fontSize: 14 }}>
            No articles yet.{' '}
            <button onClick={openNew} style={{ color: 'var(--gold)', background: 'none', border: 'none', fontSize: 14, cursor: 'pointer' }}>
              Write your first one →
            </button>
          </div>
        ) : (
          <div className="admin-article-list">
            {articles.map(a => (
              <div key={a.slug} className="admin-article-row">
                <div className="admin-article-info">
                  <div className="admin-article-title">{a.title}</div>
                  <div className="admin-article-meta">
                    <span className="admin-article-cat">{a.category}</span>
                    <span className="admin-article-date">{formatDate(a.createdAt)}</span>
                  </div>
                </div>
                <span className={`status-badge ${a.published ? 'published' : 'draft'}`}>
                  {a.published ? 'Published' : 'Draft'}
                </span>
                <div className="admin-row-actions">
                  {/* Toggle publish */}
                  <button className="icon-btn" onClick={() => togglePublish(a)} title={a.published ? 'Unpublish' : 'Publish'}>
                    {a.published ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/>
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      </svg>
                    )}
                  </button>
                  {/* Edit */}
                  <button className="icon-btn" onClick={() => openEdit(a.slug)} title="Edit">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125"/>
                    </svg>
                  </button>
                  {/* Delete */}
                  <button className="icon-btn delete" onClick={() => deleteArticle(a.slug)} title="Delete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Toast toast={toast} />
    </div>
  );
}

function Toast({ toast }) {
  return (
    <div className={`toast${toast.show ? ' show' : ''}${toast.type ? ` ${toast.type}` : ''}`}>
      {toast.msg}
    </div>
  );
}
