import React, { useState, useEffect } from 'react';
import {
  Rocket,
  Check,
  AlertCircle,
  RefreshCw,
  Database,
  Globe,
  Key,
  HardDrive,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  ExternalLink,
  Radio,
  Send,
  CheckCircle2,
  Settings as SettingsIcon,
  Zap,
  Lock,
  Activity,
  Briefcase,
} from 'lucide-react';
import { getStoredDeployHookUrl, setStoredDeployHookUrl, triggerCloudflareDeploy } from '../lib/cloudflare';
import { isSupabaseConfigured } from '../lib/supabase';
import { isGitHubConfigured } from '../lib/github';
import { HelpTooltip } from '../components/ui/HelpTooltip';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { deployRateLimiter } from '../lib/rate-limiter';
import { validateInput, cloudflareDeployHookSchema } from '../lib/validation-schemas';
import { useToast } from '../components/ui/Toast';
import {
  INDEXNOW_KEY,
  INDEXNOW_HOST,
  submitToIndexNow,
  pingSearchEngines,
  type IndexingResult,
} from '../lib/indexing';
import type { User } from '@supabase/supabase-js';

export const Settings: React.FC<{ user?: User }> = ({ user }) => {
  const toast = useToast();

  // Advanced toggle
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Cloudflare State (Main Site)
  const [hookUrl, setHookUrl] = useState('');
  const [cfSaved, setCfSaved] = useState(false);
  const [cfTesting, setCfTesting] = useState(false);
  const [cfTestResult, setCfTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [cfRateLimited, setCfRateLimited] = useState(false);

  // Cloudflare State (Career Portal)
  const [careerHookUrl, setCareerHookUrl] = useState('');
  const [careerCfSaved, setCareerCfSaved] = useState(false);
  const [careerCfTesting, setCareerCfTesting] = useState(false);
  const [careerCfTestResult, setCareerCfTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // One-click quick deploy state
  const [quickDeploying, setQuickDeploying] = useState(false);
  const [quickDeployResult, setQuickDeployResult] = useState<{ success: boolean; message: string } | null>(null);
  const [quickDeployingCareer, setQuickDeployingCareer] = useState(false);
  const [quickDeployCareerResult, setQuickDeployCareerResult] = useState<{ success: boolean; message: string } | null>(null);
  const [deployRateInfo, setDeployRateInfo] = useState({
    attempts: 0,
    maxAttempts: 60,
    remainingAttempts: 60,
    isBlocked: false,
  });
  const [careerRateInfo, setCareerRateInfo] = useState({
    attempts: 0,
    maxAttempts: 60,
    remainingAttempts: 60,
    isBlocked: false,
  });

  // IndexNow & Search Engine Indexing State
  const [indexingRunning, setIndexingRunning] = useState(false);
  const [manualUrlInput, setManualUrlInput] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [indexingResult, setIndexingResult] = useState<IndexingResult | null>(null);

  useEffect(() => {
    setHookUrl(getStoredDeployHookUrl('main'));
    setCareerHookUrl(getStoredDeployHookUrl('career'));
    updateUserStatus();
  }, [user?.id]);

  const updateUserStatus = () => {
    const userIdentifier = user?.id || 'anonymous';
    const mainStatus = deployRateLimiter.getStatus(`deploy_main_${userIdentifier}`);
    const careerStatus = deployRateLimiter.getStatus(`deploy_career_${userIdentifier}`);
    setDeployRateInfo(mainStatus);
    setCareerRateInfo(careerStatus);
    setCfRateLimited(mainStatus.isBlocked);
  };

  const handleSaveCf = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateInput(
      cloudflareDeployHookSchema,
      { url: hookUrl.trim() },
      'CloudflareHookMain'
    );
    
    if (!validation.success) {
      toast.error('Validasi Gagal', validation.error);
      return;
    }
    
    setStoredDeployHookUrl(hookUrl, 'main');
    setCfSaved(true);
    toast.success('Pengaturan Tersimpan', 'Jalur pembaruan Website Utama (binaproject.id) telah diperbarui.');
    setTimeout(() => setCfSaved(false), 3000);
  };

  const handleSaveCareerCf = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateInput(
      cloudflareDeployHookSchema,
      { url: careerHookUrl.trim() },
      'CloudflareHookCareer'
    );

    if (!validation.success) {
      toast.error('Validasi Gagal', validation.error);
      return;
    }

    setStoredDeployHookUrl(careerHookUrl, 'career');
    setCareerCfSaved(true);
    toast.success('Pengaturan Tersimpan', 'Jalur pembaruan Portal Karir (karir.binaproject.id) telah diperbarui.');
    setTimeout(() => setCareerCfSaved(false), 3000);
  };

  const handleQuickDeploy = async () => {
    if (!user?.id) {
      setQuickDeployResult({ success: false, message: 'User tidak terautentikasi.' });
      return;
    }

    setQuickDeploying(true);
    setQuickDeployResult(null);
    
    try {
      const res = await triggerCloudflareDeploy(hookUrl, user.id, 'main');
      updateUserStatus();
      if (res.success) {
        toast.success(
          'Permintaan Update Terkirim',
          res.message
        );
      } else {
        toast.error('Gagal Memperbarui Website Utama', res.message);
      }
      setQuickDeployResult(res);
    } finally {
      setQuickDeploying(false);
    }
  };

  const handleQuickDeployCareer = async () => {
    if (!user?.id) {
      setQuickDeployCareerResult({ success: false, message: 'User tidak terautentikasi.' });
      return;
    }

    setQuickDeployingCareer(true);
    setQuickDeployCareerResult(null);

    try {
      const res = await triggerCloudflareDeploy(careerHookUrl, user.id, 'career');
      updateUserStatus();
      if (res.success) {
        toast.success(
          'Permintaan Update Karir Terkirim',
          res.message
        );
      } else {
        toast.error('Gagal Memperbarui Portal Karir', res.message);
      }
      setQuickDeployCareerResult(res);
    } finally {
      setQuickDeployingCareer(false);
    }
  };

  const handleTestDeploy = async () => {
    setCfTesting(true);
    setCfTestResult(null);
    try {
      const res = await triggerCloudflareDeploy(hookUrl, user?.id, 'main');
      updateUserStatus();
      setCfTestResult(res);
      if (res.success) {
        toast.success('Trigger Website Utama Terkirim', res.message);
      } else {
        toast.error('Trigger Website Utama Gagal', res.message);
      }
    } finally {
      setCfTesting(false);
    }
  };

  const handleTestCareerDeploy = async () => {
    setCareerCfTesting(true);
    setCareerCfTestResult(null);
    try {
      const res = await triggerCloudflareDeploy(careerHookUrl, user?.id, 'career');
      updateUserStatus();
      setCareerCfTestResult(res);
      if (res.success) {
        toast.success('Trigger Portal Karir Terkirim', res.message);
      } else {
        toast.error('Trigger Portal Karir Gagal', res.message);
      }
    } finally {
      setCareerCfTesting(false);
    }
  };

  const handleBroadcastAll = async () => {
    setIndexingRunning(true);
    setIndexingResult(null);
    try {
      const corePages = [
        '/',
        '/tentang-kami',
        '/layanan',
        '/portfolio',
        '/blog',
        '/kontak',
      ];
      const res = await submitToIndexNow(corePages);
      await pingSearchEngines();
      setIndexingResult(res);

      if (res.success) {
        toast.success(
          'IndexNow & Ping Berhasil',
          `6 halaman utama dikirim ke Bing, Yandex, dan ping sitemap ke Google.`
        );
      } else {
        toast.error('Gagal Mengirim ke IndexNow', res.message);
      }
    } catch (err: any) {
      toast.error('Kesalahan Indexing', err?.message || 'Gagal mengirim sinyal indeks.');
    } finally {
      setIndexingRunning(false);
    }
  };

  const handleManualIndexNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualUrlInput.trim()) return;

    setManualSubmitting(true);
    setIndexingResult(null);
    try {
      const res = await submitToIndexNow([manualUrlInput.trim()]);
      await pingSearchEngines();
      setIndexingResult(res);

      if (res.success) {
        toast.success(
          'IndexNow Terkirim',
          `URL berhasil dikirim ke IndexNow (${res.status === 202 ? '202 Accepted' : '200 OK'}).`
        );
        setManualUrlInput('');
      } else {
        toast.error('IndexNow Ditolak', res.message);
      }
    } catch (err: any) {
      toast.error('Kesalahan Indexing', err?.message || 'Gagal menghubungi IndexNow.');
    } finally {
      setManualSubmitting(false);
    }
  };

  const ghActive = isGitHubConfigured();

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-lg bg-[#1B365D] text-white shadow-2xs">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <h1 className="text-xl md:text-2xl font-semibold text-slate-900 tracking-tight">
              Pengaturan & Publikasi Website
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pusat kendali publikasi website live, pengindeksan instan mesin pencari, dan integrasi sistem.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://binaproject.id"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs"
          >
            <span>Buka Website Publik</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </div>

      {/* 2. Main 2-Column Grid (Left Controls: 7 cols, Right Monitor: 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ================= LEFT COLUMN ================= */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Perbarui Website Live */}
          <Card className="rounded-xl border border-slate-200/80 bg-white shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-slate-100 text-[#1B365D]">
                    <Rocket className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      Perbarui Website Live
                      <HelpTooltip content="Menerbitkan seluruh perubahan portofolio, artikel, atau kontak agar langsung tampil di website publik dalam ~45 detik." />
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500">
                      Perbarui tampilan website publik dengan konten data terbaru
                    </CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-1 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Tekan tombol di bawah setelah menambah atau memperbarui konten agar perubahan langsung ditayangkan ke pengunjung website.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleQuickDeploy}
                  disabled={quickDeploying || cfRateLimited}
                  className={`inline-flex items-center justify-center gap-2 px-5 h-9 rounded-lg font-semibold text-xs transition-all shadow-xs cursor-pointer active:scale-95 ${
                    cfRateLimited
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-[#1B365D] hover:bg-[#132845] text-white'
                  }`}
                >
                  {quickDeploying ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Rocket className="w-3.5 h-3.5" />
                  )}
                  <span>{quickDeploying ? 'Memperbarui Web Utama...' : 'Perbarui Website Utama'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickDeployCareer}
                  disabled={quickDeployingCareer || careerRateInfo.isBlocked}
                  className={`inline-flex items-center justify-center gap-2 px-5 h-9 rounded-lg font-semibold text-xs transition-all shadow-xs cursor-pointer active:scale-95 border ${
                    careerRateInfo.isBlocked
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed shadow-none'
                      : 'bg-white hover:bg-slate-50 text-[#1B365D] border-[#1B365D]/30'
                  }`}
                >
                  {quickDeployingCareer ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Briefcase className="w-3.5 h-3.5" />
                  )}
                  <span>{quickDeployingCareer ? 'Memperbarui Karir...' : 'Perbarui Portal Karir'}</span>
                </button>
              </div>

              {/* Rate Limit Warning */}
              {(cfRateLimited || careerRateInfo.isBlocked) && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
                  <div>
                    <strong className="font-semibold block mb-0.5">Batas Pembaruan Sementara Tercapai</strong>
                    Silakan tunggu beberapa saat sebelum memperbarui target yang terkunci kembali.
                  </div>
                </div>
              )}

              {/* Feedback Alert (Main) */}
              {quickDeployResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-center gap-2.5 border animate-in fade-in-50 ${
                    quickDeployResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {quickDeployResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{quickDeployResult.message}</span>
                </div>
              )}

              {/* Feedback Alert (Career) */}
              {quickDeployCareerResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-center gap-2.5 border animate-in fade-in-50 ${
                    quickDeployCareerResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {quickDeployCareerResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{quickDeployCareerResult.message}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2: Pengindeksan Instan Mesin Pencari (IndexNow) */}
          <Card className="rounded-xl border border-slate-200/80 bg-white shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      Pemberitahuan ke Mesin Pencari
                      <HelpTooltip content="Memberitahu Google dan Bing secara langsung agar halaman artikel atau portofolio baru lebih cepat muncul di hasil pencarian." />
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500">
                      Kirim pemberitahuan halaman baru ke Google, Bing, dan mesin pencari
                    </CardDescription>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <Activity className="w-3 h-3 text-emerald-600" />
                  Pemberitahuan Aktif
                </span>
              </div>
            </CardHeader>

            <CardContent className="pt-1 space-y-4">
              <div className="p-3 rounded-lg bg-slate-50 flex items-center justify-between gap-3 text-xs border border-slate-200/60">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Kunci Verifikasi Domain
                  </span>
                  <span className="font-mono text-slate-700 font-semibold text-xs">
                    {INDEXNOW_KEY}
                  </span>
                </div>
                <a
                  href={`https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#1B365D] hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Cek Berkas Verifikasi</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Quick Actions & URL Form */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={handleBroadcastAll}
                    disabled={indexingRunning}
                    className="inline-flex items-center gap-2 px-4 h-9 rounded-lg bg-[#1B365D] hover:bg-[#132845] text-white text-xs font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {indexingRunning ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{indexingRunning ? 'Mengirim...' : 'Kirim Seluruh Halaman Utama'}</span>
                  </button>

                  <span className="text-[11px] text-slate-400">
                    Beranda, Layanan, Portofolio, Blog, Kontak
                  </span>
                </div>

                {/* Manual URL Submit Form */}
                <form onSubmit={handleManualIndexNow} className="flex flex-col sm:flex-row gap-2 pt-1">
                  <Input
                    type="text"
                    placeholder="Contoh: /blog/tips-kitchen-set atau /portfolio/villa-batu"
                    value={manualUrlInput}
                    onChange={(e) => setManualUrlInput(e.target.value)}
                    className="text-xs font-mono h-9 flex-1 rounded-lg px-3 border-slate-200"
                  />
                  <button
                    type="submit"
                    disabled={manualSubmitting || !manualUrlInput.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    {manualSubmitting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Kirim Halaman</span>
                  </button>
                </form>
              </div>

              {/* Indexing Feedback Result */}
              {indexingResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-start gap-2.5 border animate-in fade-in-50 ${
                    indexingResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {indexingResult.success ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-semibold">{indexingResult.message}</p>
                    {indexingResult.urls.length > 0 && (
                      <p className="text-[11px] text-slate-600 font-mono">
                        URL: {indexingResult.urls.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 3: Advanced Webhook Configuration */}
          <Card className="rounded-xl bg-slate-50/70 border border-slate-200 shadow-2xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-slate-200 text-slate-700">
                    <Key className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      Pengaturan Integrasi Teknis (Khusus Tim IT)
                      <HelpTooltip content="Tautan integrasi server publikasi website. Hanya diubah oleh administrator atau tim IT teknis." />
                    </CardTitle>
                    <CardDescription className="text-[11px] text-slate-500">
                      Tautan integrasi server pembaruan website otomatis
                    </CardDescription>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer shadow-2xs"
                >
                  <span>{showAdvanced ? 'Tutup' : 'Buka'}</span>
                  {showAdvanced ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
              </div>
            </CardHeader>

            {showAdvanced && (
              <CardContent className="pt-2 space-y-4 animate-in fade-in-50 duration-200">
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">
                    Pengaturan database dan penyimpanan foto telah diamankan otomatis oleh sistem.
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs space-y-3">
                  <form onSubmit={handleSaveCf} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Deploy Hook — Website Utama (binaproject.id)
                      </label>
                      <Input
                        type="url"
                        value={hookUrl}
                        onChange={(e) => setHookUrl(e.target.value)}
                        placeholder="https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/..."
                        className="font-mono text-xs h-9 rounded-lg"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#132845] text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
                      >
                        {cfSaved && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        <span>{cfSaved ? 'Tersimpan' : 'Simpan Tautan'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleTestDeploy}
                        disabled={cfTesting || !hookUrl.trim()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {cfTesting ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Rocket className="w-3.5 h-3.5 text-slate-600" />
                        )}
                        <span>{cfTesting ? 'Menguji...' : 'Uji Pembaruan'}</span>
                      </button>
                    </div>
                  </form>

                  {cfTestResult && (
                    <div
                      className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
                        cfTestResult.success
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      {cfTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      )}
                      <span>{cfTestResult.message}</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs space-y-3">
                  <form onSubmit={handleSaveCareerCf} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Deploy Hook — Portal Karir (karir.binaproject.id)
                      </label>
                      <Input
                        type="url"
                        value={careerHookUrl}
                        onChange={(e) => setCareerHookUrl(e.target.value)}
                        placeholder="https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/..."
                        className="font-mono text-xs h-9 rounded-lg"
                      />
                      <p className="text-[11px] text-slate-500">
                        Salin dari project Cloudflare Pages <strong>binaproject-career</strong> → Settings → Builds &amp; deployments → Deploy hooks.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#132845] text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
                      >
                        {careerCfSaved && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        <span>{careerCfSaved ? 'Tersimpan' : 'Simpan Hook Karir'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleTestCareerDeploy}
                        disabled={careerCfTesting || !careerHookUrl.trim()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {careerCfTesting ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Briefcase className="w-3.5 h-3.5 text-slate-600" />
                        )}
                        <span>{careerCfTesting ? 'Menguji...' : 'Uji Hook Karir'}</span>
                      </button>
                    </div>
                  </form>

                  {careerCfTestResult && (
                    <div
                      className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
                        careerCfTestResult.success
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      {careerCfTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      )}
                      <span>{careerCfTestResult.message}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        </div>

        {/* ================= RIGHT COLUMN: MONITORING & HEALTH ================= */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-4">
          {/* Card 1: Kuota & Deploy Monitor */}
          <Card className="rounded-xl bg-[#1B365D] text-white border border-[#1B365D] p-4 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="font-semibold text-xs text-white">Kuota Pembaruan Website</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  deployRateInfo.isBlocked
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {deployRateInfo.isBlocked ? (
                  <>
                    <Lock className="w-3 h-3 text-rose-400" />
                    Terkunci
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Aktif
                  </>
                )}
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-slate-300">Web Utama (per jam):</span>
                  <span className="font-mono font-semibold text-emerald-400 text-sm">
                    {deployRateInfo.remainingAttempts}{' '}
                    <span className="text-xs text-slate-400">/ {deployRateInfo.maxAttempts}</span>
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, (deployRateInfo.remainingAttempts / Math.max(1, deployRateInfo.maxAttempts)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-slate-300">Portal Karir (per jam):</span>
                  <span className="font-mono font-semibold text-emerald-400 text-sm">
                    {careerRateInfo.remainingAttempts}{' '}
                    <span className="text-xs text-slate-400">/ {careerRateInfo.maxAttempts}</span>
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, (careerRateInfo.remainingAttempts / Math.max(1, careerRateInfo.maxAttempts)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed pt-0.5">
                Batasan ini dipisah per domain agar pembaruan website utama tidak menghambat pembaruan lowongan karir.
              </p>
            </div>
          </Card>

          {/* Card 2: Status Koneksi Layanan */}
          <Card className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-slate-100 text-[#1B365D]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-800">
                  Status Koneksi Sistem
                </h3>
              </div>
              <span className="inline-flex items-center text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                Terkoneksi
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Row 1: GitHub Media Storage */}
              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-white shadow-2xs text-slate-700">
                    <HardDrive className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-xs">Penyimpanan Foto</p>
                    <p className="text-[11px] text-slate-500">Penyimpanan Media Gambar</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    ghActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {ghActive ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Terhubung
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      Perlu Dihubungkan
                    </>
                  )}
                </span>
              </div>

              {/* Row 2: Supabase Database */}
              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-white shadow-2xs text-slate-700">
                    <Database className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-xs">Penyimpanan Data Konten</p>
                    <p className="text-[11px] text-slate-500">Database Pusat</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    isSupabaseConfigured
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {isSupabaseConfigured ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Online
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-rose-600" />
                      Terputus
                    </>
                  )}
                </span>
              </div>

              {/* Row 3: Cloudflare Pages (Main Site) */}
              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-white shadow-2xs text-slate-700">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-xs">Server Website Utama</p>
                    <p className="text-[11px] text-slate-500">binaproject.id</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    hookUrl.trim()
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {hookUrl.trim() ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Siap
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      Belum Diatur
                    </>
                  )}
                </span>
              </div>

              {/* Row 4: Cloudflare Pages (Career Portal) */}
              <div className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-white shadow-2xs text-slate-700">
                    <Briefcase className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-xs">Server Portal Karir</p>
                    <p className="text-[11px] text-slate-500">karir.binaproject.id</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    careerHookUrl.trim()
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {careerHookUrl.trim() ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Siap
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      Belum Diatur
                    </>
                  )}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
