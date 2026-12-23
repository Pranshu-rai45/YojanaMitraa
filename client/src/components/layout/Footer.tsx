import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import logoImg from '@/assets/logo.png';

export function Footer() {
  return (
    <footer className="border-t border-border bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Independence Notice Banner */}
        <div className="mb-10 flex items-start gap-3 rounded-card border border-slate-700 bg-slate-800/70 p-4 text-xs leading-relaxed text-slate-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-white">Independent Discovery Platform: </span>
            Yojana Mitra is an independent public-benefit discovery & eligibility guidance platform. It is{' '}
            <strong>not</strong> affiliated with, endorsed by, or operated by any Government of India or State
            Government ministry. Always verify final eligibility, deadlines, and notifications directly on the
            linked official government portals before applying.
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt="Yojana Mitra" className="h-9 w-9 rounded-lg object-contain" />
              <span className="font-heading text-lg font-bold text-white">
                Yojana <span className="text-secondary">Mitra</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Helping Indian citizens discover verified government schemes, scholarships, PSU recruitments, and
              internships with explainable eligibility rules.
            </p>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/schemes" className="hover:text-secondary">All Government Schemes</Link></li>
              <li><Link to="/schemes/central" className="hover:text-secondary">Central Schemes</Link></li>
              <li><Link to="/schemes/state" className="hover:text-secondary">State Schemes</Link></li>
              <li><Link to="/scholarships" className="hover:text-secondary">Scholarships</Link></li>
              <li><Link to="/jobs" className="hover:text-secondary">Government & PSU Jobs</Link></li>
              <li><Link to="/internships" className="hover:text-secondary">Government Internships</Link></li>
              <li><Link to="/eligibility-checker" className="hover:text-secondary">Eligibility Checker</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">Platform & Legal</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-secondary">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-secondary">Contact & Feedback</Link></li>
              <li><Link to="/faq" className="hover:text-secondary">FAQs</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-secondary">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-secondary">Terms & Conditions</Link></li>
              <li><Link to="/disclaimer" className="hover:text-secondary">Disclaimer</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Official Reference Portals
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                { label: 'myScheme Portal', url: 'https://www.myscheme.gov.in/' },
                { label: 'National Scholarship Portal', url: 'https://scholarships.gov.in/' },
                { label: 'National Career Service', url: 'https://www.ncs.gov.in/' },
                { label: 'India.gov.in', url: 'https://www.india.gov.in/' },
                { label: 'Data.gov.in', url: 'https://www.data.gov.in/' },
              ].map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-secondary"
                  >
                    {item.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Yojana Mitra — Independent Citizen Discovery Platform.</p>
          <p>All Indian deadlines displayed in IST (Asia/Kolkata) unless stated otherwise.</p>
        </div>
      </div>
    </footer>
  );
}
