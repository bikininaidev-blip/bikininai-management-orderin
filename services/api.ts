// src/services/api.ts
import { mockSupabase } from './mockSupabase';
import { supabase } from './supabase';
import type {
  Product,
  Bundle,
  Catalog,
  Category,
  OutletTable,
  OutletSection,
  Business,
  Company,
  Brand,
  Employee,
  Customer,
  AccessRole,
  POSConfig,
  AIUsageLog,
  LoyaltySettings,
  LoyaltyTier,
  LoyaltyReward,
  LoyaltyCampaign,
  RawMaterial,
  ReceiptConfig,
  Channel,
  ChannelTemplate,
  OptionGroup,
  Order,
  Outlet,
  SalesReportItem,
  MenuReportItem,
  StockReportItem,
  PnLReportItem,
} from '../types';

// --- Configuration ---
type ApiMode = 'mock' | 'supabase';
const meta = import.meta as any;
const env = (meta?.env || {}) as Record<string, any>;
const MODE: ApiMode = env.VITE_API_MODE === 'mock' ? 'mock' : 'supabase';

// --- Interfaces ---
export interface ApiResponse<T> {
  data: T;
  meta?: { total?: number; page?: number; limit?: number; totalPages?: number; fetchedAll?: boolean };
}

export interface ListQueryParams {
  businessId?: string;
  [key: string]: any;
}

export interface IDataClient<T> {
  list: (params?: ListQueryParams) => Promise<ApiResponse<T[]>>;
  get: (id: string) => Promise<ApiResponse<T | undefined>>;
  create: (payload: Partial<T>) => Promise<ApiResponse<T>>;
  update: (id: string, payload: Partial<T>) => Promise<ApiResponse<T>>;
  delete: (id: string) => Promise<ApiResponse<boolean>>;
  deleteMany: (ids: string[]) => Promise<ApiResponse<boolean>>;
}

const normalizeSingle = <T>(data: any): T | undefined => {
  if (!data) return undefined;
  if (Array.isArray(data)) return data[0] as T;
  return data as T;
};

const applyMockFilters = (rows: any[], params?: Record<string, any>) => {
  if (!params) return rows;
  let filtered = [...rows];

  for (const [key, rawVal] of Object.entries(params)) {
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;

    const hasField = filtered.some((item) => Object.prototype.hasOwnProperty.call(item ?? {}, key));
    if (!hasField) continue;

    // arrays -> IN
    if (Array.isArray(rawVal)) {
      filtered = filtered.filter((item) => rawVal.includes(item?.[key]));
      continue;
    }

    filtered = filtered.filter((item) => item?.[key] === rawVal);
  }

  return filtered;
};

// Supabase errors -> throw to match current hook behavior
const throwIfSbError = (error: any) => {
  if (!error) return;
  const msg = typeof error?.message === 'string' ? error.message : 'Supabase error';
  throw new Error(msg);
};

