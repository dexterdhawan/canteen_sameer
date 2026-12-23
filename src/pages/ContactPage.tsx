import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { CAMPUS_INFO } from '../data/campusData';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { submitContactInquiry } from '../lib/firestoreService';
import { BLUEPRINT_LIMITS } from '../types';

export function ContactPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.displayName && !name) setName(profile.displayName);
    if (user?.email && !email) setEmail(user.email);
  }, [profile, user, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await submitContactInquiry({ name, email, subject, message });
      setSubmitted(true);
      setSubject('');
      setMessage('');
      showToast('Your message has been sent to the canteen desk.', 'success');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : getFriendlyFirestoreError(error),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-12">
      <header className="space-y-2.5 max-w-2xl">
        <p className="text-xs font-medium text-[#B8502F]">Contact Us</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#261C15]">
          Reach the canteen desk
        </h1>
        <p className="text-base text-[#6B5B4E] leading-relaxed">
          Have feedback on today&apos;s menu, a department bulk-tea request, or an issue with a
          pickup token? Send a message directly to the canteen administration.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Campus Details */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-[#FFFDF9] border border-[#E5DACD] rounded-2xl p-7 space-y-6">
            <div className="flex items-start gap-3.5">
              <MapPin className="w-5 h-5 text-[#B8502F] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <h2 className="font-semibold text-[#261C15]">Campus Location</h2>
                <p className="text-[#6B5B4E] leading-relaxed">
                  {CAMPUS_INFO.university}
                  <br />
                  {CAMPUS_INFO.addressLine1}
                  <br />
                  {CAMPUS_INFO.addressLine2}
                  <br />
                  {CAMPUS_INFO.regionPin}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E5DACD]">
              <Clock className="w-5 h-5 text-[#B8502F] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <h2 className="font-semibold text-[#261C15]">Service Hours</h2>
                <p className="text-[#6B5B4E]">{CAMPUS_INFO.hoursWeekday}</p>
                <p className="text-[#6B5B4E]">{CAMPUS_INFO.hoursSunday}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E5DACD]">
              <Phone className="w-5 h-5 text-[#B8502F] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <h2 className="font-semibold text-[#261C15]">Counter Helpline</h2>
                <p className="text-[#6B5B4E] tabular-nums">{CAMPUS_INFO.phone}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E5DACD]">
              <Mail className="w-5 h-5 text-[#B8502F] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <h2 className="font-semibold text-[#261C15]">Email</h2>
                <p className="text-[#6B5B4E] break-all">{CAMPUS_INFO.email}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Inquiry Form */}
        <section className="lg:col-span-7 bg-[#FFFDF9] border border-[#E5DACD] rounded-2xl p-7 sm:p-9">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#2F6F4E]/10 text-[#2F6F4E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                Message received
              </h2>
              <p className="text-sm text-[#6B5B4E] max-w-sm mx-auto leading-relaxed">
                Thank you for writing to SSU Canteen. Our administrator will review your inquiry
                in the dashboard shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 text-sm font-medium border border-[#E5DACD] bg-[#FAF6F0] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#261C15]">
                Send an inquiry
              </h2>

              {errorMsg && (
                <div className="px-4 py-3 text-sm text-[#B33A3A] bg-[#B33A3A]/5 border border-[#B33A3A]/25 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#261C15]">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.displayName.max}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#261C15]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={BLUEPRINT_LIMITS.email.max}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.edu"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-subject" className="block text-xs font-medium text-[#261C15]">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.inquirySubject.max}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Menu suggestion, event catering, or order feedback"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="block text-xs font-medium text-[#261C15]">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  maxLength={BLUEPRINT_LIMITS.inquiryMessage.max}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details so the canteen team can help quickly..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                />
                <p className="text-[11px] text-[#6B5B4E] text-right tabular-nums">
                  {message.length}/{BLUEPRINT_LIMITS.inquiryMessage.max}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
