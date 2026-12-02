import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Admin-curated Instagram posts shown on /events and /about.
 *
 * - Stores only the post address (url + shortcode). Images and captions stay
 *   on Instagram and are loaded by its embed iframe after consent.
 * - CHECK on the url keeps non-Instagram addresses out even if a caller skips
 *   the service-layer validation.
 * - Composite index matches the only public query:
 *   WHERE placement = $1 AND "isPublished" ORDER BY "sortOrder".
 * - eventId is ON DELETE SET NULL: deleting an event keeps the post.
 * - Covered by the log_change() audit trigger like the other content tables.
 */
export class AddInstagramPostTable1777100000000 implements MigrationInterface {
  name = 'AddInstagramPostTable1777100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "instagram_post_kind_enum" AS ENUM ('p', 'reel')`);
    await queryRunner.query(`CREATE TYPE "instagram_post_placement_enum" AS ENUM ('events', 'about')`);

    await queryRunner.query(`
      CREATE TABLE "instagram_post" (
        "id"          UUID          NOT NULL DEFAULT gen_random_uuid(),
        "url"         VARCHAR       NOT NULL,
        "shortcode"   VARCHAR(64)   NOT NULL,
        "kind"        "instagram_post_kind_enum"      NOT NULL DEFAULT 'p',
        "placement"   "instagram_post_placement_enum" NOT NULL,
        "sortOrder"   INTEGER       NOT NULL DEFAULT 0,
        "isPublished" BOOLEAN       NOT NULL DEFAULT true,
        "eventId"     UUID,
        "createdAt"   TIMESTAMP     NOT NULL DEFAULT now(),
        "updatedAt"   TIMESTAMP     NOT NULL DEFAULT now(),
        CONSTRAINT "PK_instagram_post_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_instagram_post_url" UNIQUE ("url"),
        CONSTRAINT "CHK_instagram_post_url" CHECK ("url" LIKE 'https://www.instagram.com/%'),
        CONSTRAINT "FK_instagram_post_eventId" FOREIGN KEY ("eventId")
          REFERENCES "event"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_instagram_post_placement_published_order"
        ON "instagram_post" ("placement", "isPublished", "sortOrder")
    `);

    await queryRunner.query(`
      CREATE TRIGGER "audit_instagram_post"
        AFTER INSERT OR UPDATE OR DELETE ON "instagram_post"
        FOR EACH ROW EXECUTE FUNCTION log_change()
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER IF EXISTS "audit_instagram_post" ON "instagram_post"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "instagram_post"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "instagram_post_placement_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "instagram_post_kind_enum"`);
  }
}
