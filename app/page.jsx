import redis from '@/lib/redis';
import Navbar from '@/components/Navbar';
import BlogList from '@/components/BlogList';

export const revalidate = 0;

export default async function HomePage() {
  let articles = [];
  try {
    const meta = await redis.get('tw_articles_meta');
    articles = (meta || [])
      .filter(a => a.published)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch {}

  return (
    <>
      <Navbar />
      <div className="page-wrap">
        <div className="blog-hero">
          <p className="hero-bismillah">بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ</p>
          <h1 className="hero-title">Tawakkulways</h1>
          <div className="hero-divider">
            <span className="hero-divider-line" />
            <span className="hero-divider-dot">✦</span>
            <span className="hero-divider-line" />
          </div>
          <p className="hero-tagline">Directed by Allah.</p>
        </div>
        <BlogList initialArticles={articles} />
      </div>
    </>
  );
}
