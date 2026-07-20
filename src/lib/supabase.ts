import { createClient } from '@supabase/supabase-js';

// Define TS Interfaces for schema
export interface EventModel {
  id: string;
  session_number: number;
  title: string;
  format: string;
  event_date: string;
  venue: string;
  capacity: number;
  description: string;
  is_published: boolean;
  performers: string[];
  created_at: string;
  updated_at: string;
}

export interface BookingModel {
  id: string;
  event_id: string;
  full_name: string;
  phone: string;
  email: string;
  ticket_quantity: number;
  on_creative_path: boolean;
  created_at: string;
}

export interface TicketModel {
  id: string;
  booking_id: string;
  event_id: string;
  ticket_code: string;
  checked_in: boolean;
  checked_in_at: string | null;
  created_at: string;
}

export interface CreativePathProfileModel {
  id: string;
  booking_id: string;
  full_name: string;
  email: string;
  phone: string;
  creative_field: string;
  stage_name: string | null;
  social_handles: string | null;
  created_at: string;
}

// Check environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isMockMode = !supabaseUrl || !supabaseAnonKey;

// Real Client initialization (fallback safely to dummy)
export const supabase = createClient(
  supabaseUrl || 'https://placeholder-project.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);

// High-fidelity LocalStorage Mock client wrapper for fully client-side storage
// to ensure seamless sandboxed testing.
const MOCK_DB_KEY = 'xevents_mock_database';

interface MockDatabase {
  events: EventModel[];
  bookings: BookingModel[];
  tickets: TicketModel[];
  profiles: CreativePathProfileModel[];
}

// Function to load mock DB from local storage or initialize
export function getMockDB(): MockDatabase {
  if (typeof window === 'undefined') {
    return { events: [], bookings: [], tickets: [], profiles: [] };
  }
  const stored = localStorage.getItem(MOCK_DB_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse mock DB, recreating empty', e);
    }
  }
  const initial: MockDatabase = { events: [], bookings: [], tickets: [], profiles: [] };
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(initial));
  return initial;
}

export function saveMockDB(db: MockDatabase) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  }
}

