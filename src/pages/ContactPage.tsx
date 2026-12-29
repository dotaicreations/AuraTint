import React, { useState } from 'react';
import { Mail, Phone, Clock, Send, CheckCircle2 } from 'lucide-react';
import { PageRoute } from '../types';
import { SOCIAL_LINKS } from '../data/siteData';

interface ContactPageProps {
  onNavigate: (route: PageRoute) => void;
}

export const ContactPage: React.FC<ContactPageProps> = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    comment: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'contact',
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          message: form.comment.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || 'Unable to send your message. Please try again.');
        return;
      }
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', comment: '' });
    } catch {
      setSubmitError('Network error while sending your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-[80vh] py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="font-heading text-4xl sm:text-5xl font-bold uppercase tracking-tight text-neutral-900 mb-3">
            Contact
          </h1>
          <p className="text-neutral-600 text-sm sm:text-base max-w-lg mx-auto">
            Have a question about the AuraTint™ Smart Window Tint or your recent order? Reach out and we'll reply promptly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <div className="p-6 bg-neutral-50 rounded-lg border border-neutral-200 text-center space-y-2">
            <Mail className="w-6 h-6 text-[#b20000] mx-auto" />
            <h3 className="font-heading font-bold uppercase text-sm text-neutral-900">Email Support</h3>
            <p className="text-xs text-neutral-600 font-medium">support@auratintco.com</p>
            <p className="text-[11px] text-neutral-400">Response within 24 hours</p>
          </div>

          <div className="p-6 bg-neutral-50 rounded-lg border border-neutral-200 text-center space-y-2">
            <Clock className="w-6 h-6 text-[#b20000] mx-auto" />
            <h3 className="font-heading font-bold uppercase text-sm text-neutral-900">Working Hours</h3>
            <p className="text-xs text-neutral-600 font-medium">Monday – Friday</p>
            <p className="text-[11px] text-neutral-400">9:00 AM – 6:00 PM EST</p>
          </div>

          <div className="p-6 bg-neutral-50 rounded-lg border border-neutral-200 text-center space-y-2">
            <Phone className="w-6 h-6 text-[#b20000] mx-auto" />
            <h3 className="font-heading font-bold uppercase text-sm text-neutral-900">Warranty Support</h3>
            <p className="text-xs text-neutral-600 font-medium">12-Month Coverage</p>
            <p className="text-[11px] text-neutral-400">Hassle-free replacements</p>
          </div>
        </div>

        {/* Contact Form Container */}
        <div className="bg-white p-8 rounded-lg border border-neutral-200 shadow-xs max-w-2xl mx-auto">
          {submitted ? (
            <div className="text-center py-12 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900">
                Message Sent Successfully!
              </h3>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                Thank you for contacting AuraTint. Your message has been sent to auratint.com@gmail.com and our support team will email you back shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 px-6 py-2.5 bg-neutral-900 text-white text-xs font-semibold uppercase tracking-wider rounded-sm hover:bg-black transition-colors"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="font-heading text-xl font-bold uppercase text-neutral-900 border-b border-neutral-100 pb-3">
                Contact Form
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase text-neutral-700 mb-1.5">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your Name"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase text-neutral-700 mb-1.5">
                    Email <span className="text-[#b20000]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold uppercase text-neutral-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black transition-colors"
                />
              </div>

              <div>
                <label htmlFor="contact-comment" className="block text-xs font-semibold uppercase text-neutral-700 mb-1.5">
                  Comment <span className="text-[#b20000]">*</span>
                </label>
                <textarea
                  id="contact-comment"
                  rows={5}
                  required
                  value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  placeholder="How can we help with your smart tint order or questions?"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black transition-colors"
                />
              </div>

              {submitError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                id="contact-form-submit-btn"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Sending...' : 'Send'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Social Media Footer */}
        <div className="mt-12 pt-8 border-t border-neutral-200 max-w-2xl mx-auto text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-4">
            Follow AuraTint
          </p>
          <div className="flex items-center justify-center gap-4">
            <a
              id="contact-social-facebook"
              href={SOCIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow AuraTint on Facebook"
              className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white transition-all shadow-xs"
            >
              <svg
                className="w-5 h-5 fill-current shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
              </svg>
              <span className="text-xs font-semibold uppercase tracking-wider">Facebook</span>
            </a>

            <a
              id="contact-social-instagram"
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow AuraTint on Instagram"
              className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-[#E1306C] hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white transition-all shadow-xs"
            >
              <svg
                className="w-5 h-5 fill-current shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              <span className="text-xs font-semibold uppercase tracking-wider">Instagram</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
