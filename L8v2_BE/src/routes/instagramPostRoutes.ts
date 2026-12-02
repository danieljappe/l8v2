import { Router, RequestHandler } from 'express';
import { authenticateJWT } from '../middleware/authMiddleware';
import { InstagramPostService, InstagramPostError, isPlacement, SaveResult } from '../services/InstagramPostService';

const router = Router();
const service = new InstagramPostService();

/**
 * @swagger
 * tags:
 *   - name: Instagram
 *     description: Instagram posts curated for the public site
 * /api/instagram-posts:
 *   get:
 *     summary: Published posts for one placement, in display order
 *     tags: [Instagram]
 *     parameters:
 *       - in: query
 *         name: placement
 *         required: true
 *         schema: { type: string, enum: [events, about] }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50 }
 *     responses:
 *       200: { description: A list of posts }
 *       400: { description: Missing or unknown placement }
 *   post:
 *     summary: Add a post (admin)
 *     tags: [Instagram]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [url, placement]
 *             properties:
 *               url: { type: string, example: 'https://www.instagram.com/p/ABC123xyz/' }
 *               placement: { type: string, enum: [events, about] }
 *               sortOrder: { type: integer }
 *               isPublished: { type: boolean }
 *               eventId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       201: { description: Created }
 *       400: { description: Invalid input }
 *       409: { description: The post is already added }
 * /api/instagram-posts/all:
 *   get:
 *     summary: Every post, published or not (admin)
 *     tags: [Instagram]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: A list of posts }
 * /api/instagram-posts/{id}:
 *   put:
 *     summary: Update a post (admin)
 *     tags: [Instagram]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       400: { description: Invalid input }
 *       404: { description: Not found }
 *       409: { description: The post is already added }
 *   delete:
 *     summary: Remove a post (admin)
 *     tags: [Instagram]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Deleted }
 *       404: { description: Not found }
 */

const ERROR_MESSAGES: Record<InstagramPostError, string> = {
  invalid_url: 'url must be an Instagram post or reel link (https://www.instagram.com/p/…)',
  invalid_placement: 'placement must be "events" or "about"',
  invalid_event: 'Invalid eventId provided',
  duplicate_url: 'This Instagram post has already been added',
  invalid_field: 'sortOrder must be a non-negative integer and isPublished a boolean',
};

function sendSaveResult(res: Parameters<RequestHandler>[1], result: SaveResult, successStatus: number): void {
  if (result.status === 'not_found') {
    res.status(404).json({ message: 'Instagram post not found' });
    return;
  }
  if (result.status === 'error') {
    res.status(result.error === 'duplicate_url' ? 409 : 400).json({ message: ERROR_MESSAGES[result.error] });
    return;
  }
  res.status(successStatus).json(result.post);
}

const getPublished: RequestHandler = async (req, res) => {
  const { placement, limit } = req.query;
  if (!isPlacement(placement)) {
    res.status(400).json({ message: ERROR_MESSAGES.invalid_placement });
    return;
  }
  let take: number | undefined;
  if (limit !== undefined) {
    take = Number(limit);
    if (!Number.isInteger(take) || take < 1 || take > 50) {
      res.status(400).json({ message: 'limit must be an integer between 1 and 50' });
      return;
    }
  }
  try {
    res.json(await service.getPublished(placement, take));
  } catch {
    res.status(500).json({ message: 'Error fetching Instagram posts' });
  }
};

const getAll: RequestHandler = async (_req, res) => {
  try {
    res.json(await service.getAll());
  } catch {
    res.status(500).json({ message: 'Error fetching Instagram posts' });
  }
};

const create: RequestHandler = async (req, res) => {
  try {
    sendSaveResult(res, await service.create(req.body ?? {}), 201);
  } catch {
    res.status(500).json({ message: 'Error creating Instagram post' });
  }
};

const update: RequestHandler = async (req, res) => {
  try {
    sendSaveResult(res, await service.update(req.params.id, req.body ?? {}), 200);
  } catch {
    res.status(500).json({ message: 'Error updating Instagram post' });
  }
};

const remove: RequestHandler = async (req, res) => {
  try {
    const deleted = await service.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({ message: 'Instagram post not found' });
      return;
    }
    res.status(204).send();
  } catch {
    res.status(500).json({ message: 'Error deleting Instagram post' });
  }
};

router.get('/', getPublished);
router.get('/all', authenticateJWT, getAll);
router.post('/', authenticateJWT, create);
router.put('/:id', authenticateJWT, update);
router.delete('/:id', authenticateJWT, remove);

export default router;
