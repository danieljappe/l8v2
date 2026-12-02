import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { createTestApp, createTestUser, getAuthToken, cleanupDatabase } from '../helpers';

const app = createTestApp();
const UPLOAD_DIR = path.join(__dirname, '../../../uploads/gallery');

// Smallest valid JPEG header is enough: the route checks the mimetype multer
// derives from the filename/Content-Type, not the pixels.
const JPEG = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');

let token: string;
const written: string[] = [];

beforeAll(async () => {
  const { user, plainPassword } = await createTestUser();
  token = await getAuthToken(app, user.email, plainPassword);
});

afterEach(async () => {
  for (const f of written.splice(0)) fs.rmSync(path.join(UPLOAD_DIR, f), { force: true });
});

function upload(fields: Record<string, string> = {}, filename = 'IMG_1234.jpg') {
  const req = request(app)
    .post('/api/gallery/upload')
    .set('Authorization', `Bearer ${token}`)
    .attach('image', JPEG, { filename, contentType: 'image/jpeg' });
  for (const [k, v] of Object.entries(fields)) req.field(k, v);
  return req;
}

describe('POST /api/gallery/upload', () => {
  afterAll(async () => {
    await cleanupDatabase();
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/gallery/upload').attach('image', JPEG, 'a.jpg');
    expect(res.status).toBe(401);
  });

  it('publishes by default and does not use the camera filename as caption', async () => {
    const res = await upload();
    expect(res.status).toBe(201);
    written.push(res.body.galleryImage.filename);
    expect(res.body.galleryImage).toMatchObject({ isPublished: true, caption: null, photographer: null });
    expect(res.body.galleryImage.url).toMatch(/^\/uploads\/gallery\//);
  });

  it('stores a trimmed caption when one is given', async () => {
    const res = await upload({ description: '  Distortion 2026  ' });
    written.push(res.body.galleryImage.filename);
    expect(res.body.galleryImage.caption).toBe('Distortion 2026');
  });

  it('uploads as a draft when isPublished=false, and the draft is not public', async () => {
    const res = await upload({ isPublished: 'false' });
    written.push(res.body.galleryImage.filename);
    expect(res.body.galleryImage.isPublished).toBe(false);
    const list = await request(app).get('/api/gallery');
    expect(list.body.map((i: { id: string }) => i.id)).not.toContain(res.body.galleryImage.id);
  });

  it('rejects a non-image file', async () => {
    const res = await request(app)
      .post('/api/gallery/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });
});
