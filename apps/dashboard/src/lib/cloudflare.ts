/**
 * Cloudflare Pages Deploy Hook Trigger Utility
 * Sends a POST request to Cloudflare to automatically rebuild static sites
 * (main site: binaproject.id, career portal: karir.binaproject.id)
 * so newly published content and sitemaps are live within ~45s.
 */

import { deployRateLimiter } from './rate-limiter';

export type DeployTarget = 'main' | 'career';

const HOOK_CONFIG: Record<
  DeployTarget,
  {
    storageKey: string;
    envKey: 'VITE_CLOUDFLARE_DEPLOY_HOOK_URL' | 'VITE_CLOUDFLARE_CAREER_DEPLOY_HOOK_URL';
    label: string;
  }
> = {
  main: {
    storageKey: 'bina_cf_deploy_hook',
    envKey: 'VITE_CLOUDFLARE_DEPLOY_HOOK_URL',
    label: 'Website Utama (binaproject.id)',
  },
  career: {
    storageKey: 'bina_cf_career_deploy_hook',
    envKey: 'VITE_CLOUDFLARE_CAREER_DEPLOY_HOOK_URL',
    label: 'Portal Karir (karir.binaproject.id)',
  },
};

export function getDeployTargetLabel(target: DeployTarget = 'main'): string {
  return HOOK_CONFIG[target].label;
}

export function getStoredDeployHookUrl(target: DeployTarget = 'main'): string {
  const { storageKey, envKey } = HOOK_CONFIG[target];
  const envUrl = import.meta.env[envKey] || '';
  let localUrl = '';
  try {
    localUrl = localStorage.getItem(storageKey) || '';
  } catch {
    localUrl = '';
  }
  return (localUrl || envUrl).trim();
}

export function setStoredDeployHookUrl(url: string, target: DeployTarget = 'main'): void {
  const trimmed = url.trim();
  const { storageKey } = HOOK_CONFIG[target];
  if (!trimmed) {
    localStorage.removeItem(storageKey);
    return;
  }
  localStorage.setItem(storageKey, trimmed);
}

export async function triggerCloudflareDeploy(
  overrideUrl?: string,
  userId?: string,
  target: DeployTarget = 'main'
): Promise<{ success: boolean; message: string; timestamp?: string }> {
  const { label } = HOOK_CONFIG[target];
  const hookUrl = (overrideUrl ?? getStoredDeployHookUrl(target)).trim();

  if (!hookUrl) {
    return {
      success: false,
      message: `Tautan integrasi pembaruan ${label} belum dikonfigurasi di menu Pengaturan.`,
    };
  }

  // Rate limiting check (skipped in development mode), isolated per target
  if (!import.meta.env.DEV) {
    const userIdentifier = userId || 'anonymous';
    const rateStatus = await deployRateLimiter.isAllowed(`deploy_${target}_${userIdentifier}`);

    if (!rateStatus.allowed) {
      const resetTime = new Date(rateStatus.blockedUntil!).toLocaleString('id-ID');
      return {
        success: false,
        message: `Terlalu sering melakukan pembaruan ${label}. Silakan coba lagi setelah ${resetTime}.`,
      };
    }
  }

  try {
    const response = await fetch(hookUrl, {
      method: 'POST',
      mode: 'no-cors',
    });

    // Cloudflare Deploy Hooks do not return CORS headers to browsers, so 'no-cors' yields
    // an opaque response (status: 0). HTTP 4xx/5xx cannot be inspected directly from the browser.
    if (response.ok || response.type === 'opaque') {
      return {
        success: true,
        message: `Permintaan publikasi ${label} telah dikirim (~45 detik). Jika tidak berubah, periksa log build Cloudflare Pages.`,
        timestamp: new Date().toLocaleTimeString('id-ID'),
      };
    }

    return {
      success: false,
      message: `Gagal memperbarui ${label}: respons tidak valid dari server publikasi.`,
    };
  } catch (err: any) {
    console.error(`Publishing webhook error (${target}):`, err);
    return {
      success: false,
      message: `Terjadi kendala jaringan saat menghubungi server publikasi ${label}: ${err?.message || 'Network error'}`,
    };
  }
}
