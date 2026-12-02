import { useState, useEffect, useRef, useCallback } from 'react';
import '../admin.css';
import AdminLayout from '../components/admin/AdminLayout';
import DashboardOverview from '../components/admin/DashboardOverview';
import EventsList from '../components/admin/EventsList';
import ArtistsList from '../components/admin/ArtistsList';
import VenuesList from '../components/admin/VenuesList';
import InstagramPostsList from '../components/admin/InstagramPostsList';
import GalleryList from '../components/admin/GalleryList';
import MessagesList from '../components/admin/MessagesList';
import AccountSettings from '../components/admin/AccountSettings';
import UsersList from '../components/admin/UsersList';
import AuditLogsList from '../components/admin/AuditLogsList';
import { useAuth } from '../hooks/useAuth';
import type { AdminSection, Event, Artist, Venue, GalleryItem, Message } from '../types/admin';
import type { Event as ApiEvent, Artist as ApiArtist, Venue as ApiVenue, ContactMessage as ApiContactMessage, GalleryImage as ApiGalleryImage } from '../services/api';
import { apiService } from '../services/api';
import { constructFullUrl } from '../utils/imageUtils';
import ConstraintErrorModal from '../components/admin/ConstraintErrorModal';

// Map backend event to admin event type
function mapApiEventToAdminEvent(apiEvent: ApiEvent): Event {
  // Always parse the date string to YYYY-MM-DD
  let dateStr = '';
  if (typeof apiEvent.date === 'string' && apiEvent.date.length > 0) {
    const d = new Date(apiEvent.date);
    if (!isNaN(d.getTime())) {
      // Use local date methods: node-postgres reads timestamp-without-tz as local time,
      // so getFullYear/Month/Date (local) give the correct calendar date regardless of UTC offset.
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dateStr = `${y}-${m}-${day}`;
    }
  }
  return {
    id: apiEvent.id,
    title: apiEvent.title,
    description: apiEvent.description,
    date: dateStr,
    time: apiEvent.startTime || '',
    endTime: apiEvent.endTime || '',
    // Use venue ID for the form
    venue: typeof apiEvent.venue === 'object' && apiEvent.venue ? String(apiEvent.venue.id) : '',
    artist: apiEvent.eventArtists && apiEvent.eventArtists.length > 0 ? apiEvent.eventArtists.map(ea => ea.artist?.name).join(', ') : '',
    artists: apiEvent.eventArtists ? apiEvent.eventArtists.map(ea => ea.artist?.id).filter(Boolean) : [],
    price: apiEvent.ticketPrice || 0,
    capacity: apiEvent.capacity || apiEvent.totalTickets || 0,
    image: apiEvent.imageUrl || '',
    status: apiEvent.status,
    createdAt: apiEvent.createdAt,
    eventArtists: apiEvent.eventArtists ? apiEvent.eventArtists.map(ea => ({
      id: ea.id,
      artist: {
        id: ea.artist.id,
        name: ea.artist.name
      }
    })) : [],
    // Backend fields
    ticketPrice: apiEvent.ticketPrice,
    totalTickets: apiEvent.totalTickets,
    soldTickets: apiEvent.soldTickets,
    maxCapacity: apiEvent.maxCapacity ?? apiEvent.billettoData?.maxCapacity ?? undefined,
    isActive: apiEvent.isActive,
    currentAttendees: apiEvent.currentAttendees,
    startTime: apiEvent.startTime,
    imageUrl: apiEvent.imageUrl,
    billettoURL: apiEvent.billettoURL,
    updatedAt: apiEvent.updatedAt,
    timeline: apiEvent.timeline ?? [],
  } as Event;
}

