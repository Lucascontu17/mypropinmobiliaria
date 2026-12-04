import { useState, useEffect, useCallback } from 'react';
import { useApi } from './useApi';
import { useAuth, useUser } from '@clerk/clerk-react';

/**
 * useActiveAddons — Fetches and caches the list of active add-on names
 * for the current agency. Called once globally and cached for the session.
 */

export interface Addon {
  id: string;
  nombre: string;
  descripcion: string;
  costo_mensual: number;
  is_acquired: boolean;
  icon_tag?: string;
}

let globalCache: { key: string; list: Addon[] } | null = null;

export function useActiveAddons() {
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const { apiFetch } = useApi();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const cacheKey = (user?.publicMetadata?.inmobiliaria_id as string) || '';

  useEffect(() => {
    if (!isSignedIn || !cacheKey) return;
    // Invalidar la cache si cambió el tenant (evita fuga de estado entre inmobiliarias).
    if (globalCache && globalCache.key === cacheKey) {
      setAddons(globalCache.list);
      setLoading(false);
      return;
    }

    let cancelled = false;

    apiFetch('/marketplace/my-addons')
      .then((res: any) => {
        if (cancelled) return;
        const list: Addon[] = res?.addons || [];
        globalCache = { key: cacheKey, list };
        setAddons(list);
      })
      .catch((err: any) => {
        console.error('[useActiveAddons] Failed to fetch:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [isSignedIn, cacheKey, apiFetch]);

  const hasAddon = useCallback(
    (name: string) => addons.some(a => a.nombre === name && a.is_acquired),
    [addons]
  );

  const getAddonPrice = useCallback(
    (name: string) => addons.find(a => a.nombre === name)?.costo_mensual || 0,
    [addons]
  );

  return { addons, loading, hasAddon, getAddonPrice };
}
