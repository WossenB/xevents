'use client';

import React, { useState, useEffect } from 'react';
import { dbClient, EventModel } from '@/lib/supabase';
import { seedMockDatabase } from '@/lib/seed';
import BookingModal from '@/components/BookingModal';
import {
  Sparkles,
  MapPin,
  Calendar,
  Music,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Users,
  Zap,
  Heart
} from 'lucide-react';

export default function Home() {
  const [activeEvent, setActiveEvent] = useState<EventModel | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Seed database state if needed on local storage client side
    seedMockDatabase();

    // 2. Fetch the published events sorted by session number
    dbClient.getPublishedEvents()
      .then((events) => {
        if (events && events.length > 0) {
          // Default to the newest published event
          setActiveEvent(events[0]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load published events', err);
        setLoading(false);
      });
  }, []);

  const handleBookingCompleted = () => {
    // Re-fetch or update counts if necessary
    console.log('Booking completed successfully!');
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-vivid-purple selection:text-white flex flex-col justify-between">

      {/* 1. HEADER / NAVIGATION */}
      <header className="sticky top-0 z-40 bg-black/75 backdrop-blur-md border-b border-zinc-900 px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-vivid-purple to-vivid-teal flex items-center justify-center font-bold font-mono text-black text-xl shadow-lg shadow-vivid-purple/25">
              X
            </div>
            <span className="font-sans font-extrabold text-lg tracking-wider bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              X EVENTS
            </span>
          </div>

          <nav className="flex items-center gap-6">
            <a href="#about" className="text-zinc-400 hover:text-white font-mono text-xs uppercase tracking-widest transition-all">
              About
            </a>
            <a
              href="/admin"
              className="px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-300 hover:text-white font-mono text-xs transition-all flex items-center gap-1"
            >
              <span>Admin Portal</span>
              <ArrowUpRight className="w-3 h-3 text-vivid-teal" />
            </a>
          </nav>
        </div>
      </header>

      {/* 2. HERO / MAIN CURRENT EVENT */}
      <main className="flex-1">
        <section className="relative px-6 py-12 md:py-24 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          {/* Neon Purple glow sphere backing */}
          <div className="absolute top-1/4 left-1/3 w-[350px] h-[350px] rounded-full bg-vivid-purple/15 blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2 pulse-glow-bg" />
          {/* Neon Teal glow sphere backing */}
          <div className="absolute bottom-1/4 right-1/4 w-[280px] h-[280px] rounded-full bg-vivid-teal/10 blur-[100px] pointer-events-none pulse-glow-bg" />

          {loading ? (
            <div className="lg:col-span-12 flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-12 h-12 rounded-full border-2 border-vivid-purple border-t-transparent animate-spin" />
              <span className="text-sm font-mono text-zinc-400">Loading Session Details...</span>
            </div>
          ) : activeEvent ? (
            <>
              {/* Event Main Content */}
              <div className="lg:col-span-7 space-y-6 md:space-y-8 z-10">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-vivid-purple/10 border border-vivid-purple/30 text-vivid-purple font-mono text-xs font-bold uppercase tracking-widest">
                    <Music className="w-3.5 h-3.5" />
                    <span>Session {activeEvent.session_number}</span>
                  </div>

                  <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight text-white font-sans uppercase">
                    {activeEvent.title}
                  </h1>

                  <p className="text-vivid-teal font-mono text-sm tracking-wider uppercase font-extrabold flex items-center gap-2 glow-teal">
                    <span>✦ {activeEvent.format} ✦</span>
                  </p>
                </div>

                <p className="text-zinc-400 text-base md:text-lg leading-relaxed max-w-xl font-sans">
                  {activeEvent.description}
                </p>

                {/* Lineup chip row */}
                <div className="space-y-3">
                  <span className="block text-xs font-mono text-zinc-500 uppercase tracking-widest font-semibold">Artist & Performer Lineup</span>
                  <div className="flex flex-wrap gap-2">
                    {activeEvent.performers && activeEvent.performers.map((artist, idx) => (
                      <span
                        key={idx}
                        className="px-3.5 py-1.5 rounded-full bg-zinc-950 border border-zinc-800/80 text-xs font-mono text-zinc-300 hover:text-white hover:border-vivid-purple/50 hover:bg-zinc-900 transition-all cursor-default"
                      >
                        {artist}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Detail Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-md bg-zinc-950/40 p-4 rounded-xl border border-zinc-900 backdrop-blur-sm">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-vivid-purple shrink-0" />
                    <div className="font-mono text-xs">
                      <span className="text-zinc-500 block uppercase tracking-wider">Date & Time</span>
                      <span className="text-white font-bold block">
                        {new Date(activeEvent.event_date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} @ 8:00 PM
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-vivid-teal shrink-0" />
                    <div className="font-mono text-xs">
                      <span className="text-zinc-500 block uppercase tracking-wider">Venue</span>
                      <span className="text-white font-bold block truncate">{activeEvent.venue}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Booking Call to Action Panel */}
              <div className="lg:col-span-5 z-10">
                <div className="p-8 rounded-2xl bg-zinc-950/80 border border-zinc-800/95 box-glow-purple flex flex-col space-y-6 relative overflow-hidden">

                  {/* Subtle design grid pattern overlay */}
                  <div className="absolute inset-0 bg-[radial-gradient(#1e1b4b_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

                  <div className="space-y-2 relative z-10">
                    <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest block">Event Ticket Access</span>
                    <h3 className="text-2xl font-bold tracking-tight text-white">Admittance Pass</h3>
                    <p className="text-zinc-400 text-xs leading-relaxed">Book a direct booking pass below. Note: Payment of <strong>$15 per person</strong> is processed on arrival at the gate.</p>
                  </div>

                  <div className="h-[1px] bg-zinc-800/70 relative z-10" />

                  <div className="space-y-3 relative z-10">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-zinc-500">Ticket Status</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-vivid-teal/15 text-vivid-teal border border-vivid-teal/30 uppercase font-bold text-[10px] tracking-widest">
                        OPEN
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-zinc-500">Min Age</span>
                      <span className="text-white font-semibold">18+ (ID Checked)</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-zinc-500">Curator</span>
                      <span className="text-white font-semibold">X Events Collective</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsBookingOpen(true)}
                    className="w-full py-4 px-6 rounded-xl bg-vivid-purple text-white font-mono text-sm font-extrabold uppercase tracking-widest hover:bg-vivid-purple/90 transition-all flex items-center justify-center gap-2 group shadow-lg shadow-vivid-purple/20 relative z-10"
                  >
                    <span>Book Pass Now</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>

                  <div className="text-center relative z-10">
                    <span className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">Strict Capacity. First-Come First-Served.</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="lg:col-span-12 text-center py-24 space-y-4">
              <h2 className="text-3xl font-extrabold font-mono text-zinc-600">NO ACTIVE EVENTS PUBLISHED</h2>
              <p className="text-zinc-400 text-sm">Please check back later or visit the admin portal to schedule next month&apos;s session.</p>
              <a
                href="/admin"
                className="inline-block px-6 py-2.5 bg-zinc-900 border border-zinc-800 hover:border-vivid-purple rounded-xl text-white font-mono text-xs uppercase"
              >
                Go to admin
              </a>
            </div>
          )}
        </section>

        {/* 3. ABOUT / BRAND MISSION SECTION */}
        <section id="about" className="bg-vivid-dark/70 border-t border-zinc-900 py-16 md:py-24 px-6 relative overflow-hidden">

          <div className="absolute top-1/2 left-1/4 w-[400px] h-[400px] rounded-full bg-vivid-teal/5 blur-[120px] pointer-events-none" />

          <div className="max-w-5xl mx-auto space-y-16 relative z-10">

            <div className="text-center space-y-3">
              <span className="text-xs font-mono text-vivid-purple tracking-widest uppercase font-extrabold">Brand Mission</span>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white uppercase">Why choose X Events?</h2>
              <div className="w-16 h-1 bg-gradient-to-r from-vivid-purple to-vivid-teal mx-auto mt-2" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">

              {/* Feature 1 */}
              <div className="space-y-4 p-6 rounded-2xl bg-black/40 border border-zinc-900 hover:border-vivid-purple/30 transition-all flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-vivid-purple/10 border border-vivid-purple/20 flex items-center justify-center text-vivid-purple">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white font-sans uppercase tracking-tight">Platform for the Undiscovered</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    We bypass institutional gatekeepers. Our stage is custom-designed for local raw visual artists, bedroom musicians, and street poets looking for their very first break.
                  </p>
                </div>
                <div className="pt-4 font-mono text-[10px] text-zinc-500 uppercase tracking-widest">01 / DISCOVERY</div>
              </div>

              {/* Feature 2 */}
              <div className="space-y-4 p-6 rounded-2xl bg-black/40 border border-zinc-900 hover:border-vivid-teal/30 transition-all flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-vivid-teal/10 border border-vivid-teal/20 flex items-center justify-center text-vivid-teal">
                    <Zap className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white font-sans uppercase tracking-tight">Every Month Fresh</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    No template experiences. Every single month we construct a completely different thematic visual lineup, physical venue transformation, and unique multi-medium artist pairings.
                  </p>
                </div>
                <div className="pt-4 font-mono text-[10px] text-zinc-500 uppercase tracking-widest">02 / FRESH SESSIONS</div>
              </div>

              {/* Feature 3 */}
              <div className="space-y-4 p-6 rounded-2xl bg-black/40 border border-zinc-900 hover:border-vivid-purple/30 transition-all flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-vivid-purple/10 border border-vivid-purple/20 flex items-center justify-center text-vivid-purple">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white font-sans uppercase tracking-tight">Connecting Mentors</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    We invite industry veterans, established underground pioneers, and seasoned curators to our sessions to mingle, review work, and construct lifelong creative support groups.
                  </p>
                </div>
                <div className="pt-4 font-mono text-[10px] text-zinc-500 uppercase tracking-widest">03 / REAL BRIDGES</div>
              </div>

            </div>

            {/* Directing to creative path callout */}
            <div className="p-8 rounded-2xl bg-gradient-to-r from-zinc-950 via-vivid-dark to-zinc-950 border border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-1 text-center md:text-left">
                <span className="text-xs font-mono text-vivid-teal uppercase font-bold tracking-wider block">Are you a local creator?</span>
                <p className="text-white font-sans font-semibold text-lg">We want to spotlight your words, beats, or canvas.</p>
                <p className="text-zinc-500 text-xs">Indicate your path when booking tickets to get connected with the collective.</p>
              </div>
              {activeEvent && (
                <button
                  onClick={() => setIsBookingOpen(true)}
                  className="px-6 py-3 rounded-xl bg-white text-black font-mono text-xs font-bold uppercase hover:bg-zinc-200 transition-all flex items-center gap-2"
                >
                  <span>Apply via Booking</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

          </div>
        </section>
      </main>

      {/* 4. FOOTER */}
      <footer className="border-t border-zinc-900 py-12 px-6 bg-black z-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 text-center md:text-left">

          <div className="space-y-2">
            <span className="font-extrabold tracking-wider text-sm text-zinc-300 font-sans block uppercase">X EVENTS COLLECTIVE</span>
            <p className="text-zinc-600 text-xs max-w-xs leading-relaxed">Dedicated to the fringe. Rebuilding the local scene from the basement up. Curated Monthly.</p>
          </div>

          {/* Socials handles & email */}
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 text-sm font-mono text-zinc-500">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-vivid-purple transition-colors flex items-center gap-1.5"
            >
              <span>Instagram: @x_events_underground</span>
            </a>

            <a
              href="https://tiktok.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-vivid-teal transition-colors flex items-center gap-1.5"
            >
              <span>TikTok: @x_events</span>
            </a>

            <div className="text-zinc-600 text-xs">
              <span>Contact: info@xevents.space</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-zinc-600 font-mono">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 text-vivid-purple animate-pulse" />
            <span>for local artists</span>
          </div>

        </div>
      </footer>

      {/* Booking Flow Modal Component Integration */}
      {activeEvent && (
        <BookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          event={activeEvent}
          onBookingComplete={handleBookingCompleted}
        />
      )}

    </div>
  );
}
