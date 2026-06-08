'use client';
import { useState, useMemo } from 'react';
import ArticleCard from './ArticleCard';

const ALL = 'All';

export default function BlogList({ initialArticles }) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(ALL);

  const categories = useMemo(() => {
    const cats = [...new Set(initialArticles.map(a => a.category).filter(Boolean))];
    return [ALL, ...cats];
  }, [initialArticles]);

  const filtered = useMemo(() => {
    return initialArticles.filter(a => {
      const matchCat = activeCategory === ALL || a.category === activeCategory;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [initialArticles, search, activeCategory]);

  return (
    <div className="blog-list-wrap">

      {/* Search */}
      <div className="search-wrap">
        <div className="search-box">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            className="search-input"
            type="text"
            placeholder="Search articles…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="search-clear" onClick={() => setSearch('')}>✕</button>
          )}
        </div>
      </div>

      {/* Category pills */}
      <div className="category-pills">
        {categories.map(cat => (
          <button
            key={cat}
            className={`cat-pill${activeCategory === cat ? ' active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results count */}
      {(search || activeCategory !== ALL) && (
        <p className="results-count">
          {filtered.length} article{filtered.length !== 1 ? 's' : ''}
          {activeCategory !== ALL ? ` in ${activeCategory}` : ''}
          {search ? ` for "${search}"` : ''}
        </p>
      )}

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="articles-grid">
          {filtered.map(a => <ArticleCard key={a.slug} article={a} />)}
        </div>
      ) : (
        <div className="empty-state">
          <p>No articles found.</p>
          <button onClick={() => { setSearch(''); setActiveCategory(ALL); }}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
