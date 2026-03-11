// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { UserProfile, Outlet, Business } from '../types';
import { supabase } from '../services/supabase';
import { api } from '../services/api';

// -------------------- Types --------------------
interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  activeBusiness: Business | null;
  activeOutlet: Outlet | null;
  accessibleBusinesses: Business[];
  accessibleOutlets: Outlet[];
  isBootstrapped: boolean;

  login: (email: string, password?: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<{ user: any; session: any } | null>;
  resendVerification: (email: string) => Promise<void>;
  logout: () => Promise<void>;

  selectBusiness: (id: string) => void;
  addBusiness: (name: string) => Promise<boolean>;
  selectOutlet: (id: string) => void;

  checkPermission: (permission: string) => boolean;
  requestManagerOverride: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>(null!);

// -------------------- Storage Keys --------------------
const STORAGE = {
  businessId: 'orderin.activeBusinessId',
  outletId: 'orderin.activeOutletId',
};

const PROJECT_REF = 'hvpxvennidvkkblyyaoc';
const FALLBACK_SB_STORAGE_KEY = `sb-${PROJECT_REF}-orderin-pos-auth`;

// -------------------- Helpers --------------------
const safeString = (v: any, fallback = ''): string =>
  typeof v === 'string' ? v : v == null ? fallback : String(v);

const safeBool = (v: any, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);

const nowUnix = () => Math.floor(Date.now() / 1000);

const storageGet = (k: string) => {
  try {
    const v = localStorage.getItem(k);
    return v && v.trim() ? v : null;
  } catch {
    return null;
  }
};

const storageSet = (k: string, v: string | null) => {
  try {
    if (!v) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};

const storageClearAll = () => {
  storageSet(STORAGE.businessId, null);
  storageSet(STORAGE.outletId, null);
};

const withTimeout = async <T,>(p: Promise<T>, ms: number, label: string) => {
  return await Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timeout`)), ms)),
  ]);
};

// -------------------- Supabase session reader (robust) --------------------
type StoredSession = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  user?: any;
};

const isSessionLike = (x: any): x is StoredSession =>
  !!x && typeof x === 'object' && !!x.access_token && !!x.user && typeof x.expires_at === 'number';

const tryParseSessionFromRaw = (raw: string): StoredSession | null => {
  try {
    const parsed = JSON.parse(raw);

    // stored directly
    if (isSessionLike(parsed)) return parsed;

    // wrapped shapes
    const maybe =
      parsed?.currentSession ||
      parsed?.session ||
      parsed?.data?.session ||
      parsed?.value?.session ||
      parsed?.data?.currentSession ||
      null;

    if (isSessionLike(maybe)) return maybe;

    return null;
  } catch {
    return null;
  }
};

const readStoredSupabaseSession = (): StoredSession | null => {
  // 1) expected key
  try {
    const raw = localStorage.getItem(FALLBACK_SB_STORAGE_KEY);
    if (raw) {
      const s = tryParseSessionFromRaw(raw);
      if (s) return s;
    }
  } catch {}

  // 2) scan keys (handles storageKey mismatch)
  try {
    const keys = Object.keys(localStorage);
    for (const k of keys) {
      if (!k.startsWith(`sb-${PROJECT_REF}`)) continue;
      if (!k.includes('auth')) continue;

      const raw = localStorage.getItem(k);
      if (!raw) continue;

      const s = tryParseSessionFromRaw(raw);
      if (s) return s;
    }
  } catch {}

  return null;
};

const clearSupabaseAuthKeysForProject = () => {
  try {
    localStorage.removeItem(FALLBACK_SB_STORAGE_KEY);
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(`sb-${PROJECT_REF}`) && k.includes('auth')) {
        localStorage.removeItem(k);
      }
    }
  } catch {}
};

// -------------------- Expiry Settings --------------------
const EXPIRY_SAFETY_SECONDS = 30;
const REFRESH_EARLY_SECONDS = 60;

// -------------------- Normalizers --------------------
const normalizeOutlet = (row: any): Outlet => ({
  id: safeString(row?.id),
  businessId: safeString(row?.businessId ?? row?.business_id),
  name: safeString(row?.name),
  code: safeString(row?.code),
  phone: safeString(row?.phone),
  address: safeString(row?.address),
  zipCode: safeString(row?.zipCode ?? row?.zip_code, ''),
  timezone: row?.timezone === 'WITA' || row?.timezone === 'WIT' || row?.timezone === 'WIB' ? row.timezone : 'WIB',

  brandId: safeString(row?.brandId ?? row?.brand_id),
  companyId: safeString(row?.companyId ?? row?.company_id),
  companId: row?.companId ? safeString(row?.companId) : undefined,

  isActive: safeBool(row?.isActive ?? row?.is_active, true),

  latitude: row?.latitude === null ? null : typeof row?.latitude === 'number' ? row.latitude : null,
  longitude: row?.longitude === null ? null : typeof row?.longitude === 'number' ? row.longitude : null,

  region: safeString(row?.region, ''),
  provinceId: safeString(row?.provinceId ?? row?.province_id, ''),
  provinceName: safeString(row?.provinceName ?? row?.province_name, ''),
  cityId: safeString(row?.cityId ?? row?.city_id, ''),
  cityName: safeString(row?.cityName ?? row?.city_name, ''),
  districtId: safeString(row?.districtId ?? row?.district_id, ''),
  districtName: safeString(row?.districtName ?? row?.district_name, ''),
  villageId: safeString(row?.villageId ?? row?.village_id, ''),
  villageName: safeString(row?.villageName ?? row?.village_name, ''),

  schedule: Array.isArray(row?.schedule) ? row.schedule : [],

  createdAt: row?.createdAt ? safeString(row.createdAt) : row?.created_at ? safeString(row.created_at) : undefined,
  updatedAt: row?.updatedAt ? safeString(row.updatedAt) : row?.updated_at ? safeString(row.updated_at) : undefined,
});

const normalizeProfile = (profile: any, uid: string, email?: string, metadata?: any): UserProfile => {
  const fullName =
    safeString(profile?.fullName) ||
    safeString(profile?.full_name) ||
    safeString(metadata?.full_name) ||
    safeString(metadata?.name) ||
    'User';

  const avatarUrl =
    safeString(profile?.avatarUrl) ||
    safeString(profile?.avatar_url) ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=FD7428&color=fff`;

  return {
    id: safeString(profile?.id, uid),
    email: safeString(profile?.email, safeString(email)),
    fullName,
    role: safeString(profile?.role, 'owner') as any,
    avatarUrl,
  };
};

// -------------------- Provider --------------------
export function AuthProvider({ children }: { children?: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [activeOutlet, setActiveOutlet] = useState<Outlet | null>(null);

  const [accessibleBusinesses, setAccessibleBusinesses] = useState<Business[]>([]);
  const [accessibleOutlets, setAccessibleOutlets] = useState<Outlet[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isBootstrapped, setIsBootstrapped] = useState(false);

  const aliveRef = useRef(true);
  const opIdRef = useRef(0);

  const refreshTimerRef = useRef<number | null>(null);
  const clearRefreshTimer = () => {
    if (refreshTimerRef.current) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  };

  // ✅ Mutex: never overlap auth jobs
  const authJobRef = useRef<Promise<any> | null>(null);

  const runAuthJob = async <T,>(
    job: () => Promise<T>,
    opts?: { setLoading?: boolean; label?: string; timeoutMs?: number }
  ) => {
    const setLoadingOpt = opts?.setLoading ?? false;
    const label = opts?.label ?? 'authJob';
    const timeoutMs = opts?.timeoutMs ?? 20000;

    if (authJobRef.current) return authJobRef.current as Promise<T>;

    const p = (async () => {
      if (setLoadingOpt) setIsLoading(true);
      try {
        return await withTimeout(job(), timeoutMs, label);
      } finally {
        if (setLoadingOpt && aliveRef.current) setIsLoading(false);
        authJobRef.current = null;
      }
    })();

    authJobRef.current = p;
    return p;
  };

  const resetAll = (clearStorage = false) => {
    setUser(null);
    setActiveBusiness(null);
    setActiveOutlet(null);
    setAccessibleBusinesses([]);
    setAccessibleOutlets([]);
    clearRefreshTimer();
    if (clearStorage) storageClearAll();
  };

  const scheduleRefresh = () => {
    clearRefreshTimer();

    const stored = readStoredSupabaseSession();
    const exp = typeof stored?.expires_at === 'number' ? stored!.expires_at : 0;
    if (!exp) return;

    const now = nowUnix();
    const secondsUntilRefresh = Math.max(0, exp - REFRESH_EARLY_SECONDS - now);

    refreshTimerRef.current = window.setTimeout(() => {
      runAuthJob(() => refreshIfNeeded(true), { setLoading: false, label: 'timer.refresh', timeoutMs: 10000 }).catch(
        () => {}
      );
    }, secondsUntilRefresh * 1000);
  };

  const refreshIfNeeded = async (force = false) => {
    const stored = readStoredSupabaseSession();
    if (!stored?.refresh_token) return;

    const exp = typeof stored.expires_at === 'number' ? stored.expires_at : 0;
    const now = nowUnix();
    const expiredOrNear = force || now >= exp - EXPIRY_SAFETY_SECONDS;

    if (!expiredOrNear) return;

    try {
      await withTimeout(supabase.auth.refreshSession(), 10000, 'supabase.refreshSession');
    } catch (e) {
      console.warn('[Auth] refresh failed -> forcing logout', e);
      clearSupabaseAuthKeysForProject();
      resetAll(true);
    }
  };

  const fetchBusinesses = async (preferredBusinessId?: string | null) => {
    const response = await withTimeout(api.businesses.list(), 10000, 'api.businesses.list');
    const allBusinesses = (response.data ?? []) as Business[];

    if (!aliveRef.current) return;

    setAccessibleBusinesses(allBusinesses);

    const chosen =
      (preferredBusinessId && allBusinesses.find((b) => b.id === preferredBusinessId)) || null;

    setActiveBusiness(chosen);
    storageSet(STORAGE.businessId, chosen?.id ?? null);

    setActiveOutlet(null);
    setAccessibleOutlets([]);
    storageSet(STORAGE.outletId, null);
  };

  // ✅ profile fetch via api (so no PostgrestBuilder typing issue)
  const fetchProfileAndBusinesses = async (uid: string, email?: string, metadata?: any) => {
    const myOp = ++opIdRef.current;

    // We list and find because BaseClient doesn't expose "maybeSingle" for profiles.
    // This is safe and bounded by timeout.
    const res = await withTimeout(api.profiles.list(), 10000, 'api.profiles.list');
    const profiles = (res.data ?? []) as any[];
    const found = profiles.find((p) => p?.id === uid) ?? null;

    const currentUser = normalizeProfile(found, uid, email, metadata);

    if (!aliveRef.current || myOp !== opIdRef.current) return;

    setUser(currentUser);

    const preferredBusinessId = storageGet(STORAGE.businessId);
    await fetchBusinesses(preferredBusinessId);
  };

  // ✅ BOOT (single job + guaranteed completion)
  useEffect(() => {
    aliveRef.current = true;

    runAuthJob(
      async () => {
        const stored = readStoredSupabaseSession();
        const now = nowUnix();

        const exp = typeof stored?.expires_at === 'number' ? stored!.expires_at : 0;
        const hasUser = !!stored?.user?.id;

        // Fast path: token valid => no getSession/refresh
        if (hasUser && exp && now < exp - EXPIRY_SAFETY_SECONDS) {
          const uid = stored!.user.id as string;
          const email = stored!.user.email as string | undefined;
          const metadata = (stored!.user as any).user_metadata;

          await fetchProfileAndBusinesses(uid, email, metadata);
          scheduleRefresh();
          return;
        }

        // Fallback: getSession (bounded)
        const { data } = await withTimeout(supabase.auth.getSession(), 10000, 'supabase.getSession');
        const session = data?.session;

        if (!session?.user?.id) {
          resetAll(false);
          return;
        }

        const exp2 = (session as any)?.expires_at as number | undefined;
        const now2 = nowUnix();
        if (typeof exp2 === 'number' && now2 >= exp2 - EXPIRY_SAFETY_SECONDS) {
          await refreshIfNeeded(true);
        }

        await fetchProfileAndBusinesses(session.user.id, session.user.email, (session.user as any).user_metadata);
        scheduleRefresh();
      },
      { setLoading: true, label: 'boot', timeoutMs: 25000 }
    )
      .catch((e) => {
        console.warn('[Auth] boot failed -> forcing local logout', e);
        clearSupabaseAuthKeysForProject();
        resetAll(true);
      })
      .finally(() => {
        if (aliveRef.current) setIsBootstrapped(true);
      });

    // auth state changes
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!aliveRef.current) return;

      if (event === 'SIGNED_IN' && session?.user?.id) {
        runAuthJob(
          async () => {
            await fetchProfileAndBusinesses(session.user.id, session.user.email, (session.user as any).user_metadata);
            scheduleRefresh();
          },
          { setLoading: false, label: 'auth.SIGNED_IN', timeoutMs: 25000 }
        ).catch((e) => console.warn('[Auth] SIGNED_IN job failed', e));
      }

      if (event === 'TOKEN_REFRESHED') {
        scheduleRefresh();
      }

      if (event === 'SIGNED_OUT') {
        resetAll(true);
      }
    });

    // alt+tab / background -> foreground
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      if (authJobRef.current) return;

      const stored = readStoredSupabaseSession();
      const exp = typeof stored?.expires_at === 'number' ? stored!.expires_at : 0;
      const now = nowUnix();

      if (stored?.user?.id && exp && now < exp - EXPIRY_SAFETY_SECONDS) return;

      runAuthJob(() => refreshIfNeeded(true), { setLoading: false, label: 'visibility.refresh', timeoutMs: 10000 }).catch(
        () => {}
      );
    };

    document.addEventListener('visibilitychange', onVis);

    return () => {
      aliveRef.current = false;
      clearRefreshTimer();
      document.removeEventListener('visibilitychange', onVis);
      sub?.subscription?.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // business -> outlets
  useEffect(() => {
    const run = async () => {
      if (!user || !activeBusiness?.id) {
        setAccessibleOutlets([]);
        setActiveOutlet(null);
        storageSet(STORAGE.outletId, null);
        return;
      }

      try {
        const res = await withTimeout(api.outlets.list({ businessId: activeBusiness.id }), 12000, 'api.outlets.list');
        const rows = (res.data ?? []) as any[];
        const normalized = rows.map(normalizeOutlet);

        if (!aliveRef.current) return;

        setAccessibleOutlets(normalized);

        const preferredOutletId = storageGet(STORAGE.outletId);
        const restored = preferredOutletId ? normalized.find((o) => o.id === preferredOutletId) : null;

        setActiveOutlet(restored ?? null);
        storageSet(STORAGE.outletId, restored?.id ?? null);
      } catch (err: any) {
        console.error('[Auth] Error fetching outlets via API:', err);
        if (!aliveRef.current) return;
        setAccessibleOutlets([]);
        setActiveOutlet(null);
        storageSet(STORAGE.outletId, null);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, activeBusiness?.id]);

  const login = async (email: string, password?: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!password) throw new Error('Password required');

    await runAuthJob(
      async () => {
        storageSet(STORAGE.businessId, null);
        storageSet(STORAGE.outletId, null);

        setActiveBusiness(null);
        setActiveOutlet(null);
        setAccessibleOutlets([]);

        const { data, error } = await withTimeout(
          supabase.auth.signInWithPassword({ email: normalizedEmail, password }),
          15000,
          'supabase.signInWithPassword'
        );
        if (error) throw error;

        const u = data?.user;
        if (u?.id) {
          await fetchProfileAndBusinesses(u.id, u.email, (u as any).user_metadata);
          scheduleRefresh();
        }
      },
      { setLoading: true, label: 'login', timeoutMs: 30000 }
    );
  };

  const signup = async (name: string, email: string, password: string) => {
    return await runAuthJob(
      async () => {
        const { data, error } = await withTimeout(
          supabase.auth.signUp({ email, password, options: { data: { full_name: name } } }),
          20000,
          'supabase.signUp'
        );
        if (error) throw error;
        return data as any;
      },
      { setLoading: true, label: 'signup', timeoutMs: 30000 }
    );
  };

  const resendVerification = async (email: string) => {
    const { error } = await withTimeout(supabase.auth.resend({ type: 'signup', email }), 15000, 'supabase.resend');
    if (error) throw error;
  };

  const logout = async () => {
    await runAuthJob(
      async () => {
        try {
          await withTimeout(supabase.auth.signOut({ scope: 'local' } as any), 10000, 'supabase.signOut');
        } catch (e) {
          console.warn('[Auth] signOut failed, forcing storage clear', e);
        }

        clearSupabaseAuthKeysForProject();
        resetAll(true);
      },
      { setLoading: true, label: 'logout', timeoutMs: 25000 }
    );
  };

  const selectBusiness = (id: string) => {
    const business = accessibleBusinesses.find((b) => b.id === id);
    if (business) {
      setActiveBusiness(business);
      setActiveOutlet(null);
      setAccessibleOutlets([]);
      storageSet(STORAGE.businessId, business.id);
      storageSet(STORAGE.outletId, null);
    }
  };

  const addBusiness = async (name: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const newBizData = {
        id: crypto.randomUUID(),
        ownerId: user.id,
        name,
        ownerName: user.fullName,
        plan: 'Free' as const,
        logo: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`,
      };

      const response = await withTimeout(api.businesses.create(newBizData), 15000, 'api.businesses.create');
      const newBusiness = response.data as Business;

      if (!aliveRef.current) return true;

      setAccessibleBusinesses((prev) => {
        if (prev.some((b) => b.id === newBusiness.id)) return prev;
        return [...prev, newBusiness];
      });

      return true;
    } catch (err: any) {
      console.error('[Auth] Add Business Failed:', err?.message || err);
      return false;
    }
  };

  const selectOutlet = (id: string) => {
    const outlet = accessibleOutlets.find((o) => o.id === id);
    if (outlet) {
      setActiveOutlet(outlet);
      storageSet(STORAGE.outletId, outlet.id);
      if (activeBusiness?.id) storageSet(STORAGE.businessId, activeBusiness.id);
    }
  };

  const checkPermission = (_permission: string) => {
    if (!user) return false;
    if (user.role === 'owner') return true;
    if (user.role === 'manager') return true;
    return false;
  };

  const requestManagerOverride = async () => true;

  const value: AuthContextType = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      isBootstrapped,
      activeBusiness,
      activeOutlet,
      accessibleBusinesses,
      accessibleOutlets,
      login,
      signup,
      resendVerification,
      logout,
      selectBusiness,
      addBusiness,
      selectOutlet,
      checkPermission,
      requestManagerOverride,
    }),
    [user, isLoading, isBootstrapped, activeBusiness, activeOutlet, accessibleBusinesses, accessibleOutlets]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