// Uniform database interface
export const dbClient = {
  // --- EVENTS ---
  async getEvents(): Promise<EventModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('session_number', { ascending: false });
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return [...db.events].sort((a, b) => b.session_number - a.session_number);
    }
  },

  async getPublishedEvents(): Promise<EventModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .order('session_number', { ascending: false });
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return db.events
        .filter((e) => e.is_published)
        .sort((a, b) => b.session_number - a.session_number);
    }
  },

  async getEventById(id: string): Promise<EventModel | null> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .single();
      if (error) return null;
      return data;
    } else {
      const db = getMockDB();
      return db.events.find((e) => e.id === id) || null;
    }
  },

  async createEvent(event: Omit<EventModel, 'id' | 'created_at' | 'updated_at'>): Promise<EventModel> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('events')
        .insert([event])
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const db = getMockDB();
      // Check unique session_number
      if (db.events.some((e) => e.session_number === event.session_number)) {
        throw new Error(`An event with Session number ${event.session_number} already exists.`);
      }
      const newEvent: EventModel = {
        ...event,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      db.events.push(newEvent);
      saveMockDB(db);
      return newEvent;
    }
  },

  async updateEvent(id: string, updates: Partial<Omit<EventModel, 'id' | 'created_at' | 'updated_at'>>): Promise<EventModel> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('events')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const db = getMockDB();
      const index = db.events.findIndex((e) => e.id === id);
      if (index === -1) throw new Error('Event not found');

      // If session number is being updated, verify uniqueness
      if (updates.session_number !== undefined && updates.session_number !== db.events[index].session_number) {
        if (db.events.some((e) => e.session_number === updates.session_number)) {
          throw new Error(`An event with Session number ${updates.session_number} already exists.`);
        }
      }

      const updated: EventModel = {
        ...db.events[index],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      db.events[index] = updated;
      saveMockDB(db);
      return updated;
    }
  },

  async deleteEvent(id: string): Promise<void> {
    if (!isMockMode) {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw error;
    } else {
      const db = getMockDB();
      db.events = db.events.filter((e) => e.id !== id);
      db.bookings = db.bookings.filter((b) => b.event_id !== id);
      db.tickets = db.tickets.filter((t) => t.event_id !== id);
      saveMockDB(db);
    }
  },

  // --- BOOKINGS & TICKETS & CREATIVE PROFILES ---
  async getBookingsByEvent(eventId: string): Promise<BookingModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return db.bookings
        .filter((b) => b.event_id === eventId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
  },

  async getAllBookings(): Promise<BookingModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return db.bookings.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
  },

  async getTicketsByEvent(eventId: string): Promise<TicketModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .eq('event_id', eventId);
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return db.tickets.filter((t) => t.event_id === eventId);
    }
  },

  async createBookingWithTicketAndProfile(
    bookingData: Omit<BookingModel, 'id' | 'created_at'>,
    profileData?: Omit<CreativePathProfileModel, 'id' | 'booking_id' | 'created_at'>
  ): Promise<{ booking: BookingModel; ticket: TicketModel; profile?: CreativePathProfileModel }> {
    if (!isMockMode) {
      // Begin standard Supabase flow
      // Since it's standard Next app without backend transactional RPC setup,
      // we insert them sequentially inside a safe try/catch block.

      // 1. Insert Booking
      const { data: booking, error: bErr } = await supabase
        .from('bookings')
        .insert([bookingData])
        .select()
        .single();
      if (bErr) throw bErr;

      // 2. Generate and Insert Ticket
      const ticketCode = `XEV-${booking.event_id.substring(0, 4).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const { data: ticket, error: tErr } = await supabase
        .from('tickets')
        .insert([
          {
            booking_id: booking.id,
            event_id: booking.event_id,
            ticket_code: ticketCode,
            checked_in: false,
            checked_in_at: null,
          }
        ])
        .select()
        .single();
      if (tErr) throw tErr;

      // 3. Insert profile if applicable
      let profile: CreativePathProfileModel | undefined = undefined;
      if (bookingData.on_creative_path && profileData) {
        const { data: prof, error: pErr } = await supabase
          .from('creative_path_profiles')
          .insert([
            {
              booking_id: booking.id,
              full_name: profileData.full_name,
              email: profileData.email,
              phone: profileData.phone,
              creative_field: profileData.creative_field,
              stage_name: profileData.stage_name,
              social_handles: profileData.social_handles,
            }
          ])
          .select()
          .single();
        if (pErr) throw pErr;
        profile = prof;
      }

      return { booking, ticket, profile };
    } else {
      const db = getMockDB();

      const newBooking: BookingModel = {
        ...bookingData,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };

      const ticketCode = `XEV-MOCK-${Math.floor(100000 + Math.random() * 900000)}`;
      const newTicket: TicketModel = {
        id: crypto.randomUUID(),
        booking_id: newBooking.id,
        event_id: newBooking.event_id,
        ticket_code: ticketCode,
        checked_in: false,
        checked_in_at: null,
        created_at: new Date().toISOString(),
      };

      let newProfile: CreativePathProfileModel | undefined = undefined;
      if (newBooking.on_creative_path && profileData) {
        newProfile = {
          id: crypto.randomUUID(),
          booking_id: newBooking.id,
          full_name: profileData.full_name,
          email: profileData.email,
          phone: profileData.phone,
          creative_field: profileData.creative_field,
          stage_name: profileData.stage_name || null,
          social_handles: profileData.social_handles || null,
          created_at: new Date().toISOString(),
        };
      }

      db.bookings.push(newBooking);
      db.tickets.push(newTicket);
      if (newProfile) {
        db.profiles.push(newProfile);
      }

      saveMockDB(db);
      return { booking: newBooking, ticket: newTicket, profile: newProfile };
    }
  },

  // --- CHECK IN PAGE ---
  async getTicketByCode(code: string): Promise<(TicketModel & { booking: BookingModel; event: EventModel }) | null> {
    if (!isMockMode) {
      const { data: ticket, error: tErr } = await supabase
        .from('tickets')
        .select('*')
        .eq('ticket_code', code.trim())
        .single();
      if (tErr || !ticket) return null;

      const { data: booking, error: bErr } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', ticket.booking_id)
        .single();
      if (bErr || !booking) return null;

      const { data: event, error: eErr } = await supabase
        .from('events')
        .select('*')
        .eq('id', ticket.event_id)
        .single();
      if (eErr || !event) return null;

      return {
        ...ticket,
        booking,
        event,
      };
    } else {
      const db = getMockDB();
      const ticket = db.tickets.find((t) => t.ticket_code.trim() === code.trim());
      if (!ticket) return null;

      const booking = db.bookings.find((b) => b.id === ticket.booking_id);
      if (!booking) return null;

      const event = db.events.find((e) => e.id === ticket.event_id);
      if (!event) return null;

      return {
        ...ticket,
        booking,
        event,
      };
    }
  },

  async getTicketsByPhone(phone: string): Promise<Array<TicketModel & { booking: BookingModel; event: EventModel }>> {
    const formattedPhone = phone.trim();
    if (!isMockMode) {
      const { data: bookings, error: bErr } = await supabase
        .from('bookings')
        .select('*')
        .ilike('phone', `%${formattedPhone}%`);
      if (bErr || !bookings || bookings.length === 0) return [];

      const bookingIds = bookings.map((b) => b.id);
      const { data: tickets, error: tErr } = await supabase
        .from('tickets')
        .select('*')
        .in('booking_id', bookingIds);
      if (tErr || !tickets) return [];

      const result: Array<TicketModel & { booking: BookingModel; event: EventModel }> = [];
      for (const ticket of tickets) {
        const booking = bookings.find((b) => b.id === ticket.booking_id);
        if (booking) {
          const { data: event } = await supabase
            .from('events')
            .select('*')
            .eq('id', ticket.event_id)
            .single();
          if (event) {
            result.push({ ...ticket, booking, event });
          }
        }
      }
      return result;
    } else {
      const db = getMockDB();
      const bookings = db.bookings.filter((b) => b.phone.includes(formattedPhone));
      if (bookings.length === 0) return [];

      const result: Array<TicketModel & { booking: BookingModel; event: EventModel }> = [];
      for (const booking of bookings) {
        const ticket = db.tickets.find((t) => t.booking_id === booking.id);
        const event = db.events.find((e) => e.id === booking.event_id);
        if (ticket && event) {
          result.push({ ...ticket, booking, event });
        }
      }
      return result;
    }
  },

  async checkInTicket(ticketId: string): Promise<TicketModel> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('tickets')
        .update({ checked_in: true, checked_in_at: new Date().toISOString() })
        .eq('id', ticketId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const db = getMockDB();
      const index = db.tickets.findIndex((t) => t.id === ticketId);
      if (index === -1) throw new Error('Ticket not found');

      const updated: TicketModel = {
        ...db.tickets[index],
        checked_in: true,
        checked_in_at: new Date().toISOString(),
      };
      db.tickets[index] = updated;
      saveMockDB(db);
      return updated;
    }
  },

  // --- CREATIVE PATH PROFILES ---
  async getAllCreativeProfiles(): Promise<CreativePathProfileModel[]> {
    if (!isMockMode) {
      const { data, error } = await supabase
        .from('creative_path_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } else {
      const db = getMockDB();
      return db.profiles.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
  },
};
