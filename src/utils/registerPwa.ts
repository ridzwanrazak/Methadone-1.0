export interface SwEligibilityInput {
  hasServiceWorker: boolean;
  isEmbeddedIframe: boolean;
}

export interface SwPreflightResponse {
  ok: boolean;
  redirected: boolean;
  type: string;
  status: number;
  contentType: string | null;
}

export function canAttemptServiceWorkerRegistration(input: SwEligibilityInput): boolean {
  return input.hasServiceWorker && !input.isEmbeddedIframe;
}

export function isValidServiceWorkerScriptResponse(res: SwPreflightResponse): boolean {
  if (res.redirected || res.type === 'opaqueredirect') return false;
  if (!res.ok || res.status < 200 || res.status >= 300) return false;
  if (res.contentType && !res.contentType.toLowerCase().includes('javascript')) {
    return false;
  }
  return true;
}

function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function registerServiceWorkerSafely(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const eligible = canAttemptServiceWorkerRegistration({
    hasServiceWorker: 'serviceWorker' in navigator,
    isEmbeddedIframe: isRunningInIframe(),
  });

  if (!eligible) {
    return false;
  }

  const swUrl = import.meta.env?.DEV ? '/dev-sw.js?dev-sw' : '/sw.js';

  try {
    const response = await fetch(swUrl, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'manual',
    });

    const valid = isValidServiceWorkerScriptResponse({
      ok: response.ok,
      redirected: response.redirected,
      type: response.type,
      status: response.status,
      contentType: response.headers.get('content-type'),
    });

    if (!valid) {
      return false;
    }

    const {registerSW} = await import('virtual:pwa-register');
    registerSW({
      immediate: true,
      onRegisterError() {
        // Ignore registration errors silently in restricted preview environments
      },
    });
    return true;
  } catch {
    return false;
  }
}
