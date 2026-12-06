import React, { useState } from 'react';
import {
  Building2,
  ArrowRight,
  Lock,
  Mail,
  UserCheck,
  ShieldCheck,
  Video,
  Film,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { Profile } from '../types';

interface LoginViewProps {
  profiles: Profile[];
  onLoginSuccess: (token: string, profile: Profile) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ profiles, onLoginSuccess }) => {
  const [email, setEmail] = useState('manager@binaproject.id');
  const [password, setPassword] = useState('binasync2026');
  const [showManualForm, setShowManualForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal masuk ke sistem.');
      }
      onLoginSuccess(data.token, data.profile);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat masuk.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRoleSelect = async (targetEmail: string) => {
    setError(null);
    setEmail(targetEmail);
    setPassword('binasync2026');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: 'binasync2026' }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal memuat sesi peran.');
      }
      onLoginSuccess(data.token, data.profile);
    } catch (err: any) {
      setError(err.message || 'Gagal masuk dengan akun peran.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      const response = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          email: credential.user.email,
          fullName: credential.user.displayName,
          role: 'Manager',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal menyinkronkan akun Google.');
      }
      onLoginSuccess(idToken, data.profile);
    } catch (err: any) {
      if (err?.code === 'auth/unauthorized-domain') {
        setError(
          'Domain localhost belum didaftarkan di Firebase Console. Silakan gunakan tombol Masuk Cepat Peran Tim (1-Tap Access) di atas untuk langsung masuk.'
        );
      } else {
        setError(
          'Popup Google dibatalkan atau tidak tersedia di lingkungan ini. Silakan gunakan tombol Masuk Cepat Peran Tim di atas.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const roleCards = [
    {
      role: 'Manager',
      roleTitle: 'Arsitek Manager',
      email: 'manager@binaproject.id',
      name:
        profiles.find((p) => p.email === 'manager@binaproject.id')?.fullName ||
        'Ars. Hendra Wijaya',
      desc: 'Kelola proyek, validasi asistensi & kontrol seluruh alur',
      icon: ShieldCheck,
      badgeColor: 'bg-[#FFEDD5] text-[#C2410C] border-[#C2410C]/20',
      iconColor: 'bg-[#C2410C] text-white',
    },
    {
      role: 'Videographer',
      roleTitle: 'Videographer Lapangan',
      email: 'videographer@binaproject.id',
      name:
        profiles.find((p) => p.email === 'videographer@binaproject.id')?.fullName ||
        'Dimas Pratama',
      desc: 'Jadwal kunjungan syuting & setor raw footage Drive',
      icon: Video,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
      iconColor: 'bg-amber-700 text-white',
    },
    {
      role: 'Editor',
      roleTitle: 'Video Editor Studio',
      email: 'editor@binaproject.id',
      name:
        profiles.find((p) => p.email === 'editor@binaproject.id')?.fullName ||
        'Raka Mahendra',
      desc: 'Setor draft video cut & selesaikan catatan revisi',
      icon: Film,
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
      iconColor: 'bg-teal-700 text-white',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] bg-architect-grid flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-card border border-stone-200/90 p-5 sm:p-8">
        {/* Brand Header */}
        <div className="pb-6 border-b border-stone-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#C2410C] text-white flex items-center justify-center shadow-sm shrink-0">
              <Building2 className="w-5 h-5" strokeWidth={2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[20px] font-bold tracking-tight text-stone-900 block leading-none">
                  BinaSync
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                  Architectural Studio
                </span>
              </div>
              <span className="text-[12px] font-medium text-stone-500 mt-1 block">
                Construction Content Pipeline & Production Tracker
              </span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-stone-500 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-md">
            <span>v2.0</span>
          </div>
        </div>

        {/* Welcome Intro */}
        <div className="py-4">
          <h1 className="text-[16px] sm:text-[18px] font-semibold text-stone-900 leading-snug">
            Portal Sinkronisasi Alur Visual Proyek
          </h1>
          <p className="text-[13px] text-stone-600 mt-1 leading-relaxed">
            Pilih peran tim internal untuk langsung masuk tanpa perlu memasukkan kata sandi setiap saat.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium"
          >
            {error}
          </div>
        )}

        {/* 1-Tap Quick Role Select */}
        <div className="space-y-2.5 mb-5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Pilih Akses Cepat Peran Tim
            </span>
            <span className="text-[11px] font-medium text-[#C2410C] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 1-Tap Access
            </span>
          </div>

          {roleCards.map((item) => {
            const IconComponent = item.icon;
            const isSelected = email.toLowerCase() === item.email.toLowerCase();
            return (
              <button
                key={item.role}
                type="button"
                disabled={loading}
                onClick={() => handleQuickRoleSelect(item.email)}
                className={`w-full text-left p-3.5 rounded-xl transition-all flex items-center justify-between gap-3 border cursor-pointer active:scale-[0.99] group ${
                  isSelected
                    ? 'bg-[#FFEDD5]/30 border-[#C2410C] ring-1 ring-[#C2410C]/40 shadow-sm'
                    : 'bg-stone-50/70 hover:bg-stone-100/80 border-stone-200/90'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${item.iconColor}`}
                  >
                    <IconComponent className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13px] sm:text-[14px] font-semibold text-stone-900 truncate">
                        {item.name}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded border ${item.badgeColor}`}
                      >
                        {item.roleTitle}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-[12px] text-stone-600 truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <div className="w-7 h-7 rounded-lg bg-white border border-stone-200/80 text-stone-500 group-hover:text-[#C2410C] group-hover:border-[#C2410C]/40 flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Manual Email Login Accordion */}
        <div className="pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={() => setShowManualForm(!showManualForm)}
            className="w-full py-2 flex items-center justify-between text-left text-stone-600 hover:text-stone-900 text-[12px] font-medium cursor-pointer"
          >
            <span>Masuk manual dengan email & sandi</span>
            {showManualForm ? (
              <ChevronUp className="w-4 h-4 text-stone-500" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-500" strokeWidth={1.75} />
            )}
          </button>

          {showManualForm && (
            <form onSubmit={handleEmailLogin} className="space-y-3 mt-2 pt-2">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11px] font-medium text-stone-600 mb-1"
                >
                  Email Internal
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@binaproject.id"
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-medium text-stone-600 mb-1"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="pt-1 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <UserCheck className="w-4 h-4" strokeWidth={1.8} />
                  <span>{loading ? 'Memproses Sesi...' : 'Masuk ke Studio'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-[12px] font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Masuk dengan Google Workspace</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-5 mt-4 border-t border-stone-100 text-center">
          <p className="text-[11px] font-mono text-stone-400">
            BinaSync Architecture Platform · Sesi Persisten
          </p>
        </div>
      </div>
    </div>
  );
};
