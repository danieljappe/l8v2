import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Check,
} from 'typeorm';
import { Event } from './Event';

export enum InstagramPlacement {
  EVENTS = 'events',
  ABOUT = 'about',
}

export enum InstagramPostKind {
  POST = 'p',
  REEL = 'reel',
}

/**
 * An Instagram post an admin has picked to show on the public site.
 *
 * Only the post's address is stored. The image and caption stay on Instagram
 * and are rendered by Instagram's own embed iframe after the visitor consents
 * to external media.
 */
@Entity('instagram_post')
// The public query: WHERE placement = $1 AND "isPublished" ORDER BY "sortOrder".
@Index('IDX_instagram_post_placement_published_order', ['placement', 'isPublished', 'sortOrder'])
@Check('CHK_instagram_post_url', `"url" LIKE 'https://www.instagram.com/%'`)
export class InstagramPost {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Canonical https://www.instagram.com/{kind}/{shortcode}/ */
  @Column({ unique: true })
  url!: string;

  @Column({ type: 'varchar', length: 64 })
  shortcode!: string;

  @Column({ type: 'enum', enum: InstagramPostKind, enumName: 'instagram_post_kind_enum', default: InstagramPostKind.POST })
  kind!: InstagramPostKind;

  @Column({ type: 'enum', enum: InstagramPlacement, enumName: 'instagram_post_placement_enum' })
  placement!: InstagramPlacement;

  @Column({ type: 'integer', default: 0 })
  sortOrder!: number;

  @Column({ default: true })
  isPublished!: boolean;

  /** The event the post announces, if any. Cleared when the event is deleted. */
  @Column({ type: 'uuid', nullable: true })
  eventId?: string | null;

  @ManyToOne(() => Event, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'eventId' })
  event?: Event | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
