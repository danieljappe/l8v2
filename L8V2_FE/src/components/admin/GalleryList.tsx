import { useState, useEffect, useMemo, useRef } from 'react';
import type { GalleryItem } from '../../types/admin';

interface GalleryListProps {
  gallery: GalleryItem[];
  /** Uploads the files one by one; resolves with how many succeeded. */
  onUploadGallery: (
    files: File[],
    options: { caption?: string; isPublished: boolean },
    onProgress?: (done: number) => void,
  ) => Promise<number>;
  onUpdateGallery: (item: GalleryItem) => void;
  onDeleteGallery: (id: string) => void;
}

type PubFilter = 'all' | 'published' | 'draft';

const ACCEPT = 'image/jpeg,image/png,image/webp';
const MAX_BYTES = 15 * 1024 * 1024;

const IcEdit = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4v16h16v-7"/><path d="M18.5 2.5a2.12 2.12 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>;
const IcTrash = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>;
const IcEye = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx={12} cy={12} r={3}/></svg>;
const IcEyeOff = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>;
const IcClose = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>;

export default function GalleryList({ gallery, onUploadGallery, onUpdateGallery, onDeleteGallery }: GalleryListProps) {
  const [q, setQ] = useState('');
  const [pubFilter, setPubFilter] = useState<PubFilter>('all');
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [confirmDel, setConfirmDel] = useState<GalleryItem | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') { setEditing(null); setConfirmDel(null); } }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // The list arrives newest first from the API; keep that order.
  const filtered = useMemo(() => {
    let list = gallery;
    if (q.trim()) {
      const lq = q.toLowerCase();
      list = list.filter(g => (g.caption || '').toLowerCase().includes(lq) || g.filename.toLowerCase().includes(lq));
    }
    if (pubFilter === 'published') list = list.filter(g => g.isPublished);
    if (pubFilter === 'draft') list = list.filter(g => !g.isPublished);
    return list;
  }, [gallery, q, pubFilter]);

  const counts = useMemo(() => ({
    all: gallery.length,
    published: gallery.filter(g => g.isPublished).length,
    draft: gallery.filter(g => !g.isPublished).length,
  }), [gallery]);

  return (
    <div>
      <div className="a-topbar">
        <div className="a-topbar-head">
          <div>
            <h2>Gallery</h2>
            <div className="a-topbar-sub">
              {counts.published} on the site · {counts.draft} draft{counts.draft !== 1 ? 's' : ''}. Newest photos show first.
            </div>
          </div>
          <div className="a-topbar-actions">
            <button className="a-btn a-btn-primary" onClick={() => setUploading(true)}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
              Upload photos
            </button>
          </div>
        </div>

        <div className="a-toolbar">
          <div className="a-search">
            <svg className="a-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx={11} cy={11} r={7}/><path d="m20 20-3.5-3.5"/></svg>
            <input placeholder="Search captions…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['all', 'published', 'draft'] as const).map(s => (
              <button key={s} className={`a-chip${pubFilter === s ? ' is-on' : ''}`} onClick={() => setPubFilter(s)}>
                {s === 'all' ? 'All' : s === 'published' ? 'Published' : 'Drafts'}
                <span className="ct">{counts[s]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="a-body">
        {gallery.length === 0 && (
          <button type="button" className="a-dropzone" style={{ width: '100%' }} onClick={() => setUploading(true)}>
            <strong>No photos yet</strong>
            Upload the first photos from an event.
          </button>
        )}
        {gallery.length > 0 && filtered.length === 0 && (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--ink-3)' }}>No photos match</div>
        )}

        {filtered.length > 0 && (
          <div className="a-masonry">
            {filtered.map(g => (
              <div key={g.id} className="a-gal-tile">
                <div className="a-gal-img" style={{ minHeight: 120 }}>
                  {(g.thumbnailUrl || g.url) && <img src={g.thumbnailUrl || g.url} alt={g.caption || ''} loading="lazy" />}
                  {!g.isPublished && <div className="draft-tag">Draft</div>}
                  <div className="a-gal-overlay">
                    <div className="overlay-actions">
                      <button
                        onClick={() => onUpdateGallery({ ...g, isPublished: !g.isPublished })}
                        title={g.isPublished ? 'Hide from the site' : 'Publish'}
                        aria-label={g.isPublished ? 'Hide from the site' : 'Publish'}
                      >
                        {g.isPublished ? <IcEyeOff /> : <IcEye />}
                      </button>
                      <button onClick={() => setEditing(g)} title="Edit caption" aria-label="Edit caption"><IcEdit /></button>
                      <button className="danger" onClick={() => setConfirmDel(g)} title="Delete" aria-label="Delete"><IcTrash /></button>
                    </div>
                    {g.caption && <div className="caption">{g.caption}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {uploading && (
        <>
          <div className="a-scrim" />
          <div className="a-drawer-shell">
            <div className="a-drawer-card">
              <UploadForm onUpload={onUploadGallery} onClose={() => setUploading(false)} />
            </div>
          </div>
        </>
      )}

      {editing && (
        <>
          <div className="a-scrim" onClick={() => setEditing(null)} />
          <div className="a-drawer-shell">
            <div className="a-drawer-card">
              <EditForm
                item={editing}
                onSave={item => { onUpdateGallery(item); setEditing(null); }}
                onClose={() => setEditing(null)}
                onDelete={() => { setConfirmDel(editing); setEditing(null); }}
              />
            </div>
          </div>
        </>
      )}

      {confirmDel && (
        <>
          <div className="a-scrim" onClick={() => setConfirmDel(null)} />
          <div className="a-modal-shell">
            <div className="a-modal-card" style={{ maxWidth: 460 }}>
              <div className="a-form-head">
                <div className="a-form-head-l"><h3>Delete photo?</h3></div>
              </div>
              <div className="a-form-body">
                {(confirmDel.thumbnailUrl || confirmDel.url) && (
                  <img src={confirmDel.thumbnailUrl || confirmDel.url} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }} />
                )}
                <p style={{ margin: 0, color: 'var(--ink-2)' }}>
                  It is removed from the gallery. To only take it off the site, hide it instead.
                </p>
              </div>
              <div className="a-form-foot">
                <span />
                <div className="a-form-foot-r">
                  <button className="a-btn a-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
                  <button className="a-btn" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }}
                    onClick={() => { onDeleteGallery(confirmDel.id); setConfirmDel(null); }}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function UploadForm({ onUpload, onClose }: {
  onUpload: GalleryListProps['onUploadGallery'];
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [done, setDone] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const busy = done !== null && done < files.length;

  // Object URLs for the thumbnails, revoked when the selection changes.
  const previews = useMemo(() => files.map(f => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(u => URL.revokeObjectURL(u)), [previews]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const ok: File[] = [];
    const bad: string[] = [];
    for (const f of Array.from(list)) {
      if (!ACCEPT.split(',').includes(f.type)) bad.push(`${f.name} (not JPG, PNG or WebP)`);
      else if (f.size > MAX_BYTES) bad.push(`${f.name} (over 15 MB)`);
      else ok.push(f);
    }
    setFiles(prev => [...prev, ...ok]);
    setRejected(bad);
  }

  async function handleUpload() {
    setDone(0);
    const uploaded = await onUpload(files, { caption: caption.trim() || undefined, isPublished }, setDone);
    if (uploaded === files.length) onClose();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="a-form-head">
        <div className="a-form-head-l"><h3>Upload photos</h3></div>
        <div className="a-form-head-r">
          <button type="button" className="a-btn a-btn-ghost a-btn-icon" onClick={onClose} disabled={busy} aria-label="Close"><IcClose /></button>
        </div>
      </div>

      <div className="a-form-body">
        <div className="a-form-grid">
          <div className="a-field full">
            <button
              type="button"
              className="a-dropzone"
              style={{ width: '100%', borderColor: dragOver ? 'var(--accent)' : undefined }}
              onClick={() => inputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
              disabled={busy}
            >
              <strong>Choose photos or drop them here</strong>
              JPG, PNG or WebP, up to 15 MB each. You can pick many at once.
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              multiple
              hidden
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }}
            />
            {rejected.length > 0 && (
              <div style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: 8 }} role="alert">
                Skipped: {rejected.join(', ')}
              </div>
            )}
          </div>

          {files.length > 0 && (
            <div className="a-field full">
              <label>{files.length} photo{files.length !== 1 ? 's' : ''} selected</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 6 }}>
                {files.map((f, i) => (
                  <div key={`${f.name}-${i}`} style={{ position: 'relative', aspectRatio: '1', borderRadius: 6, overflow: 'hidden', opacity: done !== null && i < done ? 0.4 : 1 }}>
                    <img src={previews[i]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {!busy && done === null && (
                      <button
                        type="button"
                        aria-label={`Remove ${f.name}`}
                        onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                        style={{ position: 'absolute', top: 2, right: 2, width: 20, height: 20, borderRadius: 10, background: 'rgba(0,0,0,0.6)', color: 'white', border: 0, cursor: 'pointer', lineHeight: '20px', fontSize: 13 }}
                      >×</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="a-field full">
            <label htmlFor="gal-caption">Caption <span className="hint">(optional, used for all selected photos)</span></label>
            <input
              id="gal-caption"
              className="a-input"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              placeholder="e.g. L8 på Distortion 2026"
              disabled={busy}
            />
            <span className="a-hint">Not shown on the site; screen readers read it as the photo's description.</span>
          </div>

          <div className="a-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textTransform: 'none', letterSpacing: 0, fontSize: 13 }}>
              <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} disabled={busy} />
              Publish straight away (otherwise saved as drafts)
            </label>
          </div>
        </div>
      </div>

      <div className="a-form-foot">
        <span className="hint">{done !== null ? `Uploaded ${done} of ${files.length}…` : ''}</span>
        <div className="a-form-foot-r">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose} disabled={busy}>
            {done !== null && !busy ? 'Close' : 'Cancel'}
          </button>
          <button type="button" className="a-btn a-btn-primary" disabled={files.length === 0 || busy || done !== null} onClick={() => void handleUpload()}>
            {busy ? 'Uploading…' : `Upload ${files.length || ''} photo${files.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditForm({ item, onSave, onClose, onDelete }: {
  item: GalleryItem;
  onSave: (item: GalleryItem) => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [caption, setCaption] = useState(item.caption || '');
  const [isPublished, setIsPublished] = useState(item.isPublished);

  return (
    <form
      onSubmit={e => { e.preventDefault(); onSave({ ...item, caption: caption.trim(), isPublished }); }}
      style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <div className="a-form-head">
        <div className="a-form-head-l"><h3>Edit photo</h3></div>
        <div className="a-form-head-r">
          <button type="button" className="a-btn a-btn-ghost a-btn-icon" onClick={onClose} aria-label="Close"><IcClose /></button>
        </div>
      </div>

      <div className="a-form-body">
        <div className="a-form-grid">
          {(item.mediumUrl || item.url) && (
            <div className="a-field full">
              <img src={item.mediumUrl || item.url} alt="" style={{ width: '100%', maxHeight: 320, objectFit: 'contain', borderRadius: 8, background: 'var(--bg-2)' }} />
            </div>
          )}
          <div className="a-field full">
            <label htmlFor="gal-edit-caption">Caption</label>
            <input id="gal-edit-caption" className="a-input" value={caption} onChange={e => setCaption(e.target.value)} placeholder="What's in the photo?" autoFocus />
            <span className="a-hint">Not shown on the site; screen readers read it as the photo's description.</span>
          </div>
          <div className="a-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textTransform: 'none', letterSpacing: 0, fontSize: 13 }}>
              <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} />
              Published (visible on the site)
            </label>
          </div>
        </div>
      </div>

      <div className="a-form-foot">
        <button type="button" className="a-btn a-btn-ghost a-btn-danger" onClick={onDelete}>
          <IcTrash /> Delete
        </button>
        <div className="a-form-foot-r">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="a-btn a-btn-primary">Save</button>
        </div>
      </div>
    </form>
  );
}
