import redis from '@/lib/redis';
import { NextResponse } from 'next/server';

// GET /api/articles/[slug]
export async function GET(_, { params }) {
  try {
    const article = await redis.get(`tw_article:${params.slug}`);
    if (!article) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    return NextResponse.json({ article });
  } catch {
    return NextResponse.json({ error: 'Failed.' }, { status: 500 });
  }
}

// PUT /api/articles/[slug]
export async function PUT(request, { params }) {
  try {
    const body = await request.json();
    const { password, ...updates } = body;

    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const existing = await redis.get(`tw_article:${params.slug}`);
    if (!existing) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await redis.set(`tw_article:${params.slug}`, updated);

    // Update meta index
    const meta = await redis.get('tw_articles_meta') || [];
    const idx = meta.findIndex(a => a.slug === params.slug);
    if (idx >= 0) {
      meta[idx] = {
        ...meta[idx],
        title: updated.title,
        excerpt: updated.excerpt,
        category: updated.category,
        published: updated.published,
      };
      await redis.set('tw_articles_meta', meta);
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed.' }, { status: 500 });
  }
}

// DELETE /api/articles/[slug]
export async function DELETE(request, { params }) {
  try {
    const body = await request.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    await redis.del(`tw_article:${params.slug}`);

    const meta = await redis.get('tw_articles_meta') || [];
    const updated = meta.filter(a => a.slug !== params.slug);
    await redis.set('tw_articles_meta', updated);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed.' }, { status: 500 });
  }
}
