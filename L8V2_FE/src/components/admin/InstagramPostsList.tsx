import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiService, type InstagramPlacement, type InstagramPost, type InstagramPostInput } from '../../services/api';
import { useEvents } from '../../hooks/useApi';
import InstagramEmbed from '../InstagramEmbed';

const PLACEMENTS: { id: InstagramPlacement; label: string; hint: string }[] = [
  {
    id: 'events',
    label: 'Events page',
    hint: 'Announcements for upcoming events. With only one event announced, add artist announcements too.',
  },
  { id: 'about', label: 'About page', hint: 'The first 3 published posts are shown.' },
];

const IcEdit = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4v16h16v-7"/><path d="M18.5 2.5a2.12 2.12 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>;
const IcTrash = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>;
const IcUp = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>;
const IcDown = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>;

export default function InstagramPostsList() {
  const queryClient = useQueryClient();
  const { data: events } = useEvents();
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<InstagramPost | null | { new: InstagramPlacement }>(null);
  const [confirmDel, setConfirmDel] = useState<InstagramPost | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiService.getAllInstagramPosts();
    if (res.data) {
      setPosts(res.data);
      setLoadError(null);
    } else {
      setLoadError(res.error ?? 'Could not load posts');
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') { setEditing(null); setConfirmDel(null); } }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /** Refresh this list and the public pages' cached queries. */
  const afterChange = useCallback(async () => {
    await load();
    await queryClient.invalidateQueries({ queryKey: ['instagram-posts'] });
  }, [load, queryClient]);

  const grouped = useMemo(() => {
    const by: Record<InstagramPlacement, InstagramPost[]> = { events: [], about: [] };
    for (const p of posts) by[p.placement].push(p);
    for (const k of Object.keys(by) as InstagramPlacement[]) {
      by[k].sort((a, b) => a.sortOrder - b.sortOrder || b.createdAt.localeCompare(a.createdAt));
    }
    return by;
  }, [posts]);

  /** Move a post one step and renumber its group 0..n-1, saving only what changed. */
  async function move(placement: InstagramPlacement, index: number, delta: -1 | 1) {
    const list = [...grouped[placement]];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    await Promise.all(
      list.map((p, i) => (p.sortOrder === i ? null : apiService.updateInstagramPost(p.id, { sortOrder: i }))),
    );
    await afterChange();
  }

  async function togglePublished(post: InstagramPost) {
    await apiService.updateInstagramPost(post.id, { isPublished: !post.isPublished });
    await afterChange();
  }

  async function remove(post: InstagramPost) {
    await apiService.deleteInstagramPost(post.id);
    setConfirmDel(null);
    await afterChange();
  }

  return (
    <div>
      <div className="a-topbar">
        <div className="a-topbar-head">
          <div>
            <h2>Instagram</h2>
            <div className="a-topbar-sub">
              Posts shown on the public site. Paste a link from Instagram (Share → Copy link).
            </div>
          </div>
          <div className="a-topbar-actions">
            <button className="a-btn a-btn-primary" onClick={() => setEditing({ new: 'events' })}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
              Add post
            </button>
          </div>
        </div>
      </div>

      <div className="a-body">
        {loading && <div style={{ padding: 60, textAlign: 'center', color: 'var(--ink-3)' }}>Loading…</div>}
        {loadError && <div style={{ padding: 24, color: 'var(--danger)' }}>{loadError}</div>}

        {!loading && !loadError && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
            {PLACEMENTS.map(({ id, label, hint }) => (
              <section key={id}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
                  <h3 style={{ margin: 0, fontSize: 15 }}>{label}</h3>
                  <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => setEditing({ new: id })}>+ Add</button>
                </div>
                <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--ink-3)' }}>{hint}</p>

                {grouped[id].length === 0 && (
                  <div style={{ padding: 28, textAlign: 'center', color: 'var(--ink-3)', border: '1px dashed var(--line)', borderRadius: 10 }}>
                    No posts yet
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {grouped[id].map((post, i) => (
                    <div key={post.id} className="a-venue-row" style={{ gridTemplateColumns: 'auto 1fr auto', alignItems: 'start' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <button className="a-btn a-btn-ghost a-btn-icon a-btn-sm" disabled={i === 0} onClick={() => void move(id, i, -1)} aria-label="Move up"><IcUp /></button>
                        <button className="a-btn a-btn-ghost a-btn-icon a-btn-sm" disabled={i === grouped[id].length - 1} onClick={() => void move(id, i, 1)} aria-label="Move down"><IcDown /></button>
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p className="a-venue-row-name" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>{post.kind === 'reel' ? 'Reel' : 'Post'} · {post.shortcode}</span>
                          <span className={`a-pill ${post.isPublished ? 'a-pill-upcoming' : 'a-pill-draft'}`}>
                            {post.isPublished ? (id === 'about' && i >= 3 ? 'Published · not shown' : 'Published') : 'Hidden'}
                          </span>
                        </p>
                        <div className="a-venue-row-meta" style={{ flexWrap: 'wrap', gap: 10 }}>
                          <a href={post.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>Open on Instagram ↗</a>
                          {post.event && <span>Event: {post.event.title}</span>}
                          <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => setPreviewId(previewId === post.id ? null : post.id)}>
                            {previewId === post.id ? 'Hide preview' : 'Preview'}
                          </button>
                        </div>
                        {previewId === post.id && (
                          <div style={{ marginTop: 10, maxWidth: 360 }}>
                            <InstagramEmbed post={post} bypassConsent initialHeight={480} />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 3 }}>
                        <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => void togglePublished(post)}>
                          {post.isPublished ? 'Hide' : 'Publish'}
                        </button>
                        <button className="a-btn a-btn-ghost a-btn-icon a-btn-sm" onClick={() => setEditing(post)} aria-label="Edit"><IcEdit /></button>
                        <button className="a-btn a-btn-ghost a-btn-icon a-btn-sm a-btn-danger" onClick={() => setConfirmDel(post)} aria-label="Delete"><IcTrash /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {editing !== null && (
        <>
          <div className="a-scrim" onClick={() => setEditing(null)} />
          <div className="a-drawer-shell">
            <div className="a-drawer-card">
              <InstagramPostForm
                post={'new' in editing ? null : editing}
                defaultPlacement={'new' in editing ? editing.new : editing.placement}
                nextSortOrder={(p: InstagramPlacement) => grouped[p].length}
                events={(events ?? []).map(e => ({ id: e.id, title: e.title, date: e.date }))}
                onSaved={async () => { setEditing(null); await afterChange(); }}
                onClose={() => setEditing(null)}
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
                <div className="a-form-head-l"><h3>Remove post?</h3></div>
              </div>
              <div className="a-form-body">
                <p style={{ margin: 0, color: 'var(--ink-2)' }}>
                  The post stays on Instagram; it is only removed from the website.
                </p>
              </div>
              <div className="a-form-foot">
                <span />
                <div className="a-form-foot-r">
                  <button className="a-btn a-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
                  <button className="a-btn" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }}
                    onClick={() => void remove(confirmDel)}>
                    Remove post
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

function InstagramPostForm({ post, defaultPlacement, nextSortOrder, events, onSaved, onClose }: {
  post: InstagramPost | null;
  defaultPlacement: InstagramPlacement;
  nextSortOrder: (placement: InstagramPlacement) => number;
  events: { id: string; title: string; date: string }[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [url, setUrl] = useState(post?.url ?? '');
  const [placement, setPlacement] = useState<InstagramPlacement>(post?.placement ?? defaultPlacement);
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? true);
  const [eventId, setEventId] = useState(post?.eventId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Newest events first: the one being announced is almost always upcoming.
  const eventOptions = useMemo(() => [...events].sort((a, b) => b.date.localeCompare(a.date)), [events]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body: InstagramPostInput = { url: url.trim(), placement, isPublished, eventId: eventId || null };
    if (!post || post.placement !== placement) body.sortOrder = nextSortOrder(placement);
    const res = post ? await apiService.updateInstagramPost(post.id, body) : await apiService.createInstagramPost(body);
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    await onSaved();
  }

  return (
    <form onSubmit={e => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="a-form-head">
        <div className="a-form-head-l"><h3>{post ? 'Edit Instagram post' : 'Add Instagram post'}</h3></div>
        <div className="a-form-head-r">
          <button type="button" className="a-btn a-btn-ghost a-btn-icon" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      <div className="a-form-body">
        <div className="a-form-grid">
          <div className="a-field full">
            <label htmlFor="ig-url">Instagram link <span className="req">*</span></label>
            <input
              id="ig-url"
              className="a-input"
              required
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://www.instagram.com/p/…"
              autoFocus
            />
          </div>
          <div className="a-field">
            <label htmlFor="ig-placement">Show on</label>
            <select id="ig-placement" className="a-select" value={placement} onChange={e => setPlacement(e.target.value as InstagramPlacement)}>
              {PLACEMENTS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>
          <div className="a-field">
            <label htmlFor="ig-event">Announces event <span className="hint">(optional)</span></label>
            <select id="ig-event" className="a-select" value={eventId} onChange={e => setEventId(e.target.value)}>
              <option value="">None</option>
              {eventOptions.map(ev => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} · {new Date(ev.date).toLocaleDateString('da-DK')}
                </option>
              ))}
            </select>
          </div>
          <div className="a-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textTransform: 'none', letterSpacing: 0, fontSize: 13 }}>
              <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} />
              Published (visible on site)
            </label>
          </div>
          {error && <div className="a-field full" style={{ color: 'var(--danger)', fontSize: 13 }} role="alert">{error}</div>}
        </div>
      </div>

      <div className="a-form-foot">
        <span />
        <div className="a-form-foot-r">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="a-btn a-btn-primary" disabled={saving}>{saving ? 'Saving…' : post ? 'Save changes' : 'Add post'}</button>
        </div>
      </div>
    </form>
  );
}