// Map admin event form data to backend event format
function mapAdminEventToApiEvent(event: Partial<Event>, venues?: Venue[]): Partial<ApiEvent> {
  const apiEvent: Partial<ApiEvent> = {
    title: event.title,
    description: event.description,
    date: event.date,
    startTime: event.time,
    endTime: event.endTime,
    ticketPrice: Number(event.price) || 0,
    totalTickets: Number(event.capacity) || 0,
    imageUrl: event.image,
    billettoURL: event.billettoURL,
    isActive: event.isActive ?? true,
    // Only allow valid status values
    status: ['upcoming', 'ongoing', 'completed', 'cancelled'].includes(event.status || '') ? event.status : 'upcoming',
  };

  // Find the venue by ID if venues are provided and event.venue is a name
  if (event.venue) {
    // If event.venue is already a UUID, use it. Otherwise, look up by name.
    let venueId = event.venue;
    if (venues && venues.length > 0) {
      const foundVenue = venues.find(v => v.id === event.venue || v.name === event.venue);
      if (foundVenue) {
        venueId = foundVenue.id;
      }
    }
    (apiEvent as Record<string, unknown>).venueId = venueId;
  } else {
    (apiEvent as Record<string, unknown>).venueId = null;
  }

  return apiEvent;
}

function mapApiArtistToAdminArtist(apiArtist: ApiArtist): Artist {
  return {
    id: apiArtist.id,
    name: apiArtist.name,
    bio: apiArtist.bio || '',
    imageUrl: apiArtist.imageUrl || '',
    website: apiArtist.website || '',
    socialMedia: apiArtist.socialMedia ?? [],
    embeddings: apiArtist.embeddings ?? [],
    genre: apiArtist.genre || '',
    isBookable: apiArtist.isBookable || false,
    bookingUserId: apiArtist.bookingUserId,
    bookingUser: apiArtist.bookingUser ? {
      id: apiArtist.bookingUser.id,
      email: apiArtist.bookingUser.email,
      firstName: apiArtist.bookingUser.firstName,
      lastName: apiArtist.bookingUser.lastName,
      phoneNumber: apiArtist.bookingUser.phoneNumber,
      imageUrl: apiArtist.bookingUser.imageUrl,
      role: apiArtist.bookingUser.role
    } : undefined,
    createdAt: apiArtist.createdAt,
    updatedAt: apiArtist.updatedAt
  };
}

function mapApiVenueToAdminVenue(apiVenue: ApiVenue): Venue {
  return {
    id: String(apiVenue.id),
    name: apiVenue.name,
    address: apiVenue.address || '',
    city: apiVenue.city || '',
    description: apiVenue.description || '',
    amenities: [],
    imageUrl: apiVenue.imageUrl || '',
    images: apiVenue.images ?? [],
    mapEmbedHtml: apiVenue.mapEmbedHtml || '',
    createdAt: apiVenue.createdAt,
    updatedAt: apiVenue.updatedAt,
  };
}

function mapApiGalleryToAdminGallery(apiGallery: ApiGalleryImage): GalleryItem {
  return {
    id: apiGallery.id,
    filename: apiGallery.filename || '',
    url: constructFullUrl(apiGallery.url),
    thumbnailUrl: constructFullUrl(apiGallery.thumbnailUrl),
    mediumUrl: constructFullUrl(apiGallery.mediumUrl),
    largeUrl: constructFullUrl(apiGallery.largeUrl),
    caption: apiGallery.caption || '',
    eventId: apiGallery.eventId || '',
    photographer: apiGallery.photographer || '',
    tags: apiGallery.tags ?? [],
    category: apiGallery.category || 'other',
    orderIndex: apiGallery.orderIndex ?? 0,
    isPublished: apiGallery.isPublished || false,
    createdAt: apiGallery.createdAt,
    updatedAt: apiGallery.updatedAt || apiGallery.createdAt,
  };
}

// Map backend ContactMessage to admin Message type
function mapApiContactMessageToAdminMessage(apiMessage: ApiContactMessage): Message {
  // Map status to priority: pending/replied = high, read = medium, archived = low
  let priority: 'low' | 'medium' | 'high' = 'medium';
  if (apiMessage.status === 'pending' || apiMessage.status === 'replied') {
    priority = 'high';
  } else if (apiMessage.status === 'archived') {
    priority = 'low';
  }

  return {
    id: apiMessage.id,
    name: apiMessage.name,
    email: apiMessage.email,
    subject: apiMessage.subject || 'No Subject',
    message: apiMessage.message,
    read: apiMessage.isRead,
    priority,
    createdAt: apiMessage.createdAt,
  };
}

