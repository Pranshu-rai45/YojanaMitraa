import { motion } from 'framer-motion';
import { Briefcase, GraduationCap, Landmark, ShieldCheck, Sprout } from 'lucide-react';
import farmerHeroImg from '@/assets/farmer-hero.png';

export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Subtle Mint Backdrop */}
      <div className="absolute -inset-4 -z-10 rounded-[28px] bg-gradient-to-br from-mint via-secondary/15 to-amber-500/10 blur-xl" />

      <div className="relative overflow-hidden rounded-[20px] border border-border bg-surface p-6 shadow-elevated">
        <div className="grid grid-cols-2 gap-4">
          {/* Farmer Card (preserving original Yojana Mitra visual anchor) */}
          <div className="col-span-2 flex items-center gap-4 rounded-2xl border border-border bg-mint/70 p-4">
            <img
              src={farmerHeroImg}
              alt="Indian farmer benefiting from government schemes"
              className="h-24 w-24 rounded-2xl border border-border bg-white object-cover shadow-soft"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Sprout className="h-3.5 w-3.5" /> Farmers & Families
              </div>
              <h3 className="mt-1.5 font-heading text-sm font-bold text-ink">
                Welfare, Health & Income Support
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                PM-KISAN, Ayushman Bharat, Solar & Housing subsidies matched by rules.
              </p>
            </div>
          </div>

          {/* Student Card */}
          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-2xl border border-border bg-background p-4"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-primary dark:bg-teal-950/60">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h4 className="mt-3 font-heading text-sm font-bold text-ink">Students</h4>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Central, State & AICTE scholarships matched to income, marks & course.
            </p>
          </motion.div>

          {/* Graduates & Professionals */}
          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-2xl border border-border bg-background p-4"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Briefcase className="h-5 w-5" />
            </div>
            <h4 className="mt-3 font-heading text-sm font-bold text-ink">Job Seekers</h4>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              PSU, SSC, ISRO & Govt internships with explicit final-year degree cutoff checks.
            </p>
          </motion.div>
        </div>

        {/* Floating Verification Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            <ShieldCheck className="h-4 w-4" />
            Deterministic Eligibility Engine
          </span>
          <span className="inline-flex items-center gap-1 text-ink-secondary">
            <Landmark className="h-3.5 w-3.5" />
            Official Portal Citations
          </span>
        </div>
      </div>
    </div>
  );
}
