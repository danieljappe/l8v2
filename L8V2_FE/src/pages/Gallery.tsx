import React, { useMemo, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { Camera } from 'lucide-react';
import { useGalleryImages } from '../hooks/useApi';
import { useSEO } from '../hooks/useSEO';
import type { GalleryImage } from '../services/api';
import { constructFullUrl } from '../utils/imageUtils';
import LoadingSpinner from '../components/LoadingSpinner';

/** Small fixed tilts, cycled per photo, like the collage on the front page. */
const TILTS = [-3, 2, -1.5, 3, -2, 1];

/** Columns drift at different speeds while scrolling (px over the whole page). */
const COLUMN_DRIFT = [0, -140, -60];

function imageSrc(image: GalleryImage): string {
  return constructFullUrl(image.mediumUrl || image.largeUrl || image.url);
}

/** Split into n columns round-robin, so the newest photos sit at the top of every column. */
function toColumns<T>(items: T[], n: number): T[][] {
  const cols: T[][] = Array.from({ length: n }, () => []);
  items.forEach((item, i) => cols[i % n].push(item));
  return cols;
}

const Photo: React.FC<{ image: GalleryImage; index: number }> = ({ image, index }) => (
  <motion.figure
    initial={{ opacity: 0, y: 40 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-40px' }}
    transition={{ duration: 0.6, ease: 'easeOut' }}
    whileHover={{ rotate: 0, scale: 1.03, zIndex: 10 }}
    style={{ rotate: TILTS[index % TILTS.length] }}
    className="relative overflow-hidden rounded-xl shadow-2xl shadow-black/40"
    data-testid="gallery-photo"
  >
    <img
      src={imageSrc(image)}
      alt={image.caption || 'Stemningsbillede fra et L8 event'}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full"
      draggable={false}
    />
  </motion.figure>
);

const Column: React.FC<{ images: GalleryImage[]; offset: number; drift: MotionValue<number> }> = ({
  images,
  offset,
  drift,
}) => (
  <motion.div style={{ y: drift }} className="flex flex-col gap-8 sm:gap-10">
    {images.map((image, i) => (
      <Photo key={image.id} image={image} index={i + offset} />
    ))}
  </motion.div>
);

/**
 * A single stream of photos to scroll through. Deliberately no categories, no
 * captions, no links to events: just the mood of the nights.
 */
const Gallery: React.FC = () => {
  useSEO({
    title: 'Galleri - L8 Events',
    description: 'Billeder fra L8 Events. Mærk stemningen fra vores aftener.',
    keywords: 'L8 Events galleri, event billeder, koncert billeder, København',
    url: '/gallery',
  });

  const { data: images, loading, error } = useGalleryImages();
  const reduceMotion = useReducedMotion();
  const streamRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: streamRef, offset: ['start end', 'end start'] });

  const drift0 = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : COLUMN_DRIFT[0]]);
  const drift1 = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : COLUMN_DRIFT[1]]);
  const drift2 = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : COLUMN_DRIFT[2]]);

  const photos = useMemo(() => images ?? [], [images]);
  // Three columns on desktop, two on tablets, one on phones. All three layouts
  // are rendered and switched with CSS so there is no resize listener.
  const layouts = useMemo(
    () => ({ one: toColumns(photos, 1), two: toColumns(photos, 2), three: toColumns(photos, 3) }),
    [photos],
  );

  return (
    <div className="min-h-screen overflow-x-hidden px-4 pb-32 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-16 text-center text-5xl font-bold uppercase leading-none tracking-tight text-white sm:text-7xl lg:text-8xl"
        >
          Galleri
        </motion.h1>

        {loading && (
          <div className="flex justify-center py-24">
            <LoadingSpinner />
          </div>
        )}

        {!loading && (error || photos.length === 0) && (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-white/5 p-10 text-center">
            <Camera className="mx-auto mb-4 h-12 w-12 text-white/40" />
            <p className="text-white/70">Der er ingen billeder endnu.</p>
          </div>
        )}

        {!loading && photos.length > 0 && (
          <div ref={streamRef} data-testid="gallery-stream">
            <div className="sm:hidden">
              <Column images={layouts.one[0]} offset={0} drift={drift0} />
            </div>
            <div className="hidden grid-cols-2 gap-8 sm:grid lg:hidden">
              {layouts.two.map((col, i) => (
                <Column key={i} images={col} offset={i} drift={i === 1 ? drift1 : drift0} />
              ))}
            </div>
            <div className="hidden grid-cols-3 gap-10 lg:grid">
              {layouts.three.map((col, i) => (
                <Column key={i} images={col} offset={i} drift={[drift0, drift1, drift2][i]} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Gallery;
