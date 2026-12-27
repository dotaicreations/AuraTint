import React, { useState } from 'react';
import { Mail, Phone, Clock, Send, CheckCircle2 } from 'lucide-react';
import { PageRoute } from '../types';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setForm({ name: '', email: '', phone: '', comment: '' });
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
                Thank you for contacting AuraTint. A member of our support team will review your inquiry and email you back shortly.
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

              <button
                type="submit"
                id="contact-form-submit-btn"
                className="w-full sm:w-auto px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