export default function Admin() {
  const { logout, user } = useAuth();
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  // Errors from save/delete calls, shown as a toast instead of a blocking alert().
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showError = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  // Events: use backend
  const [events, setEvents] = useState<Event[]>([]);
  const [_eventsLoading, setEventsLoading] = useState(false);
  const [_eventsError, setEventsError] = useState<string | null>(null);

  // Artists and Venues: use backend
  const [artists, setArtists] = useState<Artist[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [_artistsLoading, setArtistsLoading] = useState(false);
  const [_venuesLoading, setVenuesLoading] = useState(false);

  // The rest still use local storage for now
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [_galleryLoading, setGalleryLoading] = useState(false);
  const [_galleryError, setGalleryError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  // Constraint error modal state
  const [constraintError, setConstraintError] = useState<{
    message: string;
    details?: string;
    eventNames?: string;
    eventIds?: string[];
    relatedEvents?: number;
  } | null>(null);

  const unreadMessages = messages.filter(m => !m.read).length;

  // Fetch events, artists, and venues from backend on mount
  useEffect(() => {
    const fetchEvents = async () => {
      setEventsLoading(true);
      setEventsError(null);
      const res = await apiService.getEvents();
      if (res.data) {
        setEvents((res.data).map(mapApiEventToAdminEvent));
      } else {
        setEventsError(res.error || 'Failed to fetch events');
      }
      setEventsLoading(false);
    };
    const fetchArtists = async () => {
      setArtistsLoading(true);
      const res = await apiService.getArtists();
      if (res.data) {
        setArtists((res.data).map(mapApiArtistToAdminArtist));
      }
      setArtistsLoading(false);
    };
    const fetchVenues = async () => {
      setVenuesLoading(true);
      const res = await apiService.getVenues();
      if (res.data) {
        setVenues((res.data).map(mapApiVenueToAdminVenue));
      }
      setVenuesLoading(false);
    };
    const fetchGallery = async () => {
      setGalleryLoading(true);
      setGalleryError(null);
      const res = await apiService.getAllGalleryImagesForAdmin();
      if (res.data) {
        setGallery(res.data.map(mapApiGalleryToAdminGallery));
      } else {
        setGalleryError(res.error || 'Failed to fetch gallery images');
      }
      setGalleryLoading(false);
    };
    const fetchMessages = async () => {
      setMessagesLoading(true);
      setMessagesError(null);
      const res = await apiService.getContactMessages();
      if (res.data) {
        setMessages((res.data).map(mapApiContactMessageToAdminMessage));
      } else {
        setMessagesError(res.error || 'Failed to fetch contact messages');
      }
      setMessagesLoading(false);
    };
    void fetchEvents();
    void fetchArtists();
    void fetchVenues();
    void fetchGallery();
    void fetchMessages();
  }, []);

  // Event handlers (backend)
  const handleAddEvent = async (eventData: Omit<Event, 'id' | 'createdAt'>) => {
    const res = await apiService.createEvent(mapAdminEventToApiEvent(eventData, venues));
    if (!res.data) {
      showError(res.error || 'Failed to create event');
      return;
    }
    const newEventId = res.data.id;
    const artistIds: string[] = eventData.artists ?? [];
    await Promise.all(
      artistIds.map(artistId =>
        apiService.createEventArtist({ event: { id: newEventId }, artist: { id: artistId } })
      )
    );
    // Re-fetch the event so eventArtists are populated in the list
    const full = await apiService.getEvent(newEventId);
    setEvents((prev) => [...prev, mapApiEventToAdminEvent(full.data ?? res.data!)]);
  };

  const handleUpdateEvent = async (updatedEvent: Event) => {
    const res = await apiService.updateEvent(updatedEvent.id, mapAdminEventToApiEvent(updatedEvent, venues));
    if (res.data) {
      setEvents((prev) => prev.map(event => event.id === updatedEvent.id ? mapApiEventToAdminEvent(res.data!) : event));
    } else {
      showError(res.error || 'Failed to update event');
    }
  };

  const handleDeleteEvent = async (id: string) => {
    const res = await apiService.deleteEvent(id);
    if (!res.error) {
      setEvents((prev) => prev.filter(event => event.id !== id));
    } else {
      showError(res.error || 'Failed to delete event');
    }
  };

  // Artist handlers
  const handleAddArtist = async (artistData: Omit<Artist, 'id' | 'createdAt'>) => {
    const res = await apiService.createArtist(artistData);
    if (res.data) {
      setArtists((prev) => [...prev, mapApiArtistToAdminArtist(res.data!)]);
    } else {
      showError(res.error || 'Failed to create artist');
    }
  };

  const handleUpdateArtist = async (updatedArtist: Artist) => {
    const res = await apiService.updateArtist(updatedArtist.id, updatedArtist);
    if (res.data) {
      setArtists((prev) => prev.map(artist => artist.id === updatedArtist.id ? mapApiArtistToAdminArtist(res.data!) : artist));
    } else {
      showError(res.error || 'Failed to update artist');
    }
  };

  const handleDeleteArtist = async (id: string) => {
    const res = await apiService.deleteArtist(id);
    if (!res.error) {
      setArtists((prev) => prev.filter(artist => artist.id !== id));
    } else {
      showError(res.error || 'Failed to delete artist');
    }
  };

  // Handle removing artist from event
  const handleRemoveArtistFromEvent = async (eventId: string, artistId: string) => {
    try {
      const res = await apiService.removeArtistFromEvent(eventId, artistId);
      
      if (res.data) {
        // Silently refresh events in background to sync with backend
        const eventsRes = await apiService.getEvents();
        if (eventsRes.data) {
          setEvents(eventsRes.data.map(mapApiEventToAdminEvent));
        }
        // No alert needed - UI already updated optimistically
      } else {
        console.error('Failed to remove artist from event:', res.error);
      }
    } catch (error) {
      console.error('Error removing artist from event:', error);
    }
  };

  // Handle adding artist to event
  const handleAddArtistToEvent = async (eventId: string, artistId: string) => {
    try {
      const eventArtistData = {
        event: { id: eventId },
        artist: { id: artistId }
      } as Record<string, unknown>;
      
      const res = await apiService.createEventArtist(eventArtistData);
      
      if (res.data) {
        // Silently refresh events in background to sync with backend
        const eventsRes = await apiService.getEvents();
        if (eventsRes.data) {
          setEvents(eventsRes.data.map(mapApiEventToAdminEvent));
        }
        // No alert needed - UI already updated optimistically
      } else {
        console.error('Failed to add artist to event:', res.error);
        // Could show a toast notification here instead of alert
      }
    } catch (error) {
      console.error('Error adding artist to event:', error);
      // Could show a toast notification here instead of alert
    }
  };

  // Venue handlers
  const handleAddVenue = async (venueData: Partial<Venue>) => {
    const res = await apiService.createVenue(venueData);
    if (res.data) {
      setVenues((prev) => [...prev, mapApiVenueToAdminVenue(res.data!)]);
    } else {
      showError(res.error || 'Failed to create venue');
    }
  };

  const handleUpdateVenue = async (updatedVenue: Venue) => {
    const { id, ...venueData } = updatedVenue;
    const res = await apiService.updateVenue(id, venueData);
    if (res.data) {
      setVenues((prev) => prev.map(venue => venue.id === updatedVenue.id ? mapApiVenueToAdminVenue(res.data!) : venue));
    } else {
      showError(res.error || 'Failed to update venue');
    }
  };

  const handleDeleteVenue = async (id: string) => {
    const res = await apiService.deleteVenue(id);
    if (!res.error) {
      setVenues(venues.filter(venue => venue.id !== id));
    } else {
      showError(res.error || 'Failed to delete venue');
    }
  };

  // Gallery handlers
  /** Upload files one at a time (keeps request size and the upload rate limit in check). */
  const handleUploadGallery = async (
    files: File[],
    options: { caption?: string; isPublished: boolean },
    onProgress?: (done: number) => void,
  ): Promise<number> => {
    let uploaded = 0;
    const failed: string[] = [];
    for (const file of files) {
      try {
        const res = await apiService.uploadGalleryImage(file, {
          description: options.caption,
          isPublished: options.isPublished,
        });
        setGallery((prev) => [mapApiGalleryToAdminGallery(res.galleryImage), ...prev]);
        uploaded++;
      } catch (err) {
        failed.push(`${file.name}: ${(err as Error).message}`);
      }
      onProgress?.(uploaded + failed.length);
    }
    if (failed.length) showError(`${failed.length} upload${failed.length > 1 ? 's' : ''} failed — ${failed[0]}`);
    return uploaded;
  };

  // Only the fields the gallery form edits. Sending the whole item back would
  // also write the display URLs (made absolute by constructFullUrl) to the DB.
  const handleUpdateGallery = async (updatedItem: GalleryItem) => {
    const res = await apiService.updateGalleryImage(updatedItem.id, {
      caption: updatedItem.caption,
      isPublished: updatedItem.isPublished,
    });
    const saved = res.data;
    if (saved) {
      setGallery((prev) => prev.map(item => item.id === updatedItem.id ? mapApiGalleryToAdminGallery(saved) : item));
    } else {
      showError(res.error || 'Failed to update gallery image');
    }
  };

  const handleDeleteGallery = async (id: string) => {
    const res = await apiService.deleteGalleryImage(id);
    if (!res.error) {
      setGallery((prev) => prev.filter(item => item.id !== id));
    } else {
      showError(res.error || 'Failed to delete gallery image');
    }
  };

  // Message handlers
  const handleMarkAsRead = async (id: string) => {
    const message = messages.find(m => m.id === id);
    if (!message) return;

    const res = await apiService.updateContactMessage(id, {
      isRead: true,
      status: 'read'
    });
    
    if (res.data) {
      setMessages(messages.map(msg => 
        msg.id === id ? mapApiContactMessageToAdminMessage(res.data!) : msg
      ));
    } else {
      showError(res.error || 'Failed to mark message as read');
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this message?')) {
      return;
    }

    const res = await apiService.deleteContactMessage(id);
    
    if (!res.error) {
      setMessages(messages.filter(message => message.id !== id));
    } else {
      showError(res.error || 'Failed to delete message');
    }
  };

  const handleSyncBilletto = async (): Promise<{ linked: number; total: number; errors: string[] } | null> => {
    const res = await apiService.syncBilletto();
    if (res.data) {
      // Refetch events so updated maxCapacity/soldTickets are reflected immediately
      const eventsRes = await apiService.getEvents();
      if (eventsRes.data) setEvents(eventsRes.data.map(mapApiEventToAdminEvent));
      return res.data;
    }
    return null;
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div>
            <DashboardOverview
              events={events}
              artists={artists}
              venues={venues}
              gallery={gallery}
              messages={messages}
            />
          </div>
        );
      case 'events':
        return (
          <EventsList
            events={events}
            onAddEvent={handleAddEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            artists={artists}
            venues={venues}
            onRemoveArtist={handleRemoveArtistFromEvent}
            onAddArtistToEvent={handleAddArtistToEvent}
            onSyncBilletto={handleSyncBilletto}
          />
        );
      case 'artists':
        return (
          <ArtistsList
            artists={artists}
            onAddArtist={handleAddArtist}
            onUpdateArtist={handleUpdateArtist}
            onDeleteArtist={handleDeleteArtist}
          />
        );
      case 'venues':
        return (
          <VenuesList
            venues={venues}
            onAddVenue={handleAddVenue}
            onUpdateVenue={handleUpdateVenue}
            onDeleteVenue={handleDeleteVenue}
          />
        );
      case 'gallery':
        return (
          <GalleryList
            gallery={gallery}
            onUploadGallery={handleUploadGallery}
            onUpdateGallery={handleUpdateGallery}
            onDeleteGallery={handleDeleteGallery}
          />
        );
      case 'instagram':
        return <InstagramPostsList />;
      case 'messages':
        return (
          <MessagesList
            messages={messages}
            loading={messagesLoading}
            error={messagesError}
            onMarkAsRead={handleMarkAsRead}
            onDeleteMessage={handleDeleteMessage}
          />
        );
      case 'users':
        return <UsersList currentUser={user} />;
      case 'logs':
        return <AuditLogsList />;
      case 'account':
        return <AccountSettings user={user} />;
      default:
        return null;
    }
  };

  return (
    <>
      <AdminLayout
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        unreadMessages={unreadMessages}
        onLogout={logout}
        user={user}
      >
        {renderContent()}
        <div className={`a-toast${toast ? ' is-on' : ''}`} role="alert" aria-live="assertive">{toast}</div>
      </AdminLayout>

      {constraintError && (
        <ConstraintErrorModal
          isOpen={!!constraintError}
          onClose={() => setConstraintError(null)}
          error={constraintError}
        />
      )}
    </>
  );
} 