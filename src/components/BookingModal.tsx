'use client';

import React, { useState, useEffect, useRef } from 'react';
import { dbClient, EventModel, TicketModel, BookingModel } from '@/lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import { X, Sparkles, User, Mail, Phone, Compass, Check, ArrowRight, ArrowLeft, Users, Download } from 'lucide-react';
import confetti from 'canvas-confetti';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventModel;
  onBookingComplete?: () => void;
}

export default function BookingModal({ isOpen, onClose, event, onBookingComplete }: BookingModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [onCreativePath, setOnCreativePath] = useState<boolean | null>(null);

  // Creative Path specific
  const [creativeField, setCreativeField] = useState('');
  const [stageName, setStageName] = useState('');
  const [socialHandles, setSocialHandles] = useState('');

  // Ticket fields
  const [quantity, setQuantity] = useState(1);
  const [existingBookingsCount, setExistingBookingsCount] = useState(0);

  // Generated Ticket Results
  const [generatedTicket, setGeneratedTicket] = useState<TicketModel | null>(null);
  const [generatedBooking, setGeneratedBooking] = useState<BookingModel | null>(null);

  const ticketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      // Fetch bookings for this event to check current seat counts
      dbClient.getBookingsByEvent(event.id).then((bList) => {
        const totalSold = bList.reduce((acc, b) => acc + b.ticket_quantity, 0);
        setExistingBookingsCount(totalSold);
      }).catch(err => console.error(err));

      // Reset Modal values
      setStep(1);
      setFullName('');
      setEmail('');
      setPhone('');
      setOnCreativePath(null);
      setCreativeField('');
      setStageName('');
      setSocialHandles('');
      setQuantity(1);
      setGeneratedTicket(null);
      setGeneratedBooking(null);
      setError(null);
    }
  }, [isOpen, event]);

  if (!isOpen) return null;

  // Calculate ticket availability state
  const totalCapacity = event.capacity || 100;
  const remaining = totalCapacity - existingBookingsCount;

  let statusText = 'Open';
  let statusColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';

  if (remaining <= 0) {
    statusText = 'Sold out';
    statusColor = 'bg-red-500/10 text-red-400 border-red-500/30';
  } else if (remaining <= 15) {
    statusText = 'Limited';
    statusColor = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
  }

  const handleNextStep = () => {
    setError(null);
    if (step === 1) {
      if (!fullName.trim()) return setError('Please enter your full name.');
      if (!email.trim() || !email.includes('@')) return setError('Please enter a valid email address.');
      if (!phone.trim()) return setError('Please enter your phone number.');
      if (onCreativePath === null) return setError('Please let us know if you are on a creative path.');

      if (onCreativePath) {
        if (!creativeField.trim()) return setError('Please tell us about your creative career or field.');
        if (!socialHandles.trim()) return setError('Please provide your social handles so we can connect.');
      }
      setStep(2);
    }
  };

  const handleBookTickets = async () => {
    if (remaining <= 0) {
      return setError('We apologize, but this session is fully booked.');
    }

    setLoading(true);
    setError(null);

    try {
      const bookingPayload = {
        event_id: event.id,
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        ticket_quantity: quantity,
        on_creative_path: !!onCreativePath
      };

      const profilePayload = onCreativePath ? {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        creative_field: creativeField.trim(),
        stage_name: stageName.trim() || null,
        social_handles: socialHandles.trim() || null
      } : undefined;

      const result = await dbClient.createBookingWithTicketAndProfile(bookingPayload, profilePayload);

      setGeneratedBooking(result.booking);
      setGeneratedTicket(result.ticket);
      setStep(3);

      // Fun micro-interactions
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#14b8a6', '#ffffff']
      });

      if (onBookingComplete) {
        onBookingComplete();
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Something went wrong. Please check your inputs and try again.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTicket = () => {
    if (typeof window === 'undefined') return;
    alert("Ticket confirmed! Payment is collected at the door. Please take a screenshot of your ticket card with the QR code below.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-vivid-dark border border-zinc-800 box-glow-purple flex flex-col max-h-[90vh]">

        {/* Header decoration */}
        <div className="h-1.5 w-full bg-gradient-to-r from-vivid-purple via-vivid-teal to-vivid-purple" />

        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white transition-colors hover:bg-zinc-900 rounded-full"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Dynamic Step Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">

          {/* Booking Progress Tracker */}
          {step < 3 && (
            <div className="flex items-center gap-2 mb-8">
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono font-semibold ${step === 1 ? 'bg-vivid-purple/20 text-vivid-purple border border-vivid-purple/30' : 'bg-zinc-800 text-zinc-500'}`}>01 CONTACT</span>
              <div className="flex-1 h-[1px] bg-zinc-800" />
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono font-semibold ${step === 2 ? 'bg-vivid-purple/20 text-vivid-purple border border-vivid-purple/30' : 'bg-zinc-800 text-zinc-500'}`}>02 TICKETS</span>
              <div className="flex-1 h-[1px] bg-zinc-800" />
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-semibold bg-zinc-800 text-zinc-500">03 TICKET CODE</span>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-sm font-mono flex items-start gap-2">
              <span className="shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-mono tracking-wider uppercase text-vivid-purple mb-1 block">Step 1 of 2</span>
                <h3 className="text-2xl font-bold font-sans tracking-tight text-white flex items-center gap-2">
                  <span>Secure Your Spot</span>
                  <Sparkles className="w-5 h-5 text-vivid-teal animate-pulse" />
                </h3>
                <p className="text-zinc-400 text-sm mt-1">Provide your entry credentials. We hold your ticket at the door.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Miles Morales"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
                      <input
                        type="email"
                        required
                        placeholder="miles@brooklyn.art"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
                      <input
                        type="tel"
                        required
                        placeholder="555-0199"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 pl-10 pr-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-zinc-800/60 pt-4">
                  <span className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Are you on a creative path?</span>
                  <p className="text-zinc-500 text-xs mb-3">We build a persistent directory of local musicians, poets, and visual artists for future booking and features.</p>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setOnCreativePath(true)}
                      className={`flex-1 py-3 px-4 rounded-xl border font-mono text-sm font-semibold transition-all flex items-center justify-center gap-2 ${onCreativePath === true ? 'bg-vivid-purple/20 border-vivid-purple text-white shadow-lg shadow-vivid-purple/10' : 'bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}
                    >
                      <Check className={`w-4 h-4 ${onCreativePath === true ? 'opacity-100 text-vivid-teal' : 'opacity-0'}`} />
                      Yes, I am
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnCreativePath(false)}
                      className={`flex-1 py-3 px-4 rounded-xl border font-mono text-sm font-semibold transition-all flex items-center justify-center gap-2 ${onCreativePath === false ? 'bg-zinc-800/40 border-zinc-700 text-white' : 'bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}
                    >
                      No, just a supporter
                    </button>
                  </div>
                </div>

                {onCreativePath === true && (
                  <div className="space-y-4 pt-4 border-t border-zinc-800/40 animate-fadeIn">
                    <div className="p-3.5 rounded-lg bg-vivid-purple/5 border border-vivid-purple/20 text-xs text-vivid-purple/90 font-mono flex gap-2">
                      <Compass className="w-4 h-4 text-vivid-teal shrink-0 mt-0.5" />
                      <span>Welcome, creator. Adding your details unlocks spotlight features and priority booking for future local stages!</span>
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">What is your creative career / field? *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Spoken Word Poet / Neon Glass Sculptor"
                        value={creativeField}
                        onChange={(e) => setCreativeField(e.target.value)}
                        className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 px-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Stage Name / Alias <span className="text-zinc-600">(Optional)</span></label>
                        <input
                          type="text"
                          placeholder="e.g. Shadow-Spider"
                          value={stageName}
                          onChange={(e) => setStageName(e.target.value)}
                          className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 px-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-zinc-400 uppercase tracking-wider mb-2">Social Handles *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. @miles_art / tiktok: gwen_drums"
                          value={socialHandles}
                          onChange={(e) => setSocialHandles(e.target.value)}
                          className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-vivid-purple rounded-xl py-2.5 px-4 text-white text-sm outline-none transition-all placeholder:text-zinc-600 focus:ring-1 focus:ring-vivid-purple"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full py-3.5 px-6 rounded-xl bg-vivid-purple text-white font-mono text-sm font-bold uppercase tracking-wider hover:bg-vivid-purple/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-vivid-purple/20 group"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-mono tracking-wider uppercase text-vivid-purple mb-1 block">Step 2 of 2</span>
                <h3 className="text-2xl font-bold font-sans tracking-tight text-white">How many tickets?</h3>
                <p className="text-zinc-400 text-sm mt-1">Payments are collected at the door. Select up to 6 spaces.</p>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-3 p-4 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="flex-1">
                  <span className="text-xs font-mono text-zinc-500 uppercase tracking-wider block mb-0.5">Seat Availability</span>
                  <span className="text-white text-sm font-semibold">{event.title}</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold tracking-widest uppercase border ${statusColor}`}>
                  {statusText}
                </span>
              </div>

              {/* Stepper Selector */}
              <div className="py-6 flex flex-col items-center justify-center rounded-2xl bg-zinc-950/40 border border-zinc-800/55">
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-4">Ticket Quantity</span>
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="w-12 h-12 rounded-full border border-zinc-700 bg-zinc-900 flex items-center justify-center text-xl text-white font-bold hover:border-vivid-purple disabled:opacity-30 disabled:border-zinc-800 transition-all"
                  >
                    -
                  </button>
                  <span className="text-5xl font-mono font-bold text-white tracking-tight w-16 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(6, quantity + 1))}
                    disabled={quantity >= 6 || remaining <= quantity}
                    className="w-12 h-12 rounded-full border border-zinc-700 bg-zinc-900 flex items-center justify-center text-xl text-white font-bold hover:border-vivid-purple disabled:opacity-30 disabled:border-zinc-800 transition-all"
                  >
                    +
                  </button>
                </div>
                {quantity === 6 && (
                  <span className="text-xs text-vivid-purple mt-3 font-mono">Maximum of 6 tickets per order.</span>
                )}
                {remaining <= quantity && remaining > 0 && (
                  <span className="text-xs text-amber-500 mt-3 font-mono">Only {remaining} remaining tickets available!</span>
                )}
              </div>

              {/* Summary Details */}
              <div className="p-4 rounded-xl bg-vivid-purple/5 border border-vivid-purple/10 space-y-2.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Event:</span>
                  <span className="text-white font-semibold">Session {event.session_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Format:</span>
                  <span className="text-white">{event.format}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Price at door:</span>
                  <span className="text-vivid-teal font-bold">$15 per person</span>
                </div>
                <div className="h-[1px] bg-zinc-800 my-2" />
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400 font-bold">Total Due at Door:</span>
                  <span className="text-white font-bold">${15 * quantity} USD</span>
                </div>
              </div>

              {/* Footer Controls */}
              <div className="flex gap-4 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-3.5 rounded-xl border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-all flex items-center gap-2 font-mono text-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleBookTickets}
                  disabled={loading || remaining <= 0}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-gradient-to-r from-vivid-purple to-vivid-teal text-white font-mono text-sm font-bold uppercase tracking-wider hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40"
                >
                  {loading ? 'Creating Spot...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && generatedTicket && generatedBooking && (
            <div className="space-y-6 py-2 animate-fadeIn">
              <div className="text-center space-y-1">
                <div className="inline-flex p-3 rounded-full bg-vivid-teal/15 border border-vivid-teal/30 text-vivid-teal mb-3 animate-bounce">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white font-sans">You are Confirmed!</h3>
                <p className="text-zinc-400 text-sm">Your digital ticket has been generated below.</p>
              </div>

              {/* Digital Ticket Card with watermark */}
              <div
                ref={ticketRef}
                className="relative overflow-hidden rounded-2xl bg-zinc-950 border border-zinc-800/80 p-6 flex flex-col items-center text-center space-y-5 scanline-effect"
              >
                {/* Vintage Watermark Stamp */}
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.06] select-none pointer-events-none transform -rotate-12">
                  <span className="text-white font-sans text-9xl font-extrabold tracking-widest leading-none">X EVENTS</span>
                </div>

                {/* Ticket Header */}
                <div className="w-full flex justify-between items-center border-b border-zinc-800/60 pb-3 font-mono text-xs z-10">
                  <span className="text-vivid-purple font-bold tracking-widest uppercase">X EVENTS PASS</span>
                  <span className="text-zinc-500">SESSION {event.session_number}</span>
                </div>

                {/* Event Name */}
                <div className="z-10">
                  <span className="text-xs uppercase tracking-wider font-mono text-zinc-500">{event.format}</span>
                  <h4 className="text-lg font-extrabold font-sans text-white mt-0.5">{event.title}</h4>
                </div>

                {/* QR Code Container */}
                <div className="relative p-4 bg-white rounded-xl shadow-xl z-10">
                  <QRCodeSVG
                    value={generatedTicket.ticket_code}
                    size={140}
                    level="H"
                    fgColor="#000000"
                    bgColor="#ffffff"
                  />
                </div>

                {/* Code & Buyer Details */}
                <div className="w-full space-y-3 z-10">
                  <div className="font-mono text-center">
                    <span className="text-[10px] text-zinc-500 tracking-widest block uppercase">Scan this QR code at the venue:</span>
                    <span className="text-sm text-vivid-teal font-extrabold tracking-widest select-all">{generatedTicket.ticket_code}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-zinc-800/50 pt-3 text-left font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-500 block uppercase">Attendee</span>
                      <span className="text-white font-semibold truncate block">{generatedBooking.full_name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block uppercase">Quantity</span>
                      <span className="text-white font-semibold flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-vivid-purple" />
                        {generatedBooking.ticket_quantity} Pass{generatedBooking.ticket_quantity > 1 ? 'es' : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block uppercase">Date & Time</span>
                      <span className="text-white font-semibold block text-[11px]">
                        {new Date(event.event_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} @ 8:00 PM
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block uppercase">Location</span>
                      <span className="text-white font-semibold block truncate text-[11px]">{event.venue}</span>
                    </div>
                  </div>
                </div>

                {/* Ticket stamp footer accent */}
                <div className="w-full border-t border-dashed border-zinc-800 pt-3 font-mono text-[9px] text-zinc-600 z-10 uppercase tracking-widest flex justify-between">
                  <span>Pay at Door</span>
                  <span>Non-Transferable</span>
                </div>
              </div>

              {/* Informational warning */}
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-400 space-y-1">
                <p className="font-bold">⚠️ IMPORTANT DOOR INFORMATION:</p>
                <p>This event series runs entirely offline. Present this pass at the door of <strong>{event.venue}</strong> to gain entry and complete payment ($15/ticket).</p>
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadTicket}
                  className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-mono text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-vivid-purple" />
                  <span>Download / Screenshot</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-xl bg-vivid-purple hover:bg-vivid-purple/95 text-white font-mono text-xs font-bold uppercase tracking-wider transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
