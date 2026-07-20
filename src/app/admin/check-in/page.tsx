'use client';

import React, { useState, useEffect } from 'react';
import { dbClient, TicketModel, BookingModel, EventModel } from '@/lib/supabase';
import {
  Camera,
  CheckCircle,
  Smartphone,
  ChevronLeft,
  PhoneCall,
  AlertCircle,
  QrCode
} from 'lucide-react';

export default function DoorCheckIn() {
  const [ticketSearchCode, setTicketSearchCode] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'qr' | 'manual'>('qr');

  // Scanned / Lookup Ticket details
  const [matchedTicket, setMatchedTicket] = useState<(TicketModel & { booking: BookingModel; event: EventModel }) | null>(null);
  const [searchedTicketsList, setSearchedTicketsList] = useState<Array<TicketModel & { booking: BookingModel; event: EventModel }>>([]);

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [liveCheckInCount, setLiveCheckInCount] = useState(0);
  const [totalTicketsCount, setTotalTicketsCount] = useState(0);

  useEffect(() => {
    fetchLiveStats();
  }, []);

  const fetchLiveStats = async () => {
    try {
      // Find all bookings and tickets for live progress tracker
      const allEvents = await dbClient.getEvents();
      if (allEvents.length > 0) {
        // Query against the latest event
        const activeEvent = allEvents.find(e => e.is_published) || allEvents[0];
        const eventTickets = await dbClient.getTicketsByEvent(activeEvent.id);

        const checkedIn = eventTickets.filter(t => t.checked_in).length;
        setLiveCheckInCount(checkedIn);
        setTotalTicketsCount(eventTickets.length);
      }
    } catch (e) {
      console.error('Failed to grab live door statistics', e);
    }
  };

  // Submit scan input (simulates QR code camera reader scan)
  const handleQRSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setMatchedTicket(null);

    const code = ticketSearchCode.trim();
    if (!code) return;

    try {
      const ticket = await dbClient.getTicketByCode(code);
      if (ticket) {
        setMatchedTicket(ticket);
        if (ticket.checked_in) {
          setStatusMessage({
            type: 'info',
            text: `⚠️ ALREADY CHECKED IN: This pass was validated on ${new Date(ticket.checked_in_at!).toLocaleTimeString()}.`
          });
        } else {
          setStatusMessage({
            type: 'success',
            text: `🎟️ MATCH FOUND: Verified order for ${ticket.booking.full_name} (${ticket.booking.ticket_quantity} pass${ticket.booking.ticket_quantity > 1 ? 'es' : ''}).`
          });
        }
      } else {
        setStatusMessage({
          type: 'error',
          text: '❌ INVALID PASS: No ticket found matching that code. Check alignment or lookup by phone.'
        });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Error searching database.' });
    }
  };

  // Trigger manual lookup by phone backup
  const handlePhoneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setSearchedTicketsList([]);

    const phone = phoneSearch.trim();
    if (!phone) return;

    try {
      const list = await dbClient.getTicketsByPhone(phone);
      if (list && list.length > 0) {
        setSearchedTicketsList(list);
        setStatusMessage({
          type: 'success',
          text: `Found ${list.length} matching order${list.length > 1 ? 's' : ''} under phone pattern.`
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: `❌ NO ORDER: No tickets found registered to that phone number.`
        });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Phone search error.' });
    }
  };

  // Check attendee in trigger
  const handleConfirmCheckIn = async (ticketId: string) => {
    try {
      await dbClient.checkInTicket(ticketId);
      setStatusMessage({
        type: 'success',
        text: '✅ CHECK-IN SUCCESSFUL! Access granted. Enjoy the show.'
      });

      // Update local states
      if (matchedTicket && matchedTicket.id === ticketId) {
        setMatchedTicket({
          ...matchedTicket,
          checked_in: true,
          checked_in_at: new Date().toISOString()
        });
      }

      setSearchedTicketsList(prev => prev.map(item => {
        if (item.id === ticketId) {
          return { ...item, checked_in: true, checked_in_at: new Date().toISOString() };
        }
        return item;
      }));

      fetchLiveStats();
    } catch {
      setStatusMessage({ type: 'error', text: 'Check-in transaction failed.' });
    }
  };

  return (
    <div className="min-h-screen bg-[#09090c] text-white flex flex-col justify-between max-w-md mx-auto border-x border-zinc-900 shadow-2xl">

      {/* Header with quick back action */}
      <header className="p-4 border-b border-zinc-900 bg-black/90 flex justify-between items-center sticky top-0 z-30">
        <a
          href="/admin"
          className="flex items-center gap-1 text-zinc-400 hover:text-white transition-colors text-xs font-mono"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Console</span>
        </a>

        <div className="text-center">
          <span className="text-[10px] font-mono text-vivid-teal uppercase tracking-widest block font-bold">X Events Door</span>
          <span className="text-xs font-mono font-bold text-white block">Digital Gatekeeping</span>
        </div>

        <div className="w-8 h-8 rounded bg-vivid-purple/10 flex items-center justify-center text-vivid-purple">
          <Smartphone className="w-4 h-4" />
        </div>
      </header>

      {/* Main scanning screen body */}
      <main className="flex-1 p-5 space-y-6 overflow-y-auto">

        {/* Live Counters Indicator */}
        <div className="p-4 rounded-xl bg-vivid-purple/5 border border-vivid-purple/15 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">Live Gate Attendance</span>
            <span className="text-lg font-bold font-mono text-white">
              {liveCheckInCount} / {totalTicketsCount || '--'} Passes
            </span>
          </div>
          <div className="h-2 w-24 bg-zinc-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-vivid-purple to-vivid-teal"
              style={{ width: `${totalTicketsCount ? (liveCheckInCount / totalTicketsCount) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-black border border-zinc-900 rounded-xl p-1 font-mono text-xs">
          <button
            onClick={() => { setActiveTab('qr'); setStatusMessage(null); setMatchedTicket(null); }}
            className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'qr' ? 'bg-zinc-900 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            <QrCode className="w-4 h-4 text-vivid-purple" />
            Scan QR Code
          </button>
          <button
            onClick={() => { setActiveTab('manual'); setStatusMessage(null); setSearchedTicketsList([]); }}
            className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${activeTab === 'manual' ? 'bg-zinc-900 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            <PhoneCall className="w-4 h-4 text-vivid-teal" />
            Phone Lookup
          </button>
        </div>

        {/* Message Status Area */}
        {statusMessage && (
          <div className={`p-4 rounded-xl text-xs font-mono border flex items-start gap-2.5 ${
            statusMessage.type === 'success' ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400' :
            statusMessage.type === 'error' ? 'bg-red-950/20 border-red-500/20 text-red-400' :
            'bg-zinc-900/60 border-zinc-800 text-amber-400'
          }`}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{statusMessage.text}</span>
          </div>
        )}

        {/* --- QR SCAN TAB --- */}
        {activeTab === 'qr' && (
          <div className="space-y-6">

            {/* Mock Camera Viewfinder */}
            <div className="relative aspect-square w-full max-w-[280px] mx-auto rounded-3xl overflow-hidden border border-zinc-800 bg-zinc-950/80 flex flex-col items-center justify-center text-center p-6 box-glow-purple">
              <div className="absolute inset-4 border-2 border-dashed border-vivid-purple/30 rounded-2xl pointer-events-none" />

              {/* Scan indicator animation bar */}
              <div className="absolute left-6 right-6 h-[2px] bg-vivid-teal animate-pulse" style={{ top: '50%' }} />

              <Camera className="w-12 h-12 text-zinc-700 mb-3 animate-pulse" />
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">CAMERA VIEWFINDER</span>
              <span className="text-xs text-zinc-400 font-mono mt-1">Ready to scan ticket QR code</span>
            </div>

            {/* Input Form to feed QR Code Code manually */}
            <form onSubmit={handleQRSubmit} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-2 text-center">Simulate / Type QR Pass Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. XEV-MOCK-291410"
                    value={ticketSearchCode}
                    onChange={(e) => setTicketSearchCode(e.target.value)}
                    className="flex-1 bg-black border border-zinc-800 focus:border-vivid-purple rounded-xl py-3 px-4 text-white text-xs outline-none select-all font-bold text-center uppercase placeholder:text-zinc-800"
                  />
                  <button
                    type="submit"
                    className="px-5 rounded-xl bg-vivid-purple hover:bg-vivid-purple/95 font-bold uppercase transition-all"
                  >
                    Scan
                  </button>
                </div>
                <span className="text-[9px] text-zinc-600 block mt-2 text-center">Simulate with code: <span className="text-vivid-purple select-all">XEV-SE4-M7891</span> (Morales)</span>
              </div>
            </form>

            {/* Matched Scan Ticket Details panel */}
            {matchedTicket && (
              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 space-y-4">
                <div className="border-b border-zinc-900 pb-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">Verified Match</span>
                  <h4 className="text-sm font-extrabold text-white uppercase">{matchedTicket.booking.full_name}</h4>
                  <span className="text-xs font-mono text-vivid-teal">{matchedTicket.booking.ticket_quantity} Passes reserved</span>
                </div>

                <div className="space-y-1 text-xs font-mono text-zinc-400">
                  <p>📅 Event: <span className="text-white">Session {matchedTicket.event.session_number} ({matchedTicket.event.format})</span></p>
                  <p>📍 Venue: <span className="text-white">{matchedTicket.event.venue}</span></p>
                  <p>📞 Phone: <span className="text-white">{matchedTicket.booking.phone}</span></p>
                  <p>💵 Payment: <span className="text-vivid-teal font-extrabold">${matchedTicket.booking.ticket_quantity * 15} due at gate</span></p>
                </div>

                {!matchedTicket.checked_in ? (
                  <button
                    onClick={() => handleConfirmCheckIn(matchedTicket.id)}
                    className="w-full py-3 rounded-xl bg-vivid-teal text-black font-mono text-xs font-bold uppercase tracking-wider hover:bg-vivid-teal/90 transition-all flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve Check-In Entry</span>
                  </button>
                ) : (
                  <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-center font-mono text-xs text-zinc-500">
                    Already checked in successfully.
                  </div>
                )}
              </div>
            )}

          </div>
        )}

        {/* --- MANUAL LOOKUP TAB --- */}
        {activeTab === 'manual' && (
          <div className="space-y-6">
            <form onSubmit={handlePhoneSearch} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-2">Search Registered Phone Number</label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 555-0199"
                    value={phoneSearch}
                    onChange={(e) => setPhoneSearch(e.target.value)}
                    className="flex-1 bg-black border border-zinc-800 focus:border-vivid-teal rounded-xl py-3 px-4 text-white text-xs outline-none select-all font-bold text-center"
                  />
                  <button
                    type="submit"
                    className="px-5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-vivid-teal hover:text-black transition-all"
                  >
                    Lookup
                  </button>
                </div>
                <span className="text-[9px] text-zinc-600 block mt-2 text-center">Try looking up: <span className="text-vivid-purple select-all">555-0144</span> (Stacy)</span>
              </div>
            </form>

            {/* Looked up results table list */}
            {searchedTicketsList.length > 0 && (
              <div className="space-y-3">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">Lookup Results ({searchedTicketsList.length})</span>

                {searchedTicketsList.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-4 rounded-xl bg-zinc-950 border border-zinc-900 space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-white font-extrabold text-xs block">{ticket.booking.full_name}</span>
                        <span className="text-[10px] font-mono text-zinc-500">{ticket.booking.ticket_quantity} Passes</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold ${ticket.checked_in ? 'bg-zinc-900 text-zinc-500' : 'bg-vivid-teal/10 text-vivid-teal'}`}>
                        {ticket.checked_in ? 'CHECKED IN' : 'CONFIRMED'}
                      </span>
                    </div>

                    <div className="font-mono text-[10px] text-zinc-400 space-y-0.5">
                      <p>Session: {ticket.event.session_number}</p>
                      <p>Due at door: <span className="text-vivid-teal">${ticket.booking.ticket_quantity * 15} USD</span></p>
                      <p>Ticket Code: {ticket.ticket_code}</p>
                    </div>

                    {!ticket.checked_in && (
                      <button
                        onClick={() => handleConfirmCheckIn(ticket.id)}
                        className="w-full py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-mono text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4 text-vivid-teal" />
                        <span>Confirm Check-In Entry</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Console mobile footer */}
      <footer className="p-4 border-t border-zinc-950 bg-black/50 text-center text-[9px] font-mono text-zinc-600">
        <span>Gate Controller 2.0 • Offline Sync Sandbox Enabled</span>
      </footer>

    </div>
  );
}
