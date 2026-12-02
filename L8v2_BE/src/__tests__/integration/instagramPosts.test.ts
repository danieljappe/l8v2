import request from 'supertest';
import { createTestApp, createTestUser, getAuthToken, cleanupDatabase } from '../helpers';

const app = createTestApp();

const POST_URL = 'https://www.instagram.com/p/C9xYz12AbCd/';
const REEL_URL = 'https://www.instagram.com/reel/DAbc_-12345/';

async function authToken(): Promise<string> {
  const { user, plainPassword } = await createTestUser();
  return getAuthToken(app, user.email, plainPassword);
}

async function createPost(token: string, body: Record<string, unknown>) {
  return request(app).post('/api/instagram-posts').set('Authorization', `Bearer ${token}`).send(body);
}

async function createEvent(token: string): Promise<string> {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Announced Event', description: 'x', date: '2027-07-30', startTime: '22:00' });
  return res.body.id as string;
}

afterEach(async () => {
  await cleanupDatabase();
});

// ─── GET /api/instagram-posts ─────────────────────────────────────────────────

describe('GET /api/instagram-posts', () => {
  it('returns 400 without a placement', async () => {
    const res = await request(app).get('/api/instagram-posts');
    expect(res.status).toBe(400);
  });

  it('returns 400 for an unknown placement', async () => {
    const res = await request(app).get('/api/instagram-posts?placement=home');
    expect(res.status).toBe(400);
  });

  it('returns an empty array for a placement with no posts, without auth', async () => {
    const res = await request(app).get('/api/instagram-posts?placement=events');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns only published posts for the requested placement, in sortOrder', async () => {
    const token = await authToken();
    await createPost(token, { url: POST_URL, placement: 'events', sortOrder: 2 });
    await createPost(token, { url: REEL_URL, placement: 'events', sortOrder: 1 });
    await createPost(token, { url: 'https://www.instagram.com/p/Hidden12345/', placement: 'events', isPublished: false });
    await createPost(token, { url: 'https://www.instagram.com/p/AboutPost123/', placement: 'about' });

    const res = await request(app).get('/api/instagram-posts?placement=events');
    expect(res.status).toBe(200);
    expect(res.body.map((p: { shortcode: string }) => p.shortcode)).toEqual(['DAbc_-12345', 'C9xYz12AbCd']);
  });

  // BVA on limit: 1..50
  it.each([['0', 400], ['1', 200], ['50', 200], ['51', 400], ['abc', 400]])(
    'limit=%s returns %i',
    async (limit, status) => {
      const res = await request(app).get(`/api/instagram-posts?placement=about&limit=${limit}`);
      expect(res.status).toBe(status);
    },
  );

  it('applies the limit', async () => {
    const token = await authToken();
    await createPost(token, { url: POST_URL, placement: 'about', sortOrder: 0 });
    await createPost(token, { url: REEL_URL, placement: 'about', sortOrder: 1 });
    const res = await request(app).get('/api/instagram-posts?placement=about&limit=1');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].shortcode).toBe('C9xYz12AbCd');
  });
});

// ─── GET /api/instagram-posts/all ────────────────────────────────────────────

describe('GET /api/instagram-posts/all', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/instagram-posts/all');
    expect(res.status).toBe(401);
  });

  it('includes unpublished posts for admins', async () => {
    const token = await authToken();
    await createPost(token, { url: POST_URL, placement: 'events', isPublished: false });
    const res = await request(app).get('/api/instagram-posts/all').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].isPublished).toBe(false);
  });
});

// ─── POST /api/instagram-posts ───────────────────────────────────────────────

