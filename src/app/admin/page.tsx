'use client';

import React, { useState, useEffect } from 'react';
import {
  dbClient,
  EventModel,
  BookingModel,
  CreativePathProfileModel
} from '@/lib/supabase';
import {
  Edit,
  Trash2,
  Search,
  Download,
  Compass,
  Users,
  Calendar,
  Eye,
  EyeOff,
  Smartphone,
  Sparkles,
  ArrowRight,
  Lock
} from 'lucide-react';

export default function AdminDashboard() {
  // Authentication State (Premium Dark single password)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Core Data Lists
  const [events, setEvents] = useState<EventModel[]>([]);
  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [profiles, setProfiles] = useState<CreativePathProfileModel[]>([]);

  // Selected Active Tab
  const [activeTab, setActiveTab] = useState<'events' | 'bookings' | 'creators'>('events');

  // Search & Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilterCreative, setBookingFilterCreative] = useState<'all' | 'creative' | 'supporter'>('all');
  const [creatorSearch, setCreatorSearch] = useState('');

  // Event Form CRUD State
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventSession, setEventSession] = useState<number>(5);
  const [eventTitle, setEventTitle] = useState('');
  const [eventFormat, setEventFormat] = useState('Poetry Night + Art Exhibition');
  const [eventDate, setEventDate] = useState('2026-09-11T20:00');
  const [eventVenue, setEventVenue] = useState('');
  const [eventCapacity, setEventCapacity] = useState<number>(100);
  const [eventDescription, setEventDescription] = useState('');
  const [eventIsPublished, setEventIsPublished] = useState(true);
  const [eventPerformersInput, setEventPerformersInput] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Load state on mount / changes
  useEffect(() => {
    // Check if password previously entered in session
    if (typeof window !== 'undefined') {
      const storedAuth = sessionStorage.getItem('xevents_admin_authed');
      if (storedAuth === 'true') {
        setIsAuthenticated(true);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAdminData();
    }
  }, [isAuthenticated]);

  const fetchAdminData = async () => {
    try {
      const evList = await dbClient.getEvents();
      setEvents(evList);

      const bkList = await dbClient.getAllBookings();
      setBookings(bkList);

      const prList = await dbClient.getAllCreativeProfiles();
      setProfiles(prList);
    } catch {
      console.error('Failed to load admin dataset');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'undergroundX') {
      setIsAuthenticated(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('xevents_admin_authed', 'true');
      }
      setLoginError(null);
    } else {
      setLoginError('Incorrect password code. Hint: review the underground access instructions.');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('xevents_admin_authed');
    }
  };

  // Create or Update Event handler
  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!eventTitle.trim()) return setFormError('Please enter event title.');
    if (!eventVenue.trim()) return setFormError('Please enter venue location.');
    if (eventCapacity <= 0) return setFormError('Capacity must be greater than zero.');

    const performerArray = eventPerformersInput
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const payload = {
      session_number: Number(eventSession),
      title: eventTitle.trim(),
      format: eventFormat.trim(),
      event_date: new Date(eventDate).toISOString(),
      venue: eventVenue.trim(),
      capacity: Number(eventCapacity),
      description: eventDescription.trim(),
      is_published: eventIsPublished,
      performers: performerArray,
    };

    try {
      if (editingEventId) {
        await dbClient.updateEvent(editingEventId, payload);
        setFormSuccess('Event updated successfully!');
      } else {
        await dbClient.createEvent(payload);
        setFormSuccess('Event created successfully!');
      }

      // Reset form controls
      resetEventForm();
      fetchAdminData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error occurred while saving the event.';
      setFormError(msg);
    }
  };

  const startEditEvent = (ev: EventModel) => {
    setEditingEventId(ev.id);
    setEventSession(ev.session_number);
    setEventTitle(ev.title);
    setEventFormat(ev.format);
    // Format timestamp back to datetime-local friendly string (YYYY-MM-DDTHH:MM)
    const dStr = new Date(ev.event_date);
    const tzOffset = dStr.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(dStr.getTime() - tzOffset)).toISOString().slice(0, 16);
    setEventDate(localISOTime);
    setEventVenue(ev.venue);
    setEventCapacity(ev.capacity);
    setEventDescription(ev.description);
    setEventIsPublished(ev.is_published);
    setEventPerformersInput(ev.performers.join(', '));
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setEventSession(events.length > 0 ? Math.max(...events.map(e => e.session_number)) + 1 : 5);
    setEventTitle('');
    setEventFormat('Poetry Night + Art Exhibition');
    setEventDate('2026-09-11T20:00');
    setEventVenue('');
    setEventCapacity(100);
    setEventDescription('');
    setEventIsPublished(true);
    setEventPerformersInput('');
  };

  const handleDeleteEvent = async (id: string) => {
    if (confirm('Are you absolutely sure you want to delete this event? This will delete all corresponding bookings, profiles, and tickets.')) {
      try {
        await dbClient.deleteEvent(id);
        fetchAdminData();
      } catch {
        alert('Could not delete event.');
      }
    }
  };

  const togglePublishStatus = async (ev: EventModel) => {
    try {
      await dbClient.updateEvent(ev.id, { is_published: !ev.is_published });
      fetchAdminData();
    } catch {
      alert('Failed to toggle publish status.');
    }
  };

  // CSV Export for bookings
  const handleExportCSV = () => {
    if (bookings.length === 0) return alert('No bookings available to export.');

    const headers = ['Booking ID', 'Event Title', 'Full Name', 'Phone', 'Email', 'Quantity', 'Creative Path?', 'Booking Date'];
    const rows = filteredBookings.map((b) => {
      const correspondingEvent = events.find((e) => e.id === b.event_id);
      return [
        b.id,
        correspondingEvent ? correspondingEvent.title : 'Unknown Event',
        `"${b.full_name.replace(/"/g, '""')}"`,
        b.phone,
        b.email,
        b.ticket_quantity,
        b.on_creative_path ? 'YES' : 'NO',
        b.created_at,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `xevents_bookings_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // BOOKINGS SEARCH/FILTER
  const filteredBookings = bookings.filter((b) => {
    const sTerm = bookingSearch.toLowerCase();
    const matchesSearch =
      b.full_name.toLowerCase().includes(sTerm) ||
      b.email.toLowerCase().includes(sTerm) ||
      b.phone.includes(sTerm);

    if (bookingFilterCreative === 'creative') {
      return matchesSearch && b.on_creative_path;
    }
    if (bookingFilterCreative === 'supporter') {
      return matchesSearch && !b.on_creative_path;
    }
    return matchesSearch;
  });

  // CREATORS DATABASE FILTER
  const filteredCreators = profiles.filter((p) => {
    const sTerm = creatorSearch.toLowerCase();
    return (
      p.full_name.toLowerCase().includes(sTerm) ||
      p.email.toLowerCase().includes(sTerm) ||
      (p.creative_field && p.creative_field.toLowerCase().includes(sTerm)) ||
      (p.stage_name && p.stage_name.toLowerCase().includes(sTerm)) ||
      (p.social_handles && p.social_handles.toLowerCase().includes(sTerm))
    );
  });

  // LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 relative overflow-hidden">
        {/* Subtle glow circles */}
        <div className="absolute top-1/2 left-1/2 w-[350px] h-[350px] rounded-full bg-vivid-purple/10 blur-[100px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />

        <div className="w-full max-w-md p-8 rounded-2xl bg-zinc-950 border border-zinc-900 box-glow-purple space-y-6 relative z-10">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-vivid-purple to-vivid-teal flex items-center justify-center font-bold font-mono text-black text-2xl mx-auto shadow-lg shadow-vivid-purple/20">
              X
            </div>
            <h1 className="text-2xl font-black font-sans uppercase tracking-tight text-white mt-4">X Events Admin Access</h1>
            <p className="text-zinc-500 text-xs font-mono">Input password key to unlock terminal dashboard.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Access Code</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  required
                  placeholder="undergroundX"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-all placeholder:text-zinc-700 font-mono"
                />
              </div>
              <span className="text-[10px] text-zinc-600 font-mono block mt-2">Enter code: <span className="text-vivid-purple font-semibold select-all">undergroundX</span></span>
            </div>

            {loginError && (
              <p className="text-xs font-mono text-red-400 bg-red-950/20 p-3 rounded-lg border border-red-500/20">{loginError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-vivid-purple text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-vivid-purple/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-vivid-purple/10"
            >
              <span>Unlock Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="text-center">
            <a href="/" className="text-xs text-zinc-500 hover:text-white transition-colors font-mono">← Back to main site</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060608] text-white flex flex-col justify-between">

      {/* Console Header */}
      <header className="border-b border-zinc-900 bg-black/80 px-6 py-4 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-gradient-to-tr from-vivid-purple to-vivid-teal flex items-center justify-center font-bold font-mono text-black text-lg">
              X
            </div>
            <div>
              <span className="font-sans font-extrabold text-sm tracking-widest text-white uppercase block">X EVENTS</span>
              <span className="text-[10px] font-mono text-vivid-teal uppercase tracking-widest block glow-teal">Admin Control Panel</span>
            </div>
          </div>

          {/* Quick Stats Badges */}
          <div className="flex flex-wrap gap-4 text-xs font-mono">
            <div className="px-3.5 py-1.5 rounded bg-zinc-950 border border-zinc-900 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-vivid-purple" />
              <span className="text-zinc-400">Events:</span>
              <span className="text-white font-bold">{events.length}</span>
            </div>
            <div className="px-3.5 py-1.5 rounded bg-zinc-950 border border-zinc-900 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-vivid-teal" />
              <span className="text-zinc-400">Bookings:</span>
              <span className="text-white font-bold">{bookings.length}</span>
            </div>
            <div className="px-3.5 py-1.5 rounded bg-zinc-950 border border-zinc-900 flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-vivid-purple" />
              <span className="text-zinc-400">Creators:</span>
              <span className="text-white font-bold">{profiles.length}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <a
              href="/admin/check-in"
              className="px-4 py-2 rounded-lg bg-vivid-teal text-black font-mono text-xs font-bold uppercase tracking-wider hover:bg-vivid-teal/95 transition-all flex items-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" />
              <span>Door Check-In</span>
            </a>

            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white font-mono text-xs transition-all"
            >
              Lock Console
            </button>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-900 gap-1 font-mono text-xs uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('events')}
            className={`px-6 py-3 border-b-2 font-bold transition-all ${activeTab === 'events' ? 'border-vivid-purple text-vivid-purple' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            📋 Event Config
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`px-6 py-3 border-b-2 font-bold transition-all ${activeTab === 'bookings' ? 'border-vivid-purple text-vivid-purple' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            🎟️ All Bookings ({filteredBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('creators')}
            className={`px-6 py-3 border-b-2 font-bold transition-all ${activeTab === 'creators' ? 'border-vivid-purple text-vivid-purple' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            🎨 Creator Profiles ({filteredCreators.length})
          </button>
        </div>

        {/* --- TAB 1: EVENT CONFIG --- */}
        {activeTab === 'events' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Event List */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
                <span>Monthly Sessions List</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-900 text-zinc-400">Total: {events.length}</span>
              </h3>

              <div className="space-y-4">
                {events.map((ev) => {
                  const evBookings = bookings.filter(b => b.event_id === ev.id);
                  const ticketsSold = evBookings.reduce((sum, b) => sum + b.ticket_quantity, 0);
                  const isSoldOut = ticketsSold >= ev.capacity;

                  return (
                    <div
                      key={ev.id}
                      className="p-5 rounded-xl bg-zinc-950 border border-zinc-900 hover:border-zinc-800 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden"
                    >
                      {/* Active published indicator marker strip */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${ev.is_published ? 'bg-vivid-teal' : 'bg-zinc-800'}`} />

                      <div className="space-y-2 pl-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-vivid-purple/20 text-vivid-purple border border-vivid-purple/30 font-mono text-[10px] font-bold">
                            SESSION {ev.session_number}
                          </span>
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold flex items-center gap-1 ${ev.is_published ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                            {ev.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {ev.is_published ? 'PUBLISHED' : 'DRAFT'}
                          </span>
                          {isSoldOut ? (
                            <span className="px-2 py-0.5 rounded bg-red-950 text-red-400 font-mono text-[10px] font-bold uppercase">SOLD OUT</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 font-mono text-[10px]">
                              {ev.capacity - ticketsSold} / {ev.capacity} SEATS LEFT
                            </span>
                          )}
                        </div>

                        <h4 className="text-base font-bold text-white uppercase tracking-tight">{ev.title}</h4>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 font-mono">
                          <span className="flex items-center gap-1">📍 {ev.venue}</span>
                          <span className="flex items-center gap-1">📅 {new Date(ev.event_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-2 shrink-0 self-end md:self-auto pl-2 md:pl-0">
                        <button
                          onClick={() => togglePublishStatus(ev)}
                          title={ev.is_published ? 'Unpublish Event' : 'Publish Event'}
                          className="p-2 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
                        >
                          {ev.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => startEditEvent(ev)}
                          title="Edit Session Details"
                          className="p-2 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-vivid-teal hover:text-white transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDeleteEvent(ev.id)}
                          title="Delete Session"
                          className="p-2 rounded bg-red-950/40 hover:bg-red-950 border border-red-900/30 text-red-400 hover:text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {events.length === 0 && (
                  <div className="text-center py-12 bg-zinc-950 border border-zinc-900 rounded-xl text-zinc-500 font-mono text-sm">
                    No sessions created yet. Use the right form to create your first monthly event.
                  </div>
                )}
              </div>
            </div>

            {/* Event Form (Create/Edit) */}
            <div className="lg:col-span-5 bg-zinc-950 border border-zinc-900 rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-tight flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-vivid-purple" />
                  <span>{editingEventId ? 'Edit Event Session' : 'Schedule New Session'}</span>
                </h3>
                <p className="text-zinc-500 text-xs mt-1 font-mono">Fill in details for the underground monthly showcase.</p>
              </div>

              {formError && (
                <div className="p-3 bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-mono rounded-lg">
                  {formError}
                </div>
              )}

              {formSuccess && (
                <div className="p-3 bg-vivid-teal/15 border border-vivid-teal/30 text-vivid-teal text-xs font-mono rounded-lg">
                  {formSuccess}
                </div>
              )}

              <form onSubmit={handleSaveEvent} className="space-y-4 font-mono text-xs">

                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-1">
                    <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Session No.</label>
                    <input
                      type="number"
                      required
                      value={eventSession}
                      onChange={(e) => setEventSession(Number(e.target.value))}
                      className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Format / Genres</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Poetry Night + Spoken Word"
                      value={eventFormat}
                      onChange={(e) => setEventFormat(e.target.value)}
                      className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Show Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Echoes in the Dark"
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Event Date / Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Seat Capacity</label>
                    <input
                      type="number"
                      required
                      value={eventCapacity}
                      onChange={(e) => setEventCapacity(Number(e.target.value))}
                      className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Venue Location</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. The Steam Factory, Room 3"
                    value={eventVenue}
                    onChange={(e) => setEventVenue(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Performers (Comma-separated lineup)</label>
                  <input
                    type="text"
                    placeholder="e.g. Zarah A, DJ Null, Miles M"
                    value={eventPerformersInput}
                    onChange={(e) => setEventPerformersInput(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple placeholder:text-zinc-700"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-500 uppercase mb-1.5">Description / Concept</label>
                  <textarea
                    rows={4}
                    placeholder="Describe the underground aesthetic, the artists, and the fresh visual theme..."
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded px-3 py-2 text-white outline-none focus:border-vivid-purple resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 border border-zinc-900 p-3 rounded bg-black/40">
                  <input
                    type="checkbox"
                    id="isPublishedCheck"
                    checked={eventIsPublished}
                    onChange={(e) => setEventIsPublished(e.target.checked)}
                    className="rounded accent-vivid-purple"
                  />
                  <label htmlFor="isPublishedCheck" className="text-zinc-300 font-bold cursor-pointer select-none">
                    Publish Event Immediately (Visible on homepage)
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  {editingEventId && (
                    <button
                      type="button"
                      onClick={resetEventForm}
                      className="px-4 py-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white flex-1"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-3 rounded bg-vivid-purple text-white font-bold hover:bg-vivid-purple/95 flex-1"
                  >
                    {editingEventId ? 'Save Changes' : 'Schedule Session'}
                  </button>
                </div>

              </form>
            </div>

          </div>
        )}

        {/* --- TAB 2: BOOKINGS TABLE --- */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">

            {/* Table Filters header */}
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
                {/* Search Bar */}
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search by name, email, phone..."
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-lg py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-vivid-purple font-mono"
                  />
                </div>

                {/* Filter Selector */}
                <select
                  value={bookingFilterCreative}
                  onChange={(e) => setBookingFilterCreative(e.target.value as 'all' | 'creative' | 'supporter')}
                  className="bg-black border border-zinc-800 rounded-lg p-2 text-xs text-zinc-400 font-mono w-full md:w-auto outline-none"
                >
                  <option value="all">All Attendees</option>
                  <option value="creative">Creative Path Only</option>
                  <option value="supporter">Supporters Only</option>
                </select>
              </div>

              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-mono font-bold text-white flex items-center gap-2 w-full md:w-auto justify-center"
              >
                <Download className="w-4 h-4 text-vivid-teal" />
                <span>Export filtered to CSV</span>
              </button>
            </div>

            {/* Bookings Table List */}
            <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden font-mono text-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-900 bg-black/60 text-zinc-400 uppercase tracking-wider text-[10px]">
                      <th className="p-4">Attendee Name</th>
                      <th className="p-4">Event / Session</th>
                      <th className="p-4">Phone / Email</th>
                      <th className="p-4 text-center">Ticket Qty</th>
                      <th className="p-4">Creative Path?</th>
                      <th className="p-4">Booking Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => {
                      const correspondEvent = events.find((e) => e.id === b.event_id);
                      return (
                        <tr key={b.id} className="border-b border-zinc-900/60 hover:bg-zinc-900/20">
                          <td className="p-4">
                            <span className="text-white font-bold block">{b.full_name}</span>
                            <span className="text-zinc-600 text-[10px] block select-all">{b.id.substring(0, 8).toUpperCase()}...</span>
                          </td>
                          <td className="p-4">
                            {correspondEvent ? (
                              <div className="space-y-0.5">
                                <span className="text-zinc-300 font-bold block">Session {correspondEvent.session_number}</span>
                                <span className="text-[10px] text-zinc-500 block truncate max-w-[150px]">{correspondEvent.title}</span>
                              </div>
                            ) : (
                              <span className="text-red-400 block">Unknown Event</span>
                            )}
                          </td>
                          <td className="p-4 space-y-0.5">
                            <span className="text-zinc-300 block select-all">{b.phone}</span>
                            <span className="text-zinc-500 block select-all">{b.email}</span>
                          </td>
                          <td className="p-4 text-center">
                            <span className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-white font-extrabold">
                              {b.ticket_quantity}
                            </span>
                          </td>
                          <td className="p-4">
                            {b.on_creative_path ? (
                              <span className="px-2 py-0.5 rounded bg-vivid-purple/20 text-vivid-purple border border-vivid-purple/30 font-bold">
                                YES (Creator)
                              </span>
                            ) : (
                              <span className="text-zinc-600">No (Supporter)</span>
                            )}
                          </td>
                          <td className="p-4 text-zinc-500">
                            {new Date(b.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredBookings.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-zinc-500 text-sm">
                          No matching bookings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* --- TAB 3: CREATIVE PATH DATABASE --- */}
        {activeTab === 'creators' && (
          <div className="space-y-4">

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-900">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search by name, handle, career field..."
                  value={creatorSearch}
                  onChange={(e) => setCreatorSearch(e.target.value)}
                  className="w-full bg-black border border-zinc-800 rounded-lg py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-vivid-purple font-mono"
                />
              </div>
            </div>

            {/* Creators Profiles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCreators.map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 hover:border-vivid-purple/40 hover:bg-zinc-950/90 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-sm font-sans font-extrabold text-white uppercase">{p.full_name}</h4>
                        {p.stage_name && (
                          <span className="text-xs text-vivid-teal font-mono font-bold block mt-0.5">Stage Name: {p.stage_name}</span>
                        )}
                      </div>
                      <div className="w-8 h-8 rounded-full bg-vivid-purple/10 border border-vivid-purple/20 flex items-center justify-center text-vivid-purple">
                        <Compass className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="space-y-1.5 font-mono text-[11px] border-t border-zinc-900 pt-3">
                      <div>
                        <span className="text-zinc-500 block uppercase text-[9px] tracking-wider">Creative Medium / Field</span>
                        <span className="text-zinc-200 block font-semibold leading-relaxed">{p.creative_field}</span>
                      </div>
                      <div className="pt-2">
                        <span className="text-zinc-500 block uppercase text-[9px] tracking-wider">Social Handles</span>
                        <span className="text-vivid-purple block font-bold truncate select-all">{p.social_handles}</span>
                      </div>
                    </div>
                  </div>

                  {/* Contact Info Footer strip */}
                  <div className="p-3 bg-black/60 rounded-xl border border-zinc-900 flex flex-col space-y-1 text-[10px] font-mono text-zinc-500">
                    <span className="flex items-center gap-1">📞 {p.phone}</span>
                    <span className="flex items-center gap-1">✉️ {p.email}</span>
                  </div>
                </div>
              ))}

              {filteredCreators.length === 0 && (
                <div className="col-span-1 md:col-span-3 text-center py-16 bg-zinc-950 border border-zinc-900 rounded-2xl text-zinc-500 font-mono text-sm">
                  No creators found inside the creative path database.
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* Control console footer */}
      <footer className="border-t border-zinc-950 bg-black/50 py-6 px-6 text-center text-[10px] font-mono text-zinc-600">
        <span>X Console © 2026. Built secure & offline first. Terminal authorization expires on session exit.</span>
      </footer>

    </div>
  );
}
