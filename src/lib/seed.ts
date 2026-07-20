import { getMockDB, saveMockDB, EventModel } from './supabase';

const DEFAULT_EVENT_ID = '90d45366-0683-4a37-bcf4-6a01d6706e22';

export const initialSeedEvent: EventModel = {
  id: DEFAULT_EVENT_ID,
  session_number: 4,
  title: "Underground Echoes & Living Canvas",
  format: "Poetry Night + Art Exhibition",
  event_date: "2026-08-14T20:00:00.000Z",
  venue: "The Boiler Room, Sector 9",
  capacity: 85,
  description: "Join us for the fourth iteration of X Events: an intimate, candlelit merge of raw underground words and interactive art showcases. Providing a stage for city's finest undiscovered voices and visual masterminds.",
  is_published: true,
  performers: ["Sarah Vance (Poet)", "Leon K. (Sculptures)", "Zarah Al-Jamil (Spoken Word)", "DJ Null Vector (Ambient Set)"],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

export function seedMockDatabase() {
  if (typeof window === 'undefined') return;

  const db = getMockDB();

  // Seed initial event if no events exist
  if (db.events.length === 0) {
    db.events.push(initialSeedEvent);

    // Create a couple of mock bookings to populate booking overview + checkin simulation out of the box
    const mockBookingId1 = '3679c670-ef13-44eb-b0eb-11fc19bc8f42';
    const mockBookingId2 = '8fb32e6f-7033-41bb-a798-28ff73bb22f8';

    db.bookings.push({
      id: mockBookingId1,
      event_id: DEFAULT_EVENT_ID,
      full_name: 'Miles Morales',
      phone: '555-0199',
      email: 'miles@ Brooklyn.art',
      ticket_quantity: 2,
      on_creative_path: true,
      created_at: new Date(Date.now() - 3600000 * 24).toISOString() // 1 day ago
    });

    db.bookings.push({
      id: mockBookingId2,
      event_id: DEFAULT_EVENT_ID,
      full_name: 'Gwen Stacy',
      phone: '555-0144',
      email: 'gwen.stacy@drummer.io',
      ticket_quantity: 1,
      on_creative_path: true,
      created_at: new Date(Date.now() - 3600000 * 12).toISOString() // 12 hours ago
    });

    // Add tickets
    db.tickets.push({
      id: 'ticket-1',
      booking_id: mockBookingId1,
      event_id: DEFAULT_EVENT_ID,
      ticket_code: 'XEV-SE4-M7891',
      checked_in: false,
      checked_in_at: null,
      created_at: new Date(Date.now() - 3600000 * 24).toISOString()
    });

    db.tickets.push({
      id: 'ticket-2',
      booking_id: mockBookingId2,
      event_id: DEFAULT_EVENT_ID,
      ticket_code: 'XEV-SE4-G1234',
      checked_in: true,
      checked_in_at: new Date(Date.now() - 3600000 * 1).toISOString(),
      created_at: new Date(Date.now() - 3600000 * 12).toISOString()
    });

    // Add creative path profiles
    db.profiles.push({
      id: 'profile-1',
      booking_id: mockBookingId1,
      full_name: 'Miles Morales',
      email: 'miles@ Brooklyn.art',
      phone: '555-0199',
      creative_field: 'Visual Arts & Graffiti Painting',
      stage_name: 'Shadow-Spider',
      social_handles: '@miles_art',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString()
    });

    db.profiles.push({
      id: 'profile-2',
      booking_id: mockBookingId2,
      full_name: 'Gwen Stacy',
      email: 'gwen.stacy@drummer.io',
      phone: '555-0144',
      creative_field: 'Music (Drummer & Synth Punk)',
      stage_name: 'Ghost-Beat',
      social_handles: '@gwen_drums',
      created_at: new Date(Date.now() - 3600000 * 12).toISOString()
    });

    saveMockDB(db);
    console.log('Mock database seeded successfully with "Session 4"');
  }
}
