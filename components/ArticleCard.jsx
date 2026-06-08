import Link from 'next/link';

function readTime(content = '') {
  return Math.max(1, Math.ceil(content.split(/\s+/).length / 200));
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function ArticleCard({ article }) {
  return (
    <Link href={`/article/${article.slug}`} className="article-card">
      <div className="card-top">
        <span className="card-category">{article.category}</span>
        <span className="card-read-time">{readTime(article.content || article.excerpt)} min read</span>
      </div>
      <h2 className="card-title">{article.title}</h2>
      <p className="card-excerpt">{article.excerpt}</p>
      <div className="card-footer">
        <span className="card-date">{formatDate(article.createdAt)}</span>
        <span className="card-arrow">→</span>
      </div>
    </Link>
  );
}
