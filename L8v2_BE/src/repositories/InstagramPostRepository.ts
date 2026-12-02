import { DeepPartial } from 'typeorm';
import { InstagramPost, InstagramPlacement } from '../models/InstagramPost';
import { BaseRepository } from './BaseRepository';

export class InstagramPostRepository extends BaseRepository<InstagramPost> {
  constructor() {
    super(InstagramPost);
  }

  /** Public listing; served by IDX_instagram_post_placement_published_order. */
  async findPublishedByPlacement(placement: InstagramPlacement, take?: number): Promise<InstagramPost[]> {
    return this.repository.find({
      where: { placement, isPublished: true },
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
      take,
    });
  }

  /** Admin listing: everything, grouped by placement. */
  async findAllOrdered(): Promise<InstagramPost[]> {
    return this.repository.find({
      relations: ['event'],
      order: { placement: 'ASC', sortOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  async findByUrl(url: string): Promise<InstagramPost | null> {
    return this.repository.findOneBy({ url });
  }

  async mergeAndSave(id: string, data: DeepPartial<InstagramPost>): Promise<InstagramPost | null> {
    const post = await this.repository.findOneBy({ id });
    if (!post) return null;
    this.repository.merge(post, data);
    return this.repository.save(post);
  }
}
