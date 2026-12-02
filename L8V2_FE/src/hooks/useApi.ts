import { useQuery, useMutation as useTanstackMutation, type UseQueryResult } from '@tanstack/react-query';
import { apiService, type InstagramPlacement } from '../services/api';

// ─── Query key factory ────────────────────────────────────────────────────────
// Centralised so cache invalidation is consistent across the app.
export const queryKeys = {
  events:              ['events']                                         as const,
  eventsUpcoming:      (limit?: number) => ['events', 'upcoming', limit] as const,
  artists:             ['artists']                                        as const,
  artistsBookable:     ['artists', 'bookable']                           as const,
  artist:              (id: string)     => ['artists', id]               as const,
  venues:              ['venues']                                         as const,
  venue:               (id: string)     => ['venues', id]                as const,
  gallery:             ['gallery']                                        as const,
  galleryImage:        (id: string)     => ['gallery', id]               as const,
  contactMessages:     ['contact']                                        as const,
  eventArtists:        ['event-artists']                                  as const,
  instagramPosts:      (placement: InstagramPlacement, limit?: number) => ['instagram-posts', placement, limit] as const,
};

// ─── Shared adapter ───────────────────────────────────────────────────────────
// Maps TanStack Query's shape to the { data, loading, error } the app uses.
function adapt<T>(query: UseQueryResult<T, Error>) {
  return {
    data:    query.data ?? null,
    loading: query.isPending,
    error:   query.error ? query.error.message : null,
    refetch: query.refetch,
  };
}

// ─── Event hooks ──────────────────────────────────────────────────────────────

export function useEvents() {
  return adapt(useQuery({
    queryKey: queryKeys.events,
    queryFn:  () => apiService.getEvents().then(r => r.data ?? []),
  }));
}

export function useUpcomingEvents(limit?: number) {
  return adapt(useQuery({
    queryKey: queryKeys.eventsUpcoming(limit),
    queryFn:  () => apiService.getUpcomingEvents(limit).then(r => r.data ?? []),
  }));
}



// ─── Artist hooks ─────────────────────────────────────────────────────────────

export function useArtists(options?: { enabled?: boolean }) {
  return adapt(useQuery({
    queryKey: queryKeys.artists,
    queryFn:  () => apiService.getArtists().then(r => r.data ?? []),
    enabled:  options?.enabled ?? true,
  }));
}

export function useBookableArtists() {
  return adapt(useQuery({
    queryKey: queryKeys.artistsBookable,
    queryFn:  () => apiService.getBookableArtists().then(r => r.data ?? []),
  }));
}

export function useArtist(id: string) {
  return adapt(useQuery({
    queryKey: queryKeys.artist(id),
    queryFn:  () => apiService.getArtist(id).then(r => r.data ?? null),
    enabled:  Boolean(id),
  }));
}

// ─── Venue hooks ──────────────────────────────────────────────────────────────

export function useVenues() {
  return adapt(useQuery({
    queryKey: queryKeys.venues,
    queryFn:  () => apiService.getVenues().then(r => r.data ?? []),
  }));
}

export function useVenue(id: string) {
  return adapt(useQuery({
    queryKey: queryKeys.venue(id),
    queryFn:  () => apiService.getVenue(id).then(r => r.data ?? null),
    enabled:  Boolean(id),
  }));
}

// ─── Gallery hooks ────────────────────────────────────────────────────────────

export function useGalleryImages() {
  return adapt(useQuery({
    queryKey: queryKeys.gallery,
    queryFn:  () => apiService.getGalleryImages().then(r => r.data ?? []),
  }));
}


export function useGalleryImage(id: string) {
  return adapt(useQuery({
    queryKey: queryKeys.galleryImage(id),
    queryFn:  () => apiService.getGalleryImage(id).then(r => r.data ?? null),
    enabled:  Boolean(id),
  }));
}

// ─── Instagram hooks ──────────────────────────────────────────────────────────

/** Public: published posts for one placement, in admin-chosen order. */
export function useInstagramPosts(placement: InstagramPlacement, limit?: number) {
  return adapt(useQuery({
    queryKey: queryKeys.instagramPosts(placement, limit),
    queryFn:  () => apiService.getInstagramPosts(placement, limit).then(r => {
      if (r.error) throw new Error(r.error);
      return r.data ?? [];
    }),
  }));
}

// ─── User hooks ───────────────────────────────────────────────────────────────

/** Admin-only: GET /users requires a bearer token. */
export function useUsers() {
  return adapt(useQuery({
    queryKey: ['users'],
    queryFn:  () => apiService.getUsers().then(r => r.data ?? []),
  }));
}


// ─── Other hooks ──────────────────────────────────────────────────────────────

export function useEventArtists() {
  return adapt(useQuery({
    queryKey: queryKeys.eventArtists,
    queryFn:  () => apiService.getEventArtists().then(r => r.data ?? []),
  }));
}

// ─── Mutation hook ────────────────────────────────────────────────────────────
// Kept separate — mutations are not cached and don't need query keys.

export function useMutation<T, R>(
  mutationFn: (data: T) => Promise<{ data?: R; error?: string }>
) {
  const mutation = useTanstackMutation({
    mutationFn: async (data: T) => {
      const result = await mutationFn(data);
      if (result.error) throw new Error(result.error);
      return result.data as R;
    }
  });

  return {
    loading: mutation.isPending,
    error:   mutation.error ? mutation.error.message : null,
    data:    mutation.data ?? null,
    mutate:  async (data: T) => {
      try {
        const result = await mutation.mutateAsync(data);
        return { data: result };
      } catch (err) {
        return { error: (err as Error).message };
      }
    }
  };
}

// ─── Specific mutation hooks ──────────────────────────────────────────────────

export function useCreateContactMessage() {
  return useMutation(apiService.createContactMessage);
}

export function useCreateEvent() {
  return useMutation(apiService.createEvent);
}

export function useCreateArtist() {
  return useMutation(apiService.createArtist);
}

export function useCreateVenue() {
  return useMutation(apiService.createVenue);
}

export function useCreateEventArtist() {
  return useMutation(apiService.createEventArtist);
}
