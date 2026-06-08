import { notFound } from 'next/navigation';
import { marked } from 'marked';
import Link from 'next/link';
import redis from '@/lib/redis';
import Navbar from '@/components/Navbar';

export const revalidate = 0;

function readTime(content = '') {
  return Math.max(1, Math.ceil(content.split(/\s+/).length / 200));
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export async function generateMetadata({ params }) {
  try {
    const article = await redis.get(`tw_article:${params.slug}`);
    if (!article) return { title: 'Tawakkulways' };
    return { title: `${article.title} | Tawakkulways`, description: article.excerpt };
  } catch {
    return { title: 'Tawakkulways' };
  }
}

export default async function ArticlePage({ params }) {
  let article;
  try {
    article = await redis.get(`tw_article:${params.slug}`);
  } catch {
    notFound();
  }

  if (!article || !article.published) notFound();

  const html = marked(article.content || '');

  return (
    <>
      <Navbar />
      <div className="page-wrap article-page">
        <Link href="/" className="article-back">
          ← Back to articles
        </Link>

        <header className="article-header">
          <div className="article-meta-top">
            <span className="article-category">{article.category}</span>
            <span className="article-dot">·</span>
            <span className="article-date">{formatDate(article.createdAt)}</span>
            <span className="article-dot">·</span>
            <span className="article-read-time">{readTime(article.content)} min read</span>
          </div>
          <h1 className="article-title">{article.title}</h1>
          {article.excerpt && (
            <p className="article-excerpt">{article.excerpt}</p>
          )}
        </header>

        <div className="article-divider" />

        <div
          className="article-content"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </>
  );
}
