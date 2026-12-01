import { treaty } from '@elysiajs/eden';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useMemo, useState, useEffect, useRef } from 'react';

// NOTA: La API (mypropAPI) aun no publica sus tipos como paquete 'mypropapi'.
// Mientras tanto Eden no puede inferir las rutas y cae en el tipo de fallback
// "Please install Elysia before using Eden". Por eso los clientes se tipan como any.
const API_BASE = import.meta.env.VITE_API_URL || 'https://api.zonatia.com';

// Alerta de seguridad para entorno Staging/Prod con API apuntando a Localhost
if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && API_BASE.includes('localhost')) {
  console.warn(`[SECURITY-EDEN] High risk detected: Frontend is running on "${window.location.hostname}" but VITE_API_URL is pointing to "${API_BASE}". API calls will fail.`);
}

export const BASE_URL = API_BASE.replace(/\/v1$/, '').replace(/\/api$/, '').replace(/\/$/, '');
const FULL_API_URL = `${BASE_URL}/api/v1`;

/**
 * Eden Client (Constant instance)
 * Usa el token en memoria (inyectado por useEden/ProtectedRoute) para los
 * casos en que no se puede usar un hook (mapsService, fetcher).
 */
// Token en memoria (sin localStorage) para consumidores no-hook (mapsService, fetcher).
// Evita exponer el JWT en localStorage (superficie XSS) y mantiene el token fresco.
let memoryToken: string | null = null;
export const setMemoryToken = (token: string | null) => { memoryToken = token; };

export const api: any = treaty(FULL_API_URL, {
    async headers() {
        const isDev = import.meta.env.DEV;
        let region = 'AR';
        const token = memoryToken;

        if (!isDev) {
            region = localStorage.getItem('zonatia_audit_region') || 'AR';
        }

        return {
            'x-region': region,
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        };
    },
    fetch: {
        credentials: 'include'
    }
} as any);

/**
 * useEden hook
 * Pre-fetches the Clerk token synchronously and passes it as a plain
 * headers object to bypass Eden 1.2.0's broken async headers support.
 */
export function useEden() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [token, setToken] = useState<string | null>(null);
  const lastTokenRef = useRef<string | null>(null);

  // Pre-fetch the token as soon as Clerk is ready and refresh it before it expires
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    const fetchToken = () => {
      getToken({ template: 'zonatia-session' }).then(t => {
        if (t) {
          console.log('[EDEN] Token cached in memory (no localStorage)');
          setMemoryToken(t);
          // Solo re-renderizar/recrear el cliente cuando el token realmente cambió.
          if (t !== lastTokenRef.current) {
            lastTokenRef.current = t;
            setToken(t);
          }
        }
      });
    };

    if (isLoaded && isSignedIn) {
      fetchToken(); // Initial fetch
      // Refresh the token every 50 seconds (Clerk tokens expire in 60s)
      interval = setInterval(fetchToken, 50000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [getToken, isLoaded, isSignedIn]);

  // Recreate the Eden client whenever the token or specific metadata changes
  const region = (user?.publicMetadata?.country_code as string) || 
                 localStorage.getItem('zonatia_audit_region') || 'AR';
  const inmobiliariaId = (user?.publicMetadata?.inmobiliaria_id as string) || '';

  const client: any = useMemo(() => {
    return treaty(FULL_API_URL, {
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        'x-inmobiliaria-id': inmobiliariaId,
        'x-region': region,
      },
      fetch: {
        credentials: 'include'
      }
    } as any);
  }, [token, region, inmobiliariaId]);

  return {
    client,
    isReady: isLoaded && !!token,
    token
  };
}