describe('POST /api/instagram-posts', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/instagram-posts').send({ url: POST_URL, placement: 'events' });
    expect(res.status).toBe(401);
  });

  it('creates a post, storing the canonical URL, shortcode and kind', async () => {
    const token = await authToken();
    const res = await createPost(token, {
      url: 'https://instagram.com/reels/DAbc_-12345?igsh=share',
      placement: 'events',
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      url: REEL_URL,
      shortcode: 'DAbc_-12345',
      kind: 'reel',
      placement: 'events',
      sortOrder: 0,
      isPublished: true,
      eventId: null,
    });
  });

  it('returns 400 for a non-Instagram URL', async () => {
    const token = await authToken();
    const res = await createPost(token, { url: 'https://example.com/p/C9xYz12AbCd/', placement: 'events' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when url is missing', async () => {
    const token = await authToken();
    const res = await createPost(token, { placement: 'events' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid placement', async () => {
    const token = await authToken();
    const res = await createPost(token, { url: POST_URL, placement: 'home' });
    expect(res.status).toBe(400);
  });

  it.each([[-1], [1.5], ['abc']])('returns 400 for sortOrder=%p', async sortOrder => {
    const token = await authToken();
    const res = await createPost(token, { url: POST_URL, placement: 'events', sortOrder });
    expect(res.status).toBe(400);
  });

  it('returns 400 for a non-boolean isPublished', async () => {
    const token = await authToken();
    const res = await createPost(token, { url: POST_URL, placement: 'events', isPublished: 'yes' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an eventId that does not exist', async () => {
    const token = await authToken();
    const res = await createPost(token, {
      url: POST_URL,
      placement: 'events',
      eventId: '00000000-0000-4000-8000-000000000000',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an eventId that is not a UUID', async () => {
    const token = await authToken();
    const res = await createPost(token, { url: POST_URL, placement: 'events', eventId: 'not-a-uuid' });
    expect(res.status).toBe(400);
  });

  it('returns 409 when the same post is added twice, even written differently', async () => {
    const token = await authToken();
    await createPost(token, { url: POST_URL, placement: 'events' });
    const res = await createPost(token, { url: 'https://instagram.com/p/C9xYz12AbCd?igsh=x', placement: 'about' });
    expect(res.status).toBe(409);
  });

  it('links the post to an existing event', async () => {
    const token = await authToken();
    const eventId = await createEvent(token);
    const res = await createPost(token, { url: POST_URL, placement: 'events', eventId });
    expect(res.status).toBe(201);
    expect(res.body.eventId).toBe(eventId);
  });
});

// ─── PUT /api/instagram-posts/:id ────────────────────────────────────────────

describe('PUT /api/instagram-posts/:id', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).put('/api/instagram-posts/00000000-0000-4000-8000-000000000000').send({});
    expect(res.status).toBe(401);
  });

  it('returns 404 for an unknown id', async () => {
    const token = await authToken();
    const res = await request(app)
      .put('/api/instagram-posts/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${token}`)
      .send({ sortOrder: 3 });
    expect(res.status).toBe(404);
  });

  it('returns 404 for a malformed id', async () => {
    const token = await authToken();
    const res = await request(app)
      .put('/api/instagram-posts/not-a-uuid')
      .set('Authorization', `Bearer ${token}`)
      .send({ sortOrder: 3 });
    expect(res.status).toBe(404);
  });

  it('updates only the fields sent', async () => {
    const token = await authToken();
    const created = await createPost(token, { url: POST_URL, placement: 'events' });
    const res = await request(app)
      .put(`/api/instagram-posts/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isPublished: false, sortOrder: 4 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ url: POST_URL, placement: 'events', isPublished: false, sortOrder: 4 });
  });

  it('clears the event link with eventId: null', async () => {
    const token = await authToken();
    const eventId = await createEvent(token);
    const created = await createPost(token, { url: POST_URL, placement: 'events', eventId });
    const res = await request(app)
      .put(`/api/instagram-posts/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ eventId: null });
    expect(res.status).toBe(200);
    expect(res.body.eventId).toBeNull();
  });

  it('returns 409 when changing the URL to one another post already uses', async () => {
    const token = await authToken();
    await createPost(token, { url: POST_URL, placement: 'events' });
    const second = await createPost(token, { url: REEL_URL, placement: 'events' });
    const res = await request(app)
      .put(`/api/instagram-posts/${second.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ url: POST_URL });
    expect(res.status).toBe(409);
  });

  it('returns 400 for an invalid URL', async () => {
    const token = await authToken();
    const created = await createPost(token, { url: POST_URL, placement: 'events' });
    const res = await request(app)
      .put(`/api/instagram-posts/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com' });
    expect(res.status).toBe(400);
  });
});

// ─── DELETE /api/instagram-posts/:id ─────────────────────────────────────────

describe('DELETE /api/instagram-posts/:id', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).delete('/api/instagram-posts/00000000-0000-4000-8000-000000000000');
    expect(res.status).toBe(401);
  });

  it('returns 404 for an unknown id', async () => {
    const token = await authToken();
    const res = await request(app)
      .delete('/api/instagram-posts/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('deletes the post', async () => {
    const token = await authToken();
    const created = await createPost(token, { url: POST_URL, placement: 'about' });
    const res = await request(app)
      .delete(`/api/instagram-posts/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(204);
    const list = await request(app).get('/api/instagram-posts?placement=about');
    expect(list.body).toEqual([]);
  });
});

// ─── FK behaviour: ON DELETE SET NULL ────────────────────────────────────────

describe('deleting the linked event', () => {
  it('keeps the post and clears its eventId', async () => {
    const token = await authToken();
    const eventId = await createEvent(token);
    const created = await createPost(token, { url: POST_URL, placement: 'events', eventId });

    const del = await request(app).delete(`/api/events/${eventId}`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const list = await request(app).get('/api/instagram-posts?placement=events');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].id).toBe(created.body.id);
    expect(list.body[0].eventId).toBeNull();
  });
});