const generateId = () => {
  try {
    const c: any = globalThis as any;
    if (c?.crypto?.randomUUID) return c.crypto.randomUUID();
  } catch {}
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`;
};

const ensureIdOnPayload = <T>(payload: Partial<T>, idColumn: string) => {
  const p: any = { ...(payload as any) };
  const cur = p?.[idColumn];

  if (cur === undefined || cur === null || String(cur).trim() === '') {
    p[idColumn] = generateId();
  }

  return p as Partial<T>;
};

// -----------------------------
// Pagination / fetch-all controls
// -----------------------------
const DEFAULT_PAGE_LIMIT = 25; // keep old UI assumptions when explicit pagination is used
const FETCH_ALL_CHUNK = 1000; // batch size when auto-fetching all
const FETCH_ALL_MAX_PAGES = 2000; // guardrail against infinite loops

const RESERVED_LIST_KEYS = new Set<string>([
  'page',
  'limit',
  'sort',
  'q',
  'search',
  'fetchAll',
  'all',
  'select',
]);

const normalizeSort = (sort?: string) => {
  if (!sort) return null;
  const [field, dirRaw] = String(sort).split(':');
  const ascending = String(dirRaw || 'asc').toLowerCase() !== 'desc';
  if (!field) return null;
  return { field, ascending };
};

type BuildQueryArgs = { from: number; to: number; withCount: boolean };
type BuildQueryFn = (args: BuildQueryArgs) => any;

const fetchAllWithRange = async (buildQuery: BuildQueryFn) => {
  const all: any[] = [];
  let page = 0;
  let total: number | null = null;

  while (page < FETCH_ALL_MAX_PAGES) {
    const from = page * FETCH_ALL_CHUNK;
    const to = from + FETCH_ALL_CHUNK - 1;

    const q = buildQuery({ from, to, withCount: page === 0 });
    const { data, error, count } = await q;

    throwIfSbError(error);

    if (page === 0) total = typeof count === 'number' ? count : Number(count || 0);

    const rows = (data || []) as any[];
    all.push(...rows);

    // stop when this chunk returned less than requested
    if (rows.length < FETCH_ALL_CHUNK) break;

    page += 1;
  }

  if (page >= FETCH_ALL_MAX_PAGES) {
    console.warn(`[API] fetchAllWithRange hit max pages (${FETCH_ALL_MAX_PAGES}). Returning partial results.`);
  }

  return { rows: all, total: total ?? all.length };
};

// ======================================================
// BaseClient — supports: mock + supabase
// IMPORTANT: Your DB uses camelCase columns (ownerId, businessId, etc).
// So we DO NOT convert keys to snake_case.
// ======================================================
class BaseClient<T> implements IDataClient<T> {
  constructor(protected table: string, protected idColumn: string = 'id') {}

  async list(params?: ListQueryParams): Promise<ApiResponse<T[]>> {
    const p = (params || {}) as Record<string, any>;

    // reserved params (do NOT become filters)
    const page = p.page;
    const limit = p.limit;
    const sort = p.sort;
    const q = p.q ?? p.search; // alias
    const fetchAllOverride = typeof p.fetchAll === 'boolean' ? p.fetchAll : typeof p.all === 'boolean' ? p.all : undefined;

    // filters: everything except reserved keys
    const filters: Record<string, any> = {};
    for (const [key, val] of Object.entries(p)) {
      if (RESERVED_LIST_KEYS.has(key)) continue;
      filters[key] = val;
    }

    // Decide mode:
    // - If caller explicitly provides page/limit => paginated mode (unchanged)
    // - Otherwise => auto fetch all (no page changes needed)
    const callerExplicitlyPaginating = page !== undefined || limit !== undefined;
    const wantsAll = typeof fetchAllOverride === 'boolean' ? fetchAllOverride : !callerExplicitlyPaginating;

    // -------------------
    // MOCK MODE
    // -------------------
    if (MODE === 'mock') {
      const { data } = await (mockSupabase.from(this.table).select() as any);
      const rows = (data ?? []) as any[];

      // In mock mode we can emulate: q, sort, pagination, fetchAll
      let filtered = applyMockFilters(rows, filters);

      if (q && String(q).trim()) {
        const qq = String(q).trim().toLowerCase();
        // best-effort search on common fields
        filtered = filtered.filter((r) => {
          const name = String((r as any)?.name ?? '').toLowerCase();
          const code = String((r as any)?.code ?? '').toLowerCase();
          const sku = String((r as any)?.sku ?? '').toLowerCase();
          const email = String((r as any)?.email ?? '').toLowerCase();
          const phone = String((r as any)?.phone ?? '').toLowerCase();
          return name.includes(qq) || code.includes(qq) || sku.includes(qq) || email.includes(qq) || phone.includes(qq);
        });
      }

      const s = normalizeSort(sort);
      if (s) {
        filtered.sort((a: any, b: any) => {
          const av = a?.[s.field];
          const bv = b?.[s.field];
          if (av === bv) return 0;
          if (av === undefined || av === null) return s.ascending ? 1 : -1;
          if (bv === undefined || bv === null) return s.ascending ? -1 : 1;
          return av > bv ? (s.ascending ? 1 : -1) : s.ascending ? -1 : 1;
        });
      }

      const total = filtered.length;

      if (wantsAll) {
        return { data: filtered as T[], meta: { total, page: 1, limit: total, totalPages: 1, fetchedAll: true } };
      }

      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || DEFAULT_PAGE_LIMIT);
      const from = (pageNum - 1) * limitNum;
      const to = from + limitNum;
      const sliced = filtered.slice(from, to);
      const totalPages = Math.ceil(total / limitNum);

      return {
        data: sliced as T[],
        meta: { total, page: pageNum, limit: limitNum, totalPages, fetchedAll: false },
      };
    }

    // -------------------
    // SUPABASE MODE
    // -------------------
    const s = normalizeSort(sort);

    const buildBaseQuery = (withCount: boolean) => {
      const opt = withCount ? ({ count: 'exact' } as any) : undefined;
      let qb = supabase.from(this.table).select('*', opt);

      // filters
      for (const [key, val] of Object.entries(filters || {})) {
        if (val === undefined || val === null || val === '') continue;

        if (Array.isArray(val)) {
          qb = (qb as any).in(key, val);
          continue;
        }

        qb = (qb as any).eq(key, val);
      }

      // best-effort search on common fields
      if (q && String(q).trim()) {
        const qq = String(q).trim().replace(/%/g, '\\%').replace(/,/g, '\\,');
        qb = (qb as any).or(`name.ilike.%${qq}%,code.ilike.%${qq}%,sku.ilike.%${qq}%,email.ilike.%${qq}%,phone.ilike.%${qq}%`);
      }

      if (s) qb = (qb as any).order(s.field, { ascending: s.ascending });

      return qb;
    };

    // A) Auto fetch all (recursive .range)
    if (wantsAll) {
      const { rows, total } = await fetchAllWithRange(({ from, to, withCount }) => {
        return buildBaseQuery(withCount).range(from, to);
      });

      return {
        data: (rows ?? []) as T[],
        meta: { total, page: 1, limit: (rows ?? []).length, totalPages: 1, fetchedAll: true },
      };
    }

    // B) Paginated mode
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || DEFAULT_PAGE_LIMIT);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    const { data, error, count } = await buildBaseQuery(true).range(from, to);
    throwIfSbError(error);

    const total = Number(count ?? (data?.length ?? 0));
    const totalPages = Math.ceil(total / limitNum);

    return {
      data: (data ?? []) as T[],
      meta: { total, page: pageNum, limit: limitNum, totalPages, fetchedAll: false },
    };
  }

  async get(id: string): Promise<ApiResponse<T | undefined>> {
    if (MODE === 'mock') {
      const { data } = await (mockSupabase.from(this.table).select().eq(this.idColumn, id) as any).maybeSingle();
      return { data: (data ?? undefined) as T | undefined };
    }

    const { data, error } = await supabase.from(this.table).select('*').eq(this.idColumn, id).maybeSingle();
    throwIfSbError(error);
    return { data: (data ?? undefined) as T | undefined };
  }

  async create(payload: Partial<T>): Promise<ApiResponse<T>> {
    // ✅ Ensure id exists before insert (both mock + supabase)
    const finalPayload = ensureIdOnPayload(payload, this.idColumn);

    if (MODE === 'mock') {
      const { data } = await mockSupabase.from(this.table).insert(finalPayload);
      return { data: normalizeSingle<T>(data) as T };
    }

    const { data, error } = await supabase.from(this.table).insert(finalPayload as any).select('*').single();
    throwIfSbError(error);

    return { data: data as T };
  }

  async update(id: string, payload: Partial<T>): Promise<ApiResponse<T>> {
    if (MODE === 'mock') {
      const { data } = await mockSupabase.from(this.table).update(payload).eq(this.idColumn, id);
      return { data: normalizeSingle<T>(data) as T };
    }

    const { data, error } = await supabase
      .from(this.table)
      .update(payload as any)
      .eq(this.idColumn, id)
      .select('*')
      .single();
    throwIfSbError(error);

    return { data: data as T };
  }

  async delete(id: string): Promise<ApiResponse<boolean>> {
    if (MODE === 'mock') {
      await mockSupabase.from(this.table).delete().eq(this.idColumn, id);
      return { data: true };
    }

    const { error } = await supabase.from(this.table).delete().eq(this.idColumn, id);
    throwIfSbError(error);
    return { data: true };
  }

  async deleteMany(ids: string[]): Promise<ApiResponse<boolean>> {
    if (MODE === 'mock') {
      await mockSupabase.from(this.table).delete().in(this.idColumn, ids);
      return { data: true };
    }

    const { error } = await supabase.from(this.table).delete().in(this.idColumn, ids);
    throwIfSbError(error);
    return { data: true };
  }
}

// ======================================================
// OrdersClient (uses RPCs in your SQL)
// ======================================================
class OrdersClient extends BaseClient<Order> {
  constructor() {
    super('orders', 'id'); // id can be uuid in DB, string in TS
  }

  async getActive(params?: { businessId?: string; outletId?: string }) {
    if (MODE === 'mock') return mockSupabase.rpc('get_active_orders', {});

    const { data, error } = await supabase.rpc('get_active_orders', {
      p_business_id: params?.businessId ?? null,
      p_outlet_id: params?.outletId ?? null,
    });

    throwIfSbError(error);
    return { data: (data ?? []) as Order[] };
  }

  async updateStatus(orderId: string, status: string) {
    if (MODE === 'mock') return mockSupabase.rpc('update_order_status', { order_id: orderId, status });
    // Try common RPC argument shapes first, then fall back to a direct table update.
    const attempts = [
      { order_id: orderId, status },
      { p_order_id: orderId, p_status: status },
    ];

    let lastError: any = null;
    for (const args of attempts) {
      const { data, error } = await supabase.rpc('update_order_status', args as any);
      if (!error) return { data: (data ?? null) as any };
      lastError = error;
    }

    try {
      return await super.update(orderId, { status } as Partial<Order>);
    } catch (directErr) {
      throwIfSbError(lastError);
      throw directErr;
    }
  }
}

// ======================================================
// Auth wrapper (mock vs supabase auth)
// ======================================================
type AuthUser = { id: string; email: string; user_metadata?: any };
type AuthResult = {
  data: { user: AuthUser | null; session: any | null } | null;
  error: { message: string } | null;
};

export const api = {
  mode: MODE as ApiMode,

  auth: {
    signInWithPassword: async (email: string, password: string): Promise<AuthResult> => {
      if (MODE === 'mock') {
        const { data, error } = await mockSupabase.auth.signInWithPassword(email, password);
        return { data: data ?? null, error: error ?? null };
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { data: null, error: { message: error.message } };
      return { data: { user: data.user as any, session: data.session as any }, error: null };
    },

    signOut: async () => {
      if (MODE === 'mock') {
        await mockSupabase.auth.signOut();
        return;
      }
      await supabase.auth.signOut();
    },
  },

  // core resources
  products: new BaseClient<Product>('products'),
  bundles: new BaseClient<Bundle>('bundles'),
  categories: new BaseClient<Category>('categories'),
  catalogs: new BaseClient<Catalog>('catalogs'),

  optionGroups: new BaseClient<OptionGroup>('option_groups'),
  rawMaterials: new BaseClient<RawMaterial>('raw_materials'),
  recipes: new BaseClient<any>('recipes'),

  channels: new BaseClient<Channel>('channels'),
  channels_template: new BaseClient<ChannelTemplate>('channels_template'),

  paymentMethods: new BaseClient<any>('payment_methods'),
  xenditBankChannels: new BaseClient<any>('xendit_bank_channel', 'channel_code'),
  disbursementSettings: new BaseClient<any>('disbursement_settings'),
  disbursementRequests: new BaseClient<any>('disbursement_requests'),
  disbursementRequestOrders: new BaseClient<any>('disbursement_request_orders'),
  disbursementRequestLogs: new BaseClient<any>('disbursement_request_logs'),
  disbursementWebhookLogs: new BaseClient<any>('disbursement_webhook_logs'),
  disbursementFeeRules: new BaseClient<any>('disbursement_fee_rules'),
  receiptSettings: new BaseClient<ReceiptConfig>('receipt_settings'),
  attendance: new BaseClient<any>('attendance'),
  attendanceRecords: new BaseClient<any>('attendance_records'),

  aiUsage: new BaseClient<AIUsageLog>('ai_usage'),

  loyaltySettings: new BaseClient<LoyaltySettings>('loyalty_settings'),
  loyaltyTiers: new BaseClient<LoyaltyTier>('loyalty_tiers'),
  loyaltyRewards: new BaseClient<LoyaltyReward>('loyalty_rewards'),
  loyaltyCampaigns: new BaseClient<LoyaltyCampaign>('loyalty_campaigns'),

  taxes: new BaseClient<any>('taxes'),

  // typed reports
  salesReports: new BaseClient<SalesReportItem>('sales_reports'),
  menuReports: new BaseClient<MenuReportItem>('menu_reports'),
  stockReports: new BaseClient<StockReportItem>('stock_reports'),
  pnlReports: new BaseClient<PnLReportItem>('pnl_reports'),

  shiftTemplates: new BaseClient<any>('shift_templates'),
  shiftAssignments: new BaseClient<any>('shift_assignments'),

  profiles: new BaseClient<any>('profiles'),
  businesses: new BaseClient<Business>('businesses'),
  companies: new BaseClient<Company>('companies'),
  brands: new BaseClient<Brand>('brands'),
  outlets: new BaseClient<Outlet>('outlets'),

  tables: new BaseClient<OutletTable>('tables'),
  sections: new BaseClient<OutletSection>('sections'),

  employees: new BaseClient<Employee>('employees'),
  customers: new BaseClient<Customer>('customers'),
  accessRoles: new BaseClient<AccessRole>('access_roles'),

  orders: new OrdersClient(),

  posConfigs: new BaseClient<POSConfig>('pos_configs'),

  storage: {
    upload: async (bucket: string, path: string, file: File) => {
      if (MODE === 'mock') {
        await mockSupabase.storage.from(bucket).upload(path, file);
        return URL.createObjectURL(file);
      }

      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
      throwIfSbError(error);

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      return data.publicUrl;
    },
  },
};

export type Resource<T> = IDataClient<T>;
export type ApiResourceName = keyof typeof api;
export type { ApiMode };
