import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  Database,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { DEFAULT_CATEGORIES, OFFICIAL_DATA_SOURCES } from '@shared/fixtures/opportunities';
import type {
  AdminLog,
  FeedbackItem,
  Opportunity,
  OpportunityType,
  UserRole,
  VerificationQueueItem,
} from '@shared/types';
import { formatDateIST } from '@shared/utils/dates';
import { SeoHead } from '@/components/common/SeoHead';
import {
  adminService,
  type AdminMetricsResponse,
  type AiDiscoveryStatusResponse,
  type AiSyncSummary,
} from '@/services/adminService';
import { INDIAN_STATES } from '@/constants';
import type { RootState } from '@/store';
import toast from 'react-hot-toast';

const CHART_COLORS = ['#0F766E', '#2DD4BF', '#F59E0B', '#0F172A', '#15803D', '#475569'];

export function AdminDashboardPage() {
  const { items } = useSelector((s: RootState) => s.opportunities);
  const [metrics, setMetrics] = useState<AdminMetricsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminService
      .getMetrics()
      .then(setMetrics)
      .catch((err) => setError(err instanceof Error ? err.message : 'Backend metrics unavailable'));
  }, []);

  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((i) => counts.set(i.category, (counts.get(i.category) ?? 0) + 1));
    return Array.from(counts.entries()).map(([name, count]) => ({ name: name.slice(0, 18), count }));
  }, [items]);

  const typeChartData = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((i) => counts.set(i.opportunityType, (counts.get(i.opportunityType) ?? 0) + 1));
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [items]);

  return (
    <div className="space-y-6">
      <SeoHead title="Admin Dashboard" description="Yojana Mitra Admin Console." noIndex />
      <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">Admin Overview</h1>

      {error ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Live Firestore metrics notice:</strong> {error}. Catalog charts below reflect loaded records.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Registered Users', val: metrics?.totalUsers ?? '—' },
          { label: 'Total Schemes', val: metrics?.totalSchemes ?? items.filter((i) => i.opportunityType === 'scheme').length },
          {
            label: 'Scholarships',
            val: metrics?.totalScholarships ?? items.filter((i) => i.opportunityType === 'scholarship').length,
          },
          {
            label: 'Jobs & PSU',
            val: metrics?.totalJobs ?? items.filter((i) => i.opportunityType === 'job' || i.opportunityType === 'internship').length,
          },
          { label: 'Pending Verification', val: metrics?.pendingVerification ?? 0 },
          { label: 'Expired Records', val: metrics?.expiredOpportunities ?? 0 },
        ].map((card) => (
          <div key={card.label} className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
            <div className="text-xs font-medium text-[#475569]">{card.label}</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[#0F172A]">{card.val}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-soft">
          <h2 className="mb-4 font-heading text-base font-bold text-[#0F172A]">
            Category Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-soft">
          <h2 className="mb-4 font-heading text-base font-bold text-[#0F172A]">
            Opportunity Mix
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={typeChartData} dataKey="value" nameKey="name" outerRadius={85} label>
                  {typeChartData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Admin Activity */}
      {metrics?.recentAdminLogs && metrics.recentAdminLogs.length > 0 ? (
        <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-soft">
          <h2 className="mb-3 font-heading text-base font-bold">Recent Admin Activity</h2>
          <div className="space-y-2 text-xs">
            {metrics.recentAdminLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <span>
                  <strong>{log.action}</strong> on {log.targetCollection}/{log.recordId}
                </span>
                <span className="text-[#475569]">{formatDateIST(log.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminUsersPage() {
  const { user: currentAdmin } = useSelector((s: RootState) => s.auth);
  const [users, setUsers] = useState<
    Array<{ uid: string; email: string; fullName: string; state: string; role: UserRole; accountStatus: string }>
  >([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    adminService
      .getUsers(q)
      .then((res) => {
        setUsers(res.users);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to fetch users'));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleStatus = async (uid: string, current: string) => {
    const next = current === 'suspended' ? 'active' : 'suspended';
    try {
      await adminService.updateUserStatus(uid, next);
      toast.success(`User ${next}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const changeRole = async (uid: string, role: UserRole) => {
    try {
      await adminService.updateUserRole(uid, role);
      toast.success(`Role updated to ${role}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Role update failed');
    }
  };

  return (
    <div className="space-y-5">
      <SeoHead title="Admin User Management" description="Manage platform users." noIndex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-extrabold">User Management</h1>
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email or name..."
            className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={load}
            className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white"
          >
            Search
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">{error}</div>
      ) : null}

      <div className="overflow-x-auto rounded-card border border-[#E2E8F0] bg-white shadow-soft">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
            <tr>
              <th className="p-3.5">User</th>
              <th className="p-3.5">State</th>
              <th className="p-3.5">Role</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {users.map((u) => (
              <tr key={u.uid}>
                <td className="p-3.5">
                  <div className="font-semibold text-[#0F172A]">{u.fullName || '—'}</div>
                  <div className="text-[#475569]">{u.email}</div>
                </td>
                <td className="p-3.5">{u.state || '—'}</td>
                <td className="p-3.5">
                  {currentAdmin?.role === 'super_admin' ? (
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.uid, e.target.value as UserRole)}
                      className="rounded-lg border border-[#E2E8F0] px-2 py-1"
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  ) : (
                    u.role
                  )}
                </td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      u.accountStatus === 'suspended'
                        ? 'bg-red-100 text-[#DC2626]'
                        : 'bg-[#ECFDF5] text-[#15803D]'
                    }`}
                  >
                    {u.accountStatus}
                  </span>
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => toggleStatus(u.uid, u.accountStatus)}
                    className="rounded-lg border border-[#E2E8F0] px-3 py-1 font-semibold hover:border-[#0F766E]"
                  >
                    {u.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminOpportunityManagerPage({
  opportunityType,
  title,
}: {
  opportunityType: OpportunityType;
  title: string;
}) {
  const [records, setRecords] = useState<Opportunity[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newOfficialUrl, setNewOfficialUrl] = useState('https://www.myscheme.gov.in/');
  const [newGovLevel, setNewGovLevel] = useState<'central' | 'state' | 'psu'>('central');
  const [newDeadline, setNewDeadline] = useState('');

  const load = () => {
    adminService
      .getOpportunities(opportunityType)
      .then((res) => setRecords(res.items))
      .catch(() => undefined);
  };

  useEffect(() => {
    load();
  }, [opportunityType]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminService.createOpportunity({
        title: newTitle,
        organization: newOrg,
        description: newDesc,
        opportunityType,
        governmentLevel: newGovLevel,
        category: DEFAULT_CATEGORIES[0].name,
        applicableStates: ['All India'],
        benefits: ['Refer to official circular for full benefits'],
        officialUrl: newOfficialUrl,
        sourceUrl: newOfficialUrl,
        sourceOrganization: newOrg,
        applicationDeadline: newDeadline || undefined,
        isOngoing: !newDeadline,
      });
      toast.success('Created draft opportunity (pending verification)');
      setShowCreate(false);
      setNewTitle('');
      setNewOrg('');
      setNewDesc('');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Creation failed');
    }
  };

  const updateStatus = async (
    item: Opportunity,
    patch: { publicationStatus?: string; verificationStatus?: string },
  ) => {
    try {
      await adminService.updateOpportunityStatus(item.opportunityType, item.id, patch);
      toast.success('Record status updated');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  return (
    <div className="space-y-5">
      <SeoHead title={title} description={`Manage ${title}.`} noIndex />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-extrabold">{title}</h1>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Add New Record
        </button>
      </div>

      {showCreate ? (
        <form onSubmit={handleCreate} className="grid gap-3 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-soft sm:grid-cols-2">
          <input
            required
            placeholder="Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Organization / Ministry"
            value={newOrg}
            onChange={(e) => setNewOrg(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <select
            value={newGovLevel}
            onChange={(e) => setNewGovLevel(e.target.value as typeof newGovLevel)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          >
            <option value="central">Central</option>
            <option value="state">State</option>
            <option value="psu">PSU</option>
          </select>
          <input
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <input
            required
            type="url"
            placeholder="Official URL"
            value={newOfficialUrl}
            onChange={(e) => setNewOfficialUrl(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            required
            rows={3}
            placeholder="Verified description..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm sm:col-span-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white sm:w-fit"
          >
            Save as Draft
          </button>
        </form>
      ) : null}

      <div className="space-y-3">
        {records.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft"
          >
            <div className="min-w-0 flex-1">
              <div className="font-heading text-sm font-bold text-[#0F172A]">{item.title}</div>
              <div className="text-xs text-[#475569]">
                {item.organization} • {item.verificationStatus} • {item.publicationStatus}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  updateStatus(item, { verificationStatus: 'verified', publicationStatus: 'published' })
                }
                className="rounded-lg bg-[#ECFDF5] px-3 py-1.5 font-semibold text-[#15803D]"
              >
                Verify & Publish
              </button>
              <button
                type="button"
                onClick={() => updateStatus(item, { publicationStatus: 'unpublished' })}
                className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold"
              >
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => updateStatus(item, { publicationStatus: 'archived' })}
                className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#DC2626]"
              >
                Archive
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminImportsPage() {
  const [sourceName, setSourceName] = useState('Manual Admin JSON/CSV Import');
  const [sourceUrl, setSourceUrl] = useState('https://www.myscheme.gov.in/');
  const [targetType, setTargetType] = useState<OpportunityType>('scheme');
  const [rawJson, setRawJson] = useState(
    JSON.stringify(
      [
        {
          title: 'Sample Draft Welfare Scheme',
          organization: 'Ministry of Social Justice',
          governmentLevel: 'central',
          category: 'Women, Child & Social Welfare',
          applicableStates: ['All India'],
          benefits: ['Direct financial assistance'],
          officialUrl: 'https://www.myscheme.gov.in/',
        },
      ],
      null,
      2,
    ),
  );
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(rawJson);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      const { job } = await adminService.runImportJob({
        sourceName,
        sourceUrl,
        targetType,
        method: 'json_import',
        records,
      });
      setResultMsg(
        `Import Job ${job.id} completed: ${job.createdDrafts} draft(s) queued for verification, ${job.duplicatesSkipped} duplicate(s) skipped.`,
      );
      toast.success('Records staged in Verification Queue!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid JSON or import failed');
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Data Ingestion & Imports" description="Authorized official data sources." noIndex />
      <h1 className="font-heading text-2xl font-extrabold">Data Sources & Draft Ingestion</h1>

      <div className="grid gap-4 md:grid-cols-2">
        {OFFICIAL_DATA_SOURCES.map((src) => (
          <div key={src.id} className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <div className="font-heading text-sm font-bold">{src.name}</div>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                {src.ingestionMethod}
              </span>
            </div>
            <div className="mt-1 text-xs text-[#475569]">{src.organization}</div>
            <p className="mt-2 text-xs text-[#475569]">{src.usageNotes}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleImport} className="space-y-4 rounded-card border border-[#E2E8F0] bg-white p-6 shadow-soft">
        <div className="flex items-center gap-2 font-heading text-lg font-bold">
          <Upload className="h-5 w-5 text-[#0F766E]" />
          Stage JSON Records into Draft Verification Queue
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            placeholder="Source Name"
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Source URL"
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value as OpportunityType)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
          >
            <option value="scheme">Schemes</option>
            <option value="scholarship">Scholarships</option>
            <option value="job">Jobs</option>
            <option value="internship">Internships</option>
          </select>
        </div>
        <textarea
          rows={8}
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white"
        >
          <Database className="h-4 w-4" />
          Normalize, Deduplicate & Queue Drafts
        </button>
        {resultMsg ? (
          <div className="rounded-xl bg-[#ECFDF5] p-3 text-xs font-semibold text-[#15803D]">{resultMsg}</div>
        ) : null}
      </form>
    </div>
  );
}

export function AdminAiDataManagementPage() {
  const [status, setStatus] = useState<AiDiscoveryStatusResponse | null>(null);
  const [syncingScope, setSyncingScope] = useState<string | null>(null);
  const [checkingExpired, setCheckingExpired] = useState(false);
  const [selectedState, setSelectedState] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [lastResult, setLastResult] = useState<AiSyncSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = () => {
    adminService
      .getAiDiscoveryStatus()
      .then((res) => {
        setStatus(res);
        setErrorMsg(null);
      })
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch AI status'));
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const triggerSync = async (
    scope: 'schemes' | 'scholarships' | 'jobs' | 'psu' | 'internships' | 'all',
  ) => {
    setSyncingScope(scope);
    setErrorMsg(null);
    try {
      const { summary } = await adminService.runAiDiscoverySync({
        scope,
        state: selectedState || undefined,
        dryRun,
      });
      setLastResult(summary);
      toast.success(
        dryRun
          ? `Dry-run found ${summary.totalDiscovered} verified records (not written to DB).`
          : `Staged ${summary.newlyDiscovered} new and ${summary.updatedRecords} updated records in Verification Queue.`,
      );
      loadStatus();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Discovery sync failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSyncingScope(null);
    }
  };

  const handleCheckExpired = async () => {
    setCheckingExpired(true);
    try {
      const res = await adminService.checkExpiredOpportunities();
      toast.success(
        `Checked ${res.checked} records: ${res.markedExpired} marked expired, ${res.skippedOngoing} ongoing skipped.`,
      );
      loadStatus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Expired check failed');
    } finally {
      setCheckingExpired(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="AI Data Management" description="Automated Gemini Google Search Grounding sync." noIndex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-[#0F172A]">
            <Sparkles className="h-6 w-6 text-[#0F766E]" />
            AI Data Management (Google Search Grounding)
          </h1>
          <p className="mt-1 text-xs text-[#475569]">
            Discovers current official Indian schemes, scholarships, PSU jobs & internships using Gemini +
            googleSearch, validates with Zod, deduplicates, and stages records into Verification Queue.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      </div>

      {errorMsg ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-xs text-red-900">
          <strong>Error:</strong> {errorMsg}
        </div>
      ) : null}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
          <div className="text-xs text-[#475569]">Total Discovered (Last Run)</div>
          <div className="mt-1 font-heading text-2xl font-extrabold">
            {lastResult?.totalDiscovered ?? status?.lastSummary?.totalDiscovered ?? 0}
          </div>
        </div>
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
          <div className="text-xs text-[#475569]">New / Updated</div>
          <div className="mt-1 font-heading text-2xl font-extrabold text-[#0F766E]">
            {(lastResult?.newlyDiscovered ?? status?.lastSummary?.newlyDiscovered ?? 0)} /{' '}
            {(lastResult?.updatedRecords ?? status?.lastSummary?.updatedRecords ?? 0)}
          </div>
        </div>
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
          <div className="text-xs text-[#475569]">Duplicates Skipped</div>
          <div className="mt-1 font-heading text-2xl font-extrabold">
            {lastResult?.duplicatesSkipped ?? status?.lastSummary?.duplicatesSkipped ?? 0}
          </div>
        </div>
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
          <div className="text-xs text-[#475569]">Pending Verification</div>
          <div className="mt-1 font-heading text-2xl font-extrabold text-amber-600">
            {status?.pendingVerification ?? 0}
          </div>
        </div>
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
          <div className="text-xs text-[#475569]">Gemini API Daily Usage</div>
          <div className="mt-1 font-heading text-2xl font-extrabold">
            {status?.geminiUsage.dailyCallsUsed ?? 0} / {status?.geminiUsage.dailyBudget ?? 40}
          </div>
        </div>
      </div>

      {/* Sync Controls */}
      <div className="space-y-4 rounded-card border border-[#E2E8F0] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Target State / UT (Optional)
            </label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium"
            >
              <option value="">All India / Central + States</option>
              {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <label className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
            />
            Dry-Run Mode (preview discovered records without writing to Firestore)
          </label>

          <div className="ml-auto text-right text-[11px] text-[#475569]">
            <div className="flex items-center justify-end gap-1">
              <Clock className="h-3.5 w-3.5" />
              Last Sync: {status?.lastSyncAt ? formatDateIST(status.lastSyncAt) : 'Not run yet'}
            </div>
            <div>
              Next Scheduled ({status?.timezone || 'Asia/Kolkata'}):{' '}
              {status?.nextScheduledSyncAt
                ? formatDateIST(status.nextScheduledSyncAt)
                : status?.localSchedulerEnabled
                  ? 'Active'
                  : 'Manual / Cloud Scheduler'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          {(
            [
              { id: 'schemes', label: 'Fetch Latest Government Schemes' },
              { id: 'scholarships', label: 'Fetch Latest Scholarships' },
              { id: 'jobs', label: 'Fetch Latest Government Jobs' },
              { id: 'psu', label: 'Fetch Latest PSU Jobs' },
              { id: 'internships', label: 'Fetch Latest Internships' },
              { id: 'all', label: 'Sync All Opportunities' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={syncingScope !== null}
              onClick={() => triggerSync(btn.id)}
              className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#115E59] disabled:opacity-50"
            >
              {syncingScope === btn.id ? `Syncing ${btn.id}...` : btn.label}
            </button>
          ))}

          <button
            type="button"
            disabled={checkingExpired}
            onClick={handleCheckExpired}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] disabled:opacity-50"
          >
            {checkingExpired ? 'Checking...' : 'Check Expired Opportunities'}
          </button>
        </div>
      </div>

      {/* Preview Discovered Records */}
      {lastResult ? (
        <div className="space-y-3 rounded-card border border-[#E2E8F0] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Discovered Records ({lastResult.previewRecords.length}) • Citations:{' '}
              {lastResult.groundingCitationsCount}
            </h2>
            {lastResult.rejectedNonOfficialCount > 0 ? (
              <span className="text-xs font-medium text-amber-700">
                Filtered out {lastResult.rejectedNonOfficialCount} non-official blog source(s)
              </span>
            ) : null}
          </div>

          {lastResult.failedCategories.length > 0 ? (
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Failed categories:{' '}
              {lastResult.failedCategories.map((f) => `${f.category} (${f.error})`).join('; ')}
            </div>
          ) : null}

          <div className="space-y-2.5">
            {lastResult.previewRecords.map((rec, i) => (
              <div key={`${rec.title}_${i}`} className="rounded-xl border border-[#E2E8F0] p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-heading text-sm font-bold text-[#0F172A]">{rec.title}</div>
                    <div className="text-[#475569]">
                      {rec.organization} • {rec.type} • {rec.state} • Last Date:{' '}
                      {rec.lastDate || 'Ongoing / Not specified'}
                    </div>
                  </div>
                  <a
                    href={rec.officialWebsite || rec.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                  >
                    Official Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="mt-2 text-[#475569]">{rec.description}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminVerificationPage() {
  const [queue, setQueue] = useState<VerificationQueueItem[]>([]);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editOfficialUrl, setEditOfficialUrl] = useState('');

  const load = () => {
    adminService
      .getVerificationQueue()
      .then((res) => setQueue(res.items))
      .catch(() => undefined);
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (item: VerificationQueueItem) => {
    setEditingItemId(item.id);
    setEditTitle(item.proposedData.title || '');
    setEditDeadline(item.proposedData.applicationDeadline || '');
    setEditOfficialUrl(item.proposedData.officialUrl || item.sourceUrl || '');
  };

  const saveEdit = async (id: string) => {
    try {
      await adminService.editVerificationDraft(id, {
        title: editTitle,
        applicationDeadline: editDeadline || undefined,
        officialUrl: editOfficialUrl,
      });
      toast.success('Draft updated');
      setEditingItemId(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save edit');
    }
  };

  const decide = async (id: string, decision: 'approved' | 'rejected' | 'needs_correction') => {
    try {
      await adminService.decideVerification(id, decision);
      toast.success(`Queue item marked ${decision}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Decision failed');
    }
  };

  return (
    <div className="space-y-5">
      <SeoHead title="Data Verification Queue" description="Review imported records." noIndex />
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-extrabold">Data Verification Panel</h1>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="rounded-card border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
          No items waiting in the verification queue. Run AI Data Management or Data Imports to stage records.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <div key={item.id} className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E]">
                    {item.status} • {item.targetType}
                  </span>
                  <h2 className="mt-1 font-heading text-base font-bold">
                    {item.proposedData.title || 'Untitled Draft'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                    <span>Source: {item.sourceOrganization}</span>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                    >
                      Open Official Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {item.status === 'pending' ? (
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 font-semibold"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(item.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(item.id, 'needs_correction')}
                      className="rounded-xl border border-amber-400 px-3 py-1.5 font-semibold text-amber-700"
                    >
                      Request Correction
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(item.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#DC2626] px-3 py-1.5 font-semibold text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                ) : null}
              </div>

              {editingItemId === item.id ? (
                <div className="mt-3 grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-3">
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Title"
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                  />
                  <input
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                  />
                  <input
                    value={editOfficialUrl}
                    onChange={(e) => setEditOfficialUrl(e.target.value)}
                    placeholder="Official URL"
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                  />
                  <div className="flex gap-2 sm:col-span-3">
                    <button
                      type="button"
                      onClick={() => saveEdit(item.id)}
                      className="rounded-lg bg-[#0F766E] px-4 py-1.5 font-semibold text-white"
                    >
                      Save Edits
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingItemId(null)}
                      className="rounded-lg border border-[#E2E8F0] px-4 py-1.5 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="mt-3 rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#475569]">
                <strong>Changed Fields:</strong> {item.changedFields.join(', ') || 'New record'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminNotificationsPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetState, setTargetState] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await adminService.broadcastNotification({
        title,
        body,
        targetState: targetState || undefined,
      });
      toast.success(`Dispatched to ${res.delivered} opted-in user(s)`);
      setTitle('');
      setBody('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Broadcast failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Notification Broadcast" description="Send alerts to opted-in users." noIndex />
      <h1 className="font-heading text-2xl font-extrabold">Notification Management</h1>
      <form onSubmit={handleSend} className="max-w-2xl space-y-4 rounded-card border border-[#E2E8F0] bg-white p-6 shadow-soft">
        <input
          required
          placeholder="Notification Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
        />
        <input
          placeholder="Target State (optional, e.g. Uttar Pradesh)"
          value={targetState}
          onChange={(e) => setTargetState(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
        />
        <textarea
          required
          rows={4}
          placeholder="Notification body..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
        />
        {title || body ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
            <div className="font-bold text-[#0F766E]">Preview: {title}</div>
            <div className="mt-1 text-[#475569]">{body}</div>
          </div>
        ) : null}
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white"
        >
          <Send className="h-4 w-4" />
          {sending ? 'Sending...' : 'Send to Opted-In Users'}
        </button>
      </form>
    </div>
  );
}

export function AdminSimpleCollectionPage({ kind }: { kind: 'categories' | 'feedback' | 'logs' | 'settings' }) {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);

  useEffect(() => {
    if (kind === 'logs') adminService.getActivityLogs().then((r) => setLogs(r.logs)).catch(() => undefined);
    if (kind === 'feedback') adminService.getFeedback().then((r) => setFeedback(r.items)).catch(() => undefined);
  }, [kind]);

  if (kind === 'categories') {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-extrabold">Categories</h1>
        <div className="grid gap-3 md:grid-cols-2">
          {DEFAULT_CATEGORIES.map((c) => (
            <div key={c.id} className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft">
              <div className="font-heading text-sm font-bold">{c.name}</div>
              <div className="text-xs text-[#475569]">{c.nameHi}</div>
              <div className="mt-1 text-xs text-[#475569]">{c.description}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'feedback') {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-extrabold">User Feedback & Data Corrections</h1>
        {feedback.length === 0 ? (
          <p className="text-sm text-[#475569]">No feedback submissions loaded from Firestore.</p>
        ) : (
          feedback.map((f) => (
            <div key={f.id} className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft text-xs">
              <div className="font-bold text-[#0F172A]">{f.subject} ({f.category})</div>
              <div className="text-[#475569]">From: {f.name} &lt;{f.email}&gt;</div>
              <p className="mt-2 text-sm text-[#0F172A]">{f.message}</p>
            </div>
          ))
        )}
      </div>
    );
  }

  if (kind === 'logs') {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-extrabold">Privileged Admin Activity Logs</h1>
        <div className="rounded-card border border-[#E2E8F0] bg-white p-4 shadow-soft space-y-2 text-xs">
          {logs.length === 0 ? (
            <p className="text-[#475569]">No audit logs fetched yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="flex flex-wrap justify-between border-b border-[#E2E8F0] pb-2">
                <span>
                  <strong>{l.action}</strong> • {l.targetCollection}/{l.recordId} by {l.adminEmail || l.adminId}
                </span>
                <span className="text-[#475569]">{formatDateIST(l.timestamp)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-extrabold">Platform Security & Integration Settings</h1>
      <div className="rounded-card border border-[#E2E8F0] bg-white p-6 shadow-soft text-sm space-y-3">
        <div className="flex items-center gap-2 font-semibold text-[#0F766E]">
          <ShieldAlert className="h-5 w-5" />
          Secrets & Billing Guardrails
        </div>
        <p className="text-xs text-[#475569]">
          Gemini API, Resend API, and Firebase Admin credentials are isolated on the backend server. Paid
          services are never enabled automatically—configure secrets in Firebase Secret Manager or
          <code> functions/.env</code>.
        </p>
      </div>
    </div>
  );
}
