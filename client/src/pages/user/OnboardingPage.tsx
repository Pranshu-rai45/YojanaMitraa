import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { SeoHead } from '@/components/common/SeoHead';
import {
  ENGINEERING_BRANCHES,
  INDIAN_STATES,
  INTEREST_OPTIONS,
  QUALIFICATION_OPTIONS,
} from '@/constants';
import { SUPPORTED_LANGUAGES } from '@/constants/languages';
import { saveUserProfile } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { setUserProfile } from '@/store/authSlice';
import toast from 'react-hot-toast';

const STEPS = [
  'Personal Information',
  'Educational Information',
  'Economic & Social Info',
  'Interests',
  'Preferences & Consent',
];

export function OnboardingPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { profile, user } = useSelector((s: RootState) => s.auth);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 1: Personal
  const [fullName, setFullName] = useState(profile?.personal?.fullName || user?.displayName || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile?.personal?.dateOfBirth || '');
  const [gender, setGender] = useState<string>(profile?.personal?.gender || '');
  const [state, setState] = useState(profile?.personal?.state || '');
  const [district, setDistrict] = useState(profile?.personal?.district || '');
  const [residence, setResidence] = useState<string>(profile?.personal?.residence || '');

  // Step 2: Education
  const [highestQualification, setHighestQualification] = useState(
    profile?.education?.highestQualification || '',
  );
  const [currentCourse, setCurrentCourse] = useState(profile?.education?.currentCourse || '');
  const [branch, setBranch] = useState(profile?.education?.branch || '');
  const [currentAcademicYear, setCurrentAcademicYear] = useState(
    profile?.education?.currentAcademicYear ? String(profile.education.currentAcademicYear) : '',
  );
  const [semester, setSemester] = useState(
    profile?.education?.semester ? String(profile.education.semester) : '',
  );
  const [graduationYear, setGraduationYear] = useState(
    profile?.education?.graduationYear ? String(profile.education.graduationYear) : '',
  );
  const [percentageOrCgpa, setPercentageOrCgpa] = useState(
    profile?.education?.percentageOrCgpa ? String(profile.education.percentageOrCgpa) : '',
  );
  const [gradingScale, setGradingScale] = useState<'percentage' | 'cgpa10'>(
    profile?.education?.gradingScale || 'percentage',
  );
  const [isStudent, setIsStudent] = useState(Boolean(profile?.education?.isStudent ?? true));
  const [isFinalYear, setIsFinalYear] = useState(Boolean(profile?.education?.isFinalYear));
  const [hasGraduated, setHasGraduated] = useState(Boolean(profile?.education?.hasGraduated));
  const [gateQualified, setGateQualified] = useState(Boolean(profile?.education?.gateQualified));

  // Step 3: Economic & Social (Optional sensitive fields)
  const [annualFamilyIncome, setAnnualFamilyIncome] = useState(
    profile?.economicSocial?.annualFamilyIncome !== undefined
      ? String(profile.economicSocial.annualFamilyIncome)
      : '',
  );
  const [employmentStatus, setEmploymentStatus] = useState<string>(
    profile?.economicSocial?.employmentStatus || 'student',
  );
  const [occupation, setOccupation] = useState(profile?.economicSocial?.occupation || '');
  const [socialCategory, setSocialCategory] = useState(profile?.economicSocial?.socialCategory || '');
  const [isEws, setIsEws] = useState(Boolean(profile?.economicSocial?.isEws));
  const [hasDisability, setHasDisability] = useState(Boolean(profile?.economicSocial?.hasDisability));
  const [isMinority, setIsMinority] = useState(Boolean(profile?.economicSocial?.isMinority));
  const [isFarmer, setIsFarmer] = useState(Boolean(profile?.economicSocial?.isFarmer));

  // Step 4: Interests
  const [interests, setInterests] = useState<string[]>(profile?.interests || ['government-schemes']);

  // Step 5: Preferences
  const [preferredStates, setPreferredStates] = useState<string[]>(
    profile?.preferences?.preferredStates || [],
  );
  const [preferredJobLocations, setPreferredJobLocations] = useState(
    (profile?.preferences?.preferredJobLocations || []).join(', '),
  );
  const [preferredLanguage, setPreferredLanguage] = useState<string>(
    profile?.preferences?.preferredLanguage || 'en',
  );
  const [emailNotifications, setEmailNotifications] = useState(
    Boolean(profile?.preferences?.emailNotifications ?? true),
  );
  const [pushNotifications, setPushNotifications] = useState(
    Boolean(profile?.preferences?.pushNotifications ?? false),
  );
  const [deadlineReminders, setDeadlineReminders] = useState(
    Boolean(profile?.preferences?.deadlineReminders ?? true),
  );
  const [aiPersonalizationConsent, setAiPersonalizationConsent] = useState(
    Boolean(profile?.privacyConsent?.aiPersonalizationConsent ?? true),
  );

  const toggleInterest = (id: string) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const updated = await saveUserProfile({
        onboardingCompleted: true,
        personal: {
          fullName: fullName.trim() || 'Citizen User',
          dateOfBirth: dateOfBirth || undefined,
          gender: gender || undefined,
          state: state || undefined,
          district: district || undefined,
          residence: residence || undefined,
        },
        education: {
          highestQualification: highestQualification || undefined,
          currentCourse: currentCourse || undefined,
          branch: branch || undefined,
          currentAcademicYear: currentAcademicYear ? Number(currentAcademicYear) : undefined,
          semester: semester ? Number(semester) : undefined,
          graduationYear: graduationYear ? Number(graduationYear) : undefined,
          percentageOrCgpa: percentageOrCgpa ? Number(percentageOrCgpa) : undefined,
          gradingScale,
          isStudent,
          isFinalYear,
          hasGraduated,
          gateQualified,
        },
        economicSocial: {
          annualFamilyIncome: annualFamilyIncome ? Number(annualFamilyIncome) : undefined,
          employmentStatus,
          occupation: occupation || undefined,
          socialCategory: socialCategory || undefined,
          isEws,
          hasDisability,
          isMinority,
          isFarmer,
        },
        interests,
        preferences: {
          preferredStates: preferredStates.length > 0 ? preferredStates : state ? [state] : [],
          preferredJobLocations: preferredJobLocations
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          preferredLanguage,
          emailNotifications,
          pushNotifications,
          deadlineReminders,
          reminderDaysBefore: [30, 15, 7, 3, 1],
        },
        privacyConsent: {
          analyticsConsent: false,
          aiPersonalizationConsent,
          chatHistoryConsent: false,
        },
      });
      dispatch(setUserProfile(updated));
      toast.success('Profile saved and recommendations calculated!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <SeoHead title="Complete Your Profile" description="5-step citizen eligibility onboarding." noIndex />

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          Personalize Your Eligibility Profile
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>

        {/* Progress Indicator */}
        <div className="mt-4 grid grid-cols-5 gap-2">
          {STEPS.map((label, idx) => (
            <div key={label} className="space-y-1">
              <div
                className={`h-2 rounded-full transition-colors ${
                  idx <= step ? 'bg-primary' : 'bg-border'
                }`}
              />
              <div className="hidden truncate text-[11px] font-medium text-ink-secondary sm:block">
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-hero border border-border bg-surface p-6 shadow-soft sm:p-8">
        {step === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Gender (Optional)</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              >
                <option value="">Prefer to skip / select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">State / UT</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              >
                <option value="">Select state</option>
                {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">District</label>
              <input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Lucknow"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink">Residence Type</label>
              <div className="flex gap-3">
                {['urban', 'rural'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setResidence(r)}
                    className={`flex-1 rounded-xl border py-2.5 text-sm font-semibold capitalize ${
                      residence === r
                        ? 'border-primary bg-mint text-primary'
                        : 'border-border bg-background text-ink-secondary'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Highest Qualification</label>
              <select
                value={highestQualification}
                onChange={(e) => setHighestQualification(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              >
                <option value="">Select qualification</option>
                {QUALIFICATION_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Current Course</label>
              <select
                value={currentCourse}
                onChange={(e) => setCurrentCourse(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              >
                <option value="">Not enrolled / Select</option>
                {QUALIFICATION_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Branch / Specialization</label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              >
                <option value="">Select branch</option>
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Graduation Year</label>
              <input
                type="number"
                placeholder="2027"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Academic Year / Semester</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Year (1-5)"
                  value={currentAcademicYear}
                  onChange={(e) => setCurrentAcademicYear(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink"
                />
                <input
                  type="number"
                  placeholder="Sem (1-10)"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Percentage or CGPA</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  placeholder="78"
                  value={percentageOrCgpa}
                  onChange={(e) => setPercentageOrCgpa(e.target.value)}
                  className="flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-ink"
                />
                <select
                  value={gradingScale}
                  onChange={(e) => setGradingScale(e.target.value as 'percentage' | 'cgpa10')}
                  className="rounded-xl border border-border bg-background px-2.5 py-2.5 text-xs font-semibold text-ink"
                >
                  <option value="percentage">%</option>
                  <option value="cgpa10">CGPA/10</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:col-span-2 text-xs font-medium">
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={isStudent} onChange={(e) => setIsStudent(e.target.checked)} />
                Currently a Student
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={isFinalYear} onChange={(e) => setIsFinalYear(e.target.checked)} />
                Final-Year Student
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={hasGraduated} onChange={(e) => setHasGraduated(e.target.checked)} />
                Already Graduated
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={gateQualified} onChange={(e) => setGateQualified(e.target.checked)} />
                GATE Qualified
              </label>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-mint p-4 text-xs leading-relaxed text-ink">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <strong>Why we ask this (Optional):</strong> Many scholarships, fee waivers, and PSU age
                relaxations depend on annual family income, social category, or disability status. All fields
                below are optional—you can skip any field, and Yojana Mitra{' '}
                <strong>never collects Aadhaar numbers or bank details</strong>.
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Annual Family Income (₹)</label>
                <input
                  type="number"
                  placeholder="e.g., 200000"
                  value={annualFamilyIncome}
                  onChange={(e) => setAnnualFamilyIncome(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Employment Status</label>
                <select
                  value={employmentStatus}
                  onChange={(e) => setEmploymentStatus(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                >
                  <option value="student">Student</option>
                  <option value="unemployed">Unemployed / Job Seeker</option>
                  <option value="employed">Employed</option>
                  <option value="self_employed">Self-Employed / Business</option>
                  <option value="farmer">Farmer</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Occupation (Optional)</label>
                <input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Social Category (Optional)</label>
                <select
                  value={socialCategory}
                  onChange={(e) => setSocialCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                >
                  <option value="">Skip / Not specified</option>
                  <option value="General">General</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="EWS">EWS</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-medium">
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={isEws} onChange={(e) => setIsEws(e.target.checked)} />
                EWS Category
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={hasDisability} onChange={(e) => setHasDisability(e.target.checked)} />
                Person with Disability (PwBD)
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={isMinority} onChange={(e) => setIsMinority(e.target.checked)} />
                Notified Minority Community
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input type="checkbox" checked={isFarmer} onChange={(e) => setIsFarmer(e.target.checked)} />
                Farmer / Agricultural Household
              </label>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <p className="mb-4 text-sm text-ink-secondary">
              Select all areas you want prioritized in your recommendations:
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleInterest(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-primary bg-mint text-primary'
                        : 'border-border bg-background text-ink-secondary hover:border-primary'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Preferred Language</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Preferred Job Locations (comma-separated)
                </label>
                <input
                  value={preferredJobLocations}
                  onChange={(e) => setPreferredJobLocations(e.target.value)}
                  placeholder="Noida, Bengaluru, Lucknow, All India"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Preferred States</label>
              <select
                multiple
                value={preferredStates}
                onChange={(e) =>
                  setPreferredStates(Array.from(e.target.selectedOptions).map((o) => o.value))
                }
                className="h-28 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-ink"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 text-xs font-medium">
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                />
                Receive Email Alerts for new matching opportunities (via Resend)
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                />
                Enable Browser Push Notifications (FCM)
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                <input
                  type="checkbox"
                  checked={deadlineReminders}
                  onChange={(e) => setDeadlineReminders(e.target.checked)}
                />
                Send IST Deadline Reminders (30, 15, 7, 3, 1 days before)
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-primary/25 bg-mint p-3">
                <input
                  type="checkbox"
                  checked={aiPersonalizationConsent}
                  onChange={(e) => setAiPersonalizationConsent(e.target.checked)}
                />
                <ShieldCheck className="h-4 w-4 text-primary" />
                Allow Yojana Mitra AI to tailor explanations using my profile
              </label>
            </div>
          </div>
        ) : null}

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => s - 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-center gap-3">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-semibold text-ink-secondary hover:text-primary"
              >
                Skip sensitive fields →
              </button>
            ) : null}

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving Profile...' : 'Save & View Recommendations'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
