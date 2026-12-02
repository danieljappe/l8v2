import { DeepPartial } from 'typeorm';
import { InstagramPost, InstagramPlacement, InstagramPostKind } from '../models/InstagramPost';
import { InstagramPostRepository } from '../repositories/InstagramPostRepository';
import { EventRepository } from '../repositories/EventRepository';
import { parseInstagramUrl } from '../utils/instagramUtils';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

export const PLACEMENTS = Object.values(InstagramPlacement) as string[];

export function isPlacement(value: unknown): value is InstagramPlacement {
  return typeof value === 'string' && PLACEMENTS.includes(value);
}

export type InstagramPostInput = {
  url?: unknown;
  placement?: unknown;
  sortOrder?: unknown;
  isPublished?: unknown;
  eventId?: unknown;
};

export type InstagramPostError = 'invalid_url' | 'invalid_placement' | 'invalid_event' | 'duplicate_url' | 'invalid_field';

export type SaveResult =
  | { status: 'error'; error: InstagramPostError }
  | { status: 'not_found' }
  | { status: 'ok'; post: InstagramPost };

export class InstagramPostService {
  private repository: InstagramPostRepository;
  private eventRepository: EventRepository;

  constructor() {
    this.repository = new InstagramPostRepository();
    this.eventRepository = new EventRepository();
  }

  async getPublished(placement: InstagramPlacement, take?: number): Promise<InstagramPost[]> {
    return this.repository.findPublishedByPlacement(placement, take);
  }

  async getAll(): Promise<InstagramPost[]> {
    return this.repository.findAllOrdered();
  }

  /**
   * Validate and normalise the writable fields. `partial` allows fields to be
   * left out (PUT); on create, url and placement are required.
   */
  private async toEntityData(
    input: InstagramPostInput,
    partial: boolean,
  ): Promise<{ error: InstagramPostError } | { data: DeepPartial<InstagramPost> }> {
    const data: DeepPartial<InstagramPost> = {};

    if (input.url !== undefined || !partial) {
      const parsed = parseInstagramUrl(input.url);
      if (!parsed) return { error: 'invalid_url' };
      data.url = parsed.canonicalUrl;
      data.shortcode = parsed.shortcode;
      data.kind = parsed.kind === 'p' ? InstagramPostKind.POST : InstagramPostKind.REEL;
    }

    if (input.placement !== undefined || !partial) {
      if (!isPlacement(input.placement)) return { error: 'invalid_placement' };
      data.placement = input.placement;
    }

    if (input.sortOrder !== undefined) {
      const n = Number(input.sortOrder);
      if (!Number.isInteger(n) || n < 0 || n > 10000) return { error: 'invalid_field' };
      data.sortOrder = n;
    }

    if (input.isPublished !== undefined) {
      if (typeof input.isPublished !== 'boolean') return { error: 'invalid_field' };
      data.isPublished = input.isPublished;
    }

    if (input.eventId !== undefined) {
      if (input.eventId === null || input.eventId === '') {
        data.eventId = null;
      } else {
        if (!isUuid(input.eventId)) return { error: 'invalid_event' };
        const event = await this.eventRepository.findById(input.eventId);
        if (!event) return { error: 'invalid_event' };
        data.eventId = input.eventId;
      }
    }

    return { data };
  }

  async create(input: InstagramPostInput): Promise<SaveResult> {
    const result = await this.toEntityData(input, false);
    if ('error' in result) return { status: 'error', error: result.error };

    if (await this.repository.findByUrl(result.data.url as string)) {
      return { status: 'error', error: 'duplicate_url' };
    }
    const post = await this.repository.create(result.data);
    return { status: 'ok', post };
  }

  async update(id: string, input: InstagramPostInput): Promise<SaveResult> {
    if (!isUuid(id)) return { status: 'not_found' };
    const existing = await this.repository.findById(id);
    if (!existing) return { status: 'not_found' };

    const result = await this.toEntityData(input, true);
    if ('error' in result) return { status: 'error', error: result.error };

    if (result.data.url && result.data.url !== existing.url) {
      if (await this.repository.findByUrl(result.data.url as string)) {
        return { status: 'error', error: 'duplicate_url' };
      }
    }
    const post = await this.repository.mergeAndSave(id, result.data);
    return post ? { status: 'ok', post } : { status: 'not_found' };
  }

  async delete(id: string): Promise<boolean> {
    if (!isUuid(id)) return false;
    const existing = await this.repository.findById(id);
    if (!existing) return false;
    await this.repository.delete(id);
    return true;
  }
}
