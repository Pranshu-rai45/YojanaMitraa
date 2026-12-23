import { useState } from 'react';
import { HelpCircle, Mail, Send, ShieldAlert } from 'lucide-react';
import { SeoHead } from '@/components/common/SeoHead';
import { apiRequest } from '@/services/apiClient';
import toast from 'react-hot-toast';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SeoHead
        title="About Us"
        description="Learn how Yojana Mitra helps Indian citizens discover verified government schemes, scholarships, and jobs."
        canonicalPath="/about"
      />
      <h1 className="font-heading text-3xl font-extrabold text-ink">About Yojana Mitra</h1>
      <p className="mt-4 text-base leading-relaxed text-ink-secondary">
        Yojana Mitra started as a citizen-focused initiative to solve a widespread information gap: millions of
        eligible students, farmers, artisans, and job seekers miss beneficial government schemes, scholarships,
        and public-sector recruitment notices due to scattered portals and complex eligibility text.
      </p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-bold text-ink">Explainable Rules + Grounded AI</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Instead of black-box AI guesses, Yojana Mitra pairs a deterministic rule-based eligibility engine with
            retrieval-grounded Gemini AI explanations. Every factual citation links back to its official portal.
          </p>
        </div>
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-bold text-ink">Independent Discovery Platform</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Yojana Mitra is an independent platform and is not operated by or affiliated with any government ministry.
            We never collect Aadhaar numbers or bank credentials.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'general' | 'data_correction' | 'bug' | 'feature_request'>('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/users/feedback', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, category, message }),
      });
      toast.success('Feedback submitted! Thank you for helping keep Yojana Mitra accurate.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to reach backend feedback service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <SeoHead
        title="Contact Us"
        description="Report data corrections, suggest official sources, or contact the Yojana Mitra team."
        canonicalPath="/contact"
      />
      <h1 className="font-heading text-3xl font-extrabold text-ink">Contact & Data Corrections</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        Spotted an outdated deadline or want to suggest an official portal? Send us a message below.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-hero border border-border bg-surface p-6 shadow-soft">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="general">General Inquiry</option>
              <option value="data_correction">Official Data Correction</option>
              <option value="feature_request">Feature Request</option>
              <option value="bug">Bug Report</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Message</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
        >
          <Send className="h-4 w-4" />
          {submitting ? 'Sending...' : 'Submit Feedback'}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-2 text-xs text-ink-secondary">
        <Mail className="h-4 w-4 text-primary" />
        Note: For official grievance redressal regarding government payments, always use the official ministry portal.
      </div>
    </div>
  );
}

export function FaqPage() {
  const faqs = [
    {
      q: 'How does Yojana Mitra determine final-year B.Tech eligibility for PSU/Govt jobs?',
      a: 'We never assume final-year eligibility from a degree name alone. Every recruitment record specifies one of four statuses (final-year allowed, completed degree required, conditional, or unclear) along with the official degree-proof cutoff date.',
    },
    {
      q: 'Why do some opportunities show "Needs Verification"?',
      a: 'When your profile is missing a required field (such as annual family income or branch) or when an official circular has conditional rules, Yojana Mitra flags it transparently instead of falsely marking you eligible.',
    },
    {
      q: 'What timezone are application deadlines shown in?',
      a: 'All Indian application deadlines and closing-soon reminders are calculated in Asia/Kolkata (IST) unless an official notification explicitly states otherwise.',
    },
    {
      q: 'Can I use Yojana Mitra in Hindi or Hinglish?',
      a: 'Yes! Switch the UI language between English and Hindi in the navbar, and ask Yojana Mitra AI questions in English, Hindi, or Hinglish.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SeoHead
        title="Frequently Asked Questions"
        description="Answers about eligibility rules, final-year job conditions, privacy, and official portal verification on Yojana Mitra."
        canonicalPath="/faq"
      />
      <h1 className="font-heading text-3xl font-extrabold text-ink">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((item) => (
          <div key={item.q} className="rounded-card border border-border bg-surface p-6 shadow-soft">
            <h2 className="flex items-start gap-2 font-heading text-base font-bold text-ink">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              {item.q}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' | 'disclaimer' }) {
  const config = {
    privacy: {
      title: 'Privacy Policy',
      path: '/privacy-policy',
      paragraphs: [
        'Yojana Mitra collects only the profile attributes you choose to share (such as age, state, education, and optional economic/social category) solely to compute deterministic eligibility matches.',
        'We NEVER collect Aadhaar numbers, PAN numbers, or bank account credentials. Sensitive profile fields can always be skipped.',
        'Analytics, AI chat history storage, and email/push notifications are strictly opt-in. You can export your data or permanently delete your account from Dashboard Settings at any time.',
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      path: '/terms',
      paragraphs: [
        'Yojana Mitra provides informational discovery and eligibility guidance only. Submissions, deadlines, and final selections are governed strictly by the respective government ministry, university, or recruitment body.',
        'Users must not misuse automated endpoints, bypass rate limits, or attempt unauthorized administrative access.',
      ],
    },
    disclaimer: {
      title: 'Platform Disclaimer',
      path: '/disclaimer',
      paragraphs: [
        'Yojana Mitra is an independent public-service discovery platform. It is NOT affiliated with, endorsed by, or an official portal of the Government of India or any State Government.',
        'While our admin verification queue tracks official circulars and source URLs, circulars can be amended or extended at short notice. Always verify final details on the official portal before submitting applications or fees.',
      ],
    },
  }[kind];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SeoHead title={config.title} description={config.paragraphs[0]} canonicalPath={config.path} />
      <div className="rounded-hero border border-border bg-surface p-8 shadow-soft">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 text-xs font-semibold text-primary">
          <ShieldAlert className="h-4 w-4" /> Independent Platform Policy
        </div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">{config.title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-secondary">
          {config.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
