import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, ArrowUpRight, CheckCircle2, Send } from 'lucide-react';
import { SocialIcon } from './SocialIcon';
import { DEFAULT_SITE_SETTINGS, DEFAULT_BUDGET_OPTIONS, DEFAULT_SERVICE_OPTIONS } from '../data/portfolioData';
import { SiteSettings, ContactMessage } from '../types';

interface ContactProps {
  siteSettings?: SiteSettings;
  onSendMessage?: (msg: ContactMessage) => void;
}

export const Contact: React.FC<ContactProps> = ({ siteSettings = DEFAULT_SITE_SETTINGS, onSendMessage }) => {
  const serviceOptions = (siteSettings.serviceOptions && siteSettings.serviceOptions.length > 0)
    ? siteSettings.serviceOptions
    : DEFAULT_SERVICE_OPTIONS;

  const budgetOptions = (siteSettings.budgetOptions && siteSettings.budgetOptions.length > 0)
    ? siteSettings.budgetOptions
    : DEFAULT_BUDGET_OPTIONS;

  const [form, setForm] = useState({
    name: '',
    email: '',
    projectType: serviceOptions[0] || 'Web & AI Architecture',
    budget: budgetOptions[0] || '$100 - $200',
    message: '',
    website: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [responseMsg, setResponseMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;

    setSubmitting(true);
    setErrorMsg('');

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      projectType: form.projectType,
      budget: form.budget,
      message: form.message.trim(),
      website: form.website
    };

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Unable to send your message. Please check your details and try again.'
        );
        return;
      }

      if (onSendMessage && data?.id) {
        onSendMessage({
          id: data.id,
          name: payload.name,
          email: payload.email,
          projectType: payload.projectType,
          budget: payload.budget,
          message: payload.message,
          createdAt: data.createdAt || new Date().toISOString(),
          read: false
        });
      }

      setSubmitted(true);
      setResponseMsg(`Thank you ${payload.name}! Mohamed Soliman has received your message.`);
    } catch {
      setErrorMsg('Network error while sending your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-28 px-6 md:px-16 max-w-[1440px] mx-auto relative z-20 border-t border-white/5">
      <div className="grid lg:grid-cols-12 gap-12 items-start">
        {/* Left Column */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <span className="font-mono-code text-xs text-[#00daf3] uppercase tracking-[0.2em] font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00daf3]" />
            LET'S COLLABORATE
          </span>

          <h2 className="font-space text-4xl md:text-5xl font-bold text-[#e1e3e4]">
            START A DIGITAL PROJECT
          </h2>

          <p className="font-body text-base text-[#c7c6ca] leading-relaxed">
            Have an ambitious web application, 3D interactive concept, Gemini AI integration, or social media video campaign in mind? Let's connect directly.
          </p>

          <div className="space-y-4 pt-4 border-t border-white/10 font-mono-code text-xs">
            <div className="flex items-center gap-3 text-[#e1e3e4]">
              <Mail className="w-4 h-4 text-[#00daf3] shrink-0" />
              <span>EMAIL: <a href={`mailto:${siteSettings.contactEmail}`} className="text-[#00daf3] hover:underline font-bold">{siteSettings.contactEmail}</a></span>
            </div>
            <div className="flex items-center gap-3 text-[#e1e3e4]">
              <Phone className="w-4 h-4 text-green-400 shrink-0" />
              <span>PHONE: <a href={`tel:${siteSettings.contactPhone.replace(/\s+/g, '')}`} className="text-[#e1e3e4] hover:text-[#00daf3] font-bold">{siteSettings.contactPhone}</a></span>
            </div>
            <div className="flex items-center gap-3 text-[#e1e3e4]">
              <MapPin className="w-4 h-4 text-[#00daf3] shrink-0" />
              <span>LOCATION: {siteSettings.location}</span>
            </div>
            <div className="flex items-center gap-3 text-[#00daf3]">
              <Clock className="w-4 h-4 text-[#00daf3] shrink-0" />
              <span>RESPONSE TIME: Under 24 Hours</span>
            </div>
          </div>

          {/* Social Platforms Links Grid */}
          <div className="pt-4 border-t border-white/5">
            <div className="font-mono-code text-xs text-[#79797e] uppercase mb-3 font-bold">
              CONNECT ON SOCIAL MEDIA PLATFORMS:
            </div>
            <div className="grid grid-cols-2 gap-3">
              {siteSettings.socialPlatforms.map((platform) => (
                <a
                  key={platform.id}
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-xl bg-[#1d2021] border border-white/10 hover:border-[#00daf3] transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2">
                    <SocialIcon platform={platform} className="w-4 h-4 flex-shrink-0" />
                    <span className="font-mono-code text-xs font-bold text-[#e1e3e4] group-hover:text-[#00daf3] transition-colors">
                      {platform.name}
                    </span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#79797e] group-hover:text-[#00daf3] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Form */}
        <div className="lg:col-span-7 glass-card p-8 md:p-12 rounded-2xl border border-[#00daf3]/30 shadow-2xl">
          {submitted ? (
            <div className="p-8 text-center flex flex-col items-center gap-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-[#00daf3]/20 border border-[#00daf3] text-[#00daf3] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-[#00daf3]" />
              </div>
              <h3 className="font-space text-2xl font-bold text-[#e1e3e4]">MESSAGE TRANSMITTED</h3>
              <p className="font-body text-sm text-[#c7c6ca] max-w-md">{responseMsg}</p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setErrorMsg('');
                  setForm({
                    name: '',
                    email: '',
                    projectType: serviceOptions[0] || 'Web & AI Architecture',
                    budget: budgetOptions[0] || '$100 - $200',
                    message: '',
                    website: ''
                  });
                }}
                className="btn-primary mt-4 px-6 py-3 font-mono-code text-xs uppercase rounded font-bold"
              >
                SEND ANOTHER INQUIRY
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 font-mono-code text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              <input
                type="text"
                name="website"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-mono-code text-xs text-[#79797e] uppercase mb-2">
                    YOUR NAME *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Alex Vance"
                    className="w-full bg-[#1d2021] border border-white/10 rounded-xl px-4 py-3 text-sm text-[#e1e3e4] placeholder-[#79797e] focus:outline-none focus:border-[#00daf3] font-body"
                  />
                </div>

                <div>
                  <label className="block font-mono-code text-xs text-[#79797e] uppercase mb-2">
                    YOUR EMAIL *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="e.g. alex@company.com"
                    className="w-full bg-[#1d2021] border border-white/10 rounded-xl px-4 py-3 text-sm text-[#e1e3e4] placeholder-[#79797e] focus:outline-none focus:border-[#00daf3] font-body"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-mono-code text-xs text-[#79797e] uppercase mb-2">
                    SERVICE TYPE
                  </label>
                  <select
                    value={form.projectType}
                    onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                    className="w-full bg-[#1d2021] border border-white/10 rounded-xl px-4 py-3 text-sm text-[#e1e3e4] focus:outline-none focus:border-[#00daf3] font-body"
                  >
                    {serviceOptions.map((opt, i) => (
                      <option key={i} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono-code text-xs text-[#79797e] uppercase mb-2">
                    ESTIMATED BUDGET
                  </label>
                  <select
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    className="w-full bg-[#1d2021] border border-white/10 rounded-xl px-4 py-3 text-sm text-[#e1e3e4] focus:outline-none focus:border-[#00daf3] font-body"
                  >
                    {budgetOptions.map((opt, i) => (
                      <option key={i} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono-code text-xs text-[#79797e] uppercase mb-2">
                  PROJECT OVERVIEW &amp; GOALS *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Describe your vision, timelines, technical requirements, or questions..."
                  className="w-full bg-[#1d2021] border border-white/10 rounded-xl p-4 text-sm text-[#e1e3e4] placeholder-[#79797e] focus:outline-none focus:border-[#00daf3] font-body"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-4 font-mono-code text-xs uppercase rounded-xl font-bold flex items-center justify-center gap-2 interactive cursor-pointer"
              >
                <span>{submitting ? 'TRANSMITTING...' : 'TRANSMIT PROJECT INQUIRY'}</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
