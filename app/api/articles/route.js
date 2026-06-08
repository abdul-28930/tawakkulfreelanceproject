import redis from '@/lib/redis';
import { NextResponse } from 'next/server';

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// GET /api/articles?all=1  (all=1 for admin, otherwise published only)
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const showAll = searchParams.get('all') === '1';
  try {
    const meta = await redis.get('tw_articles_meta') || [];
    const filtered = showAll ? meta : meta.filter(a => a.published);
    const sorted = filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return NextResponse.json({ articles: sorted });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
  }
}

// POST /api/articles  (create new)
export async function POST(request) {
  try {
    const body = await request.json();
    const { password, title, excerpt, content, category, tags, published } = body;

    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }
    if (!title?.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const slug = slugify(title);
    const now = new Date().toISOString();

    const article = {
      slug, title: title.trim(), excerpt: excerpt?.trim() || '',
      content: content?.trim() || '', category: category?.trim() || 'General',
      tags: tags?.trim() || '', published: !!published,
      createdAt: now, updatedAt: now,
    };

    // Save full article
    await redis.set(`tw_article:${slug}`, article);

    // Update meta index
    const meta = await redis.get('tw_articles_meta') || [];
    const existing = meta.findIndex(a => a.slug === slug);
    const metaItem = { slug, title: article.title, excerpt: article.excerpt, category: article.category, published: article.published, createdAt: now };
    if (existing >= 0) meta[existing] = metaItem;
    else meta.unshift(metaItem);
    await redis.set('tw_articles_meta', meta);

    return NextResponse.json({ success: true, slug });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to save.' }, { status: 500 });
  }
}
