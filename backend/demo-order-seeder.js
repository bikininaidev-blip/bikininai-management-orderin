const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const DEMO_ORDER_CRON_VERSION = 'demo-order-cron-v1';
const DEFAULT_TIMEZONE = 'Asia/Jakarta';
const DEFAULT_UTC_OFFSET = '+07:00';
const DEFAULT_MIN_ORDERS = 10;
const DEFAULT_MAX_ORDERS = 20;
const MAX_ORDERS_PER_DAY = 200;
const ORDER_SCHEMA_MISMATCH_REGEX =
  /(column .* does not exist|could not find the .* column|null value in column|invalid input syntax)/i;

function createRequestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return crypto.randomBytes(16).toString('hex');
}

function hashString(input) {
  let hash = 2166136261;
  const text = String(input || '');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seedInput) {
  let seed = (Number(seedInput) >>> 0) || 1;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function slugify(input) {
  return String(input || '')
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function jsonEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function safeNumber(value) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
}

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function getDateKeyInTimeZone(date = new Date(), timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const partMap = {};
  for (const part of parts) {
    if (part.type === 'literal') continue;
    partMap[part.type] = part.value;
  }

  return `${partMap.year}-${partMap.month}-${partMap.day}`;
}

function toIsoWithOffset(dateKey, hour, minute, second, offset = DEFAULT_UTC_OFFSET) {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const ss = String(second).padStart(2, '0');
  return `${dateKey}T${hh}:${mm}:${ss}${offset}`;
}

function buildOrderItems(productPool, index, rng) {
  const poolSize = productPool.length;
  const maxItems = Math.max(1, Math.min(4, poolSize));
  const itemCount = 1 + Math.floor(rng() * maxItems);
  const startOffset = Math.floor(rng() * poolSize);
  const items = [];

  for (let i = 0; i < itemCount; i += 1) {
    const product = productPool[(index + startOffset + i) % poolSize];
    if (!product) continue;
    items.push({
      item_id: product.id,
      id: product.id,
      name: product.name,
      sku: product.sku || null,
      price: safeNumber(product.price),
      quantity: 1 + Math.floor(rng() * 2),
    });
  }

  return items;
}

function createSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing SUPABASE_URL (or VITE_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function selectRows(supabase, table, cfg = {}) {
  let query = supabase.from(table).select(cfg.columns || '*');

  if (cfg.eq) {
    for (const [k, v] of Object.entries(cfg.eq)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) query = query.in(k, v);
      else query = query.eq(k, v);
    }
  }

  if (cfg.gte) {
    for (const [k, v] of Object.entries(cfg.gte)) {
      if (v === undefined || v === null || v === '') continue;
      query = query.gte(k, v);
    }
  }

  if (cfg.lte) {
    for (const [k, v] of Object.entries(cfg.lte)) {
      if (v === undefined || v === null || v === '') continue;
      query = query.lte(k, v);
    }
  }

  if (cfg.orderBy) query = query.order(cfg.orderBy, { ascending: cfg.ascending !== false });
  if (cfg.limit) query = query.limit(cfg.limit);

  const { data, error } = await query;
  if (error) throw new Error(`[${table}] select failed: ${error.message}`);
  return data || [];
}

async function findOne(supabase, table, eq) {
  const rows = await selectRows(supabase, table, { eq, limit: 1 });
  return rows[0] || null;
}

function normalizeOrderRange(target) {
  const minOrders = clampInt(target.min_orders_per_day, DEFAULT_MIN_ORDERS, 1, MAX_ORDERS_PER_DAY);
  const maxOrders = clampInt(target.max_orders_per_day, DEFAULT_MAX_ORDERS, minOrders, MAX_ORDERS_PER_DAY);
  return { minOrders, maxOrders };
}

function pickCashierId(employees, outletId) {
  const activeEmployees = (employees || []).filter((emp) => emp && emp.isActive !== false);
  if (activeEmployees.length === 0) return null;

  const assigned = activeEmployees.filter((emp) => {
    const assignments = emp.outletAssignments;
    if (!assignments || typeof assignments !== 'object') return false;
    return Object.prototype.hasOwnProperty.call(assignments, outletId);
  });

  const pool = assigned.length > 0 ? assigned : activeEmployees;
  const cashier = pool.find((emp) => String(emp.name || '').toLowerCase().includes('cashier'));
  return (cashier || pool[0] || {}).id || null;
}

function buildOrderPayload(order, context, mode) {
  const subtotal = order.items.reduce((sum, item) => sum + safeNumber(item.price) * Number(item.quantity || 1), 0);
  const tax = Math.round(subtotal * 0.1);
  const serviceCharge = Math.round(subtotal * 0.05);
  const totalAmount = subtotal + tax + serviceCharge;

  if (mode === 'snake') {
    return {
      id: order.id,
      businessId: context.businessId,
      outletId: context.outletId,
      table_id: order.tableId || null,
      order_number: order.orderNumber,
      type: order.type,
      status: order.status,
      payment_status: order.paymentStatus,
      items: order.items,
      subtotal,
      tax,
      service_charge: serviceCharge,
      total_amount: totalAmount,
      created_at: order.createdAt,
      created_by: context.cashierId || 'demo-order-cron',
    };
  }

  return {
    id: order.id,
    businessId: context.businessId,
    outletId: context.outletId,
    tableId: order.tableId || null,
    tableName: order.tableId || null,
    orderNumber: order.orderNumber,
    type: order.type,
    status: order.status,
    paymentStatus: order.paymentStatus,
    items: order.items,
    subtotal,
    tax,
    serviceCharge,
    totalAmount,
    created_at: order.createdAt,
    staffId: context.cashierId || null,
    statusHistory: [{ status: order.status, at: order.createdAt, source: DEMO_ORDER_CRON_VERSION }],
    timestamps: { createdAt: order.createdAt, updatedAt: order.createdAt },
  };
}

async function upsertOrder(supabase, order, context, modeRef) {
  const modes = modeRef.value === 'auto' ? ['camel', 'snake'] : [modeRef.value];
  let lastError = null;

  for (const mode of modes) {
    const payload = buildOrderPayload(order, context, mode);
    try {
      const existing = await findOne(supabase, 'orders', { id: order.id });
      if (!existing) {
        const { error } = await supabase.from('orders').insert(payload);
        if (error) throw new Error(`[orders] insert failed: ${error.message}`);
        modeRef.value = mode;
        return { inserted: 1, updated: 0, reused: 0 };
      }

      const patch = { ...payload };
      delete patch.id;
      const hasDiff = Object.entries(patch).some(([key, value]) => !jsonEqual(existing[key], value));
      if (!hasDiff) {
        modeRef.value = mode;
        return { inserted: 0, updated: 0, reused: 1 };
      }

      const { error } = await supabase.from('orders').update(patch).eq('id', order.id);
      if (error) throw new Error(`[orders] update failed: ${error.message}`);
      modeRef.value = mode;
      return { inserted: 0, updated: 1, reused: 0 };
    } catch (error) {
      lastError = error;
      if (modeRef.value !== 'auto') throw error;
      const msg = String(error && error.message ? error.message : error);
      if (!ORDER_SCHEMA_MISMATCH_REGEX.test(msg)) throw error;
    }
  }

  throw lastError || new Error('Unknown order upsert error.');
}

async function insertRunLog(supabase, payload) {
  const row = {
    created_at: new Date().toISOString(),
    ...payload,
  };
  const { error } = await supabase.from('demo_order_seed_logs').insert(row);
  if (!error) return;

  const msg = String(error.message || '');
  if (payload.status === 'success' && msg.includes('uq_demo_order_seed_logs_success_once_per_day')) {
    return;
  }

  throw new Error(`[demo_order_seed_logs] insert failed: ${error.message}`);
}

async function hasSuccessfulLogForDate(supabase, seedDate, businessId, outletId) {
  const row = await findOne(supabase, 'demo_order_seed_logs', {
    seed_date: seedDate,
    business_id: businessId,
    outlet_id: outletId,
    status: 'success',
  });
  return !!row;
}

async function loadSeedingContext(supabase, target) {
  const outlet = await findOne(supabase, 'outlets', { id: target.outlet_id, businessId: target.business_id });
  if (!outlet) {
    throw new Error(`Target outlet not found or mismatched business: business=${target.business_id}, outlet=${target.outlet_id}`);
  }

  const products = await selectRows(supabase, 'products', {
    eq: { businessId: target.business_id },
    orderBy: 'created_at',
    ascending: true,
  });
  const activeProducts = products.filter((item) => {
    const status = String(item.status || 'active').toLowerCase();
    const isAvailable = item.is_available !== false;
    return status !== 'inactive' && isAvailable;
  });

  if (activeProducts.length === 0) {
    throw new Error(`No active products available for business ${target.business_id}`);
  }

  const tables = await selectRows(supabase, 'tables', {
    eq: { businessId: target.business_id, outletId: target.outlet_id },
    orderBy: 'name',
    ascending: true,
  });
  const activeTables = tables.filter((table) => String(table.status || 'available').toLowerCase() !== 'inactive');

  const employees = await selectRows(supabase, 'employees', {
    eq: { businessId: target.business_id },
    orderBy: 'created_at',
    ascending: true,
  });

  const cashierId = pickCashierId(employees, target.outlet_id);
  return { outlet, activeProducts, activeTables, cashierId };
}

function buildDailyOrders({ target, seedDate, products, tables }) {
  const { minOrders, maxOrders } = normalizeOrderRange(target);
  const dateSeed = hashString(`${target.business_id}|${target.outlet_id}|${seedDate}|${DEMO_ORDER_CRON_VERSION}`);
  const dateRng = createRng(dateSeed);
  const ordersTarget = minOrders + Math.floor(dateRng() * (maxOrders - minOrders + 1));

  const compactDate = seedDate.replace(/-/g, '');
  const outletToken = hashString(target.outlet_id).toString(36).toUpperCase().slice(0, 3).padStart(3, '0');
  const outletSlug = slugify(target.outlet_id).toUpperCase() || 'OUTLET';
  const generatedOrders = [];

  for (let idx = 0; idx < ordersTarget; idx += 1) {
    const orderRng = createRng(hashString(`${target.outlet_id}|${seedDate}|${idx}|${DEMO_ORDER_CRON_VERSION}`));
    const hour = 8 + Math.floor(orderRng() * 14);
    const minute = Math.floor(orderRng() * 60);
    const second = Math.floor(orderRng() * 60);

    const status = orderRng() < 0.12 ? 'cancelled' : 'completed';
    const paymentStatus = status === 'cancelled' ? 'refunded' : 'paid';
    const type = orderRng() < 0.65 ? 'dine_in' : 'takeaway';
    const tableId =
      type === 'dine_in' && tables.length > 0
        ? (tables[(idx + Math.floor(orderRng() * Math.max(tables.length, 1))) % tables.length] || {}).id || null
        : null;

    generatedOrders.push({
      id: `ORD-${outletSlug}-AUTO-${compactDate}-${String(idx + 1).padStart(3, '0')}`,
      orderNumber: `A${outletToken}${compactDate.slice(2)}${String(idx + 1).padStart(4, '0')}`,
      status,
      type,
      paymentStatus,
      createdAt: toIsoWithOffset(seedDate, hour, minute, second),
      tableId,
      items: buildOrderItems(products, idx, orderRng),
    });
  }

  return { ordersTarget, generatedOrders };
}

async function runDemoOrderSeedCron(options = {}) {
  const startedAt = new Date();
  const supabase = createSupabaseAdminClient();
  const requestId = options.requestId || createRequestId();
  const triggerSource = options.triggerSource || 'cloud-scheduler';
  const force = !!options.force;
  const dryRun = !!options.dryRun;
  const timezone = options.timeZone || process.env.DEMO_ORDER_SEED_TIMEZONE || DEFAULT_TIMEZONE;
  const seedDate = options.seedDate || getDateKeyInTimeZone(startedAt, timezone);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(seedDate)) {
    throw new Error(`Invalid seedDate format: ${seedDate}. Expected YYYY-MM-DD.`);
  }

  const { data: targets, error } = await supabase
    .from('demo_order_seed_targets')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) throw new Error(`[demo_order_seed_targets] select failed: ${error.message}`);

  const summaries = [];
  let insertedTotal = 0;
  let updatedTotal = 0;
  let reusedTotal = 0;
  let failedTargets = 0;
  let skippedTargets = 0;

  for (const target of targets || []) {
    const summary = {
      targetId: target.id,
      businessId: target.business_id,
      outletId: target.outlet_id,
      status: 'success',
      ordersTarget: 0,
      ordersInserted: 0,
      ordersUpdated: 0,
      ordersReused: 0,
      message: '',
    };

    try {
      if (!force) {
        const alreadySeeded = await hasSuccessfulLogForDate(supabase, seedDate, target.business_id, target.outlet_id);
        if (alreadySeeded) {
          summary.status = 'skipped';
          summary.message = `Already seeded successfully for ${seedDate}.`;
          skippedTargets += 1;
          if (!dryRun) {
            await insertRunLog(supabase, {
              request_id: requestId,
              trigger_source: triggerSource,
              seed_date: seedDate,
              target_id: target.id,
              business_id: target.business_id,
              outlet_id: target.outlet_id,
              status: 'skipped',
              message: summary.message,
              orders_target: 0,
              orders_inserted: 0,
              orders_updated: 0,
              orders_reused: 0,
            });
          }
          summaries.push(summary);
          continue;
        }
      }

      const ctx = await loadSeedingContext(supabase, target);
      const { ordersTarget, generatedOrders } = buildDailyOrders({
        target,
        seedDate,
        products: ctx.activeProducts,
        tables: ctx.activeTables,
      });

      summary.ordersTarget = ordersTarget;

      if (dryRun) {
        summary.message = `Dry-run: prepared ${ordersTarget} orders.`;
        summaries.push(summary);
        continue;
      }

      const modeRef = { value: 'auto' };
      for (const order of generatedOrders) {
        const writeResult = await upsertOrder(
          supabase,
          order,
          {
            businessId: target.business_id,
            outletId: target.outlet_id,
            cashierId: ctx.cashierId,
          },
          modeRef
        );
        summary.ordersInserted += writeResult.inserted;
        summary.ordersUpdated += writeResult.updated;
        summary.ordersReused += writeResult.reused;
      }

      summary.message = `Seeded ${summary.ordersInserted} inserted, ${summary.ordersUpdated} updated, ${summary.ordersReused} reused.`;
      insertedTotal += summary.ordersInserted;
      updatedTotal += summary.ordersUpdated;
      reusedTotal += summary.ordersReused;

      await insertRunLog(supabase, {
        request_id: requestId,
        trigger_source: triggerSource,
        seed_date: seedDate,
        target_id: target.id,
        business_id: target.business_id,
        outlet_id: target.outlet_id,
        status: 'success',
        message: summary.message,
        orders_target: summary.ordersTarget,
        orders_inserted: summary.ordersInserted,
        orders_updated: summary.ordersUpdated,
        orders_reused: summary.ordersReused,
      });
    } catch (error) {
      failedTargets += 1;
      summary.status = 'failed';
      summary.message = String(error && error.message ? error.message : error);

      if (!dryRun) {
        try {
          await insertRunLog(supabase, {
            request_id: requestId,
            trigger_source: triggerSource,
            seed_date: seedDate,
            target_id: target.id,
            business_id: target.business_id,
            outlet_id: target.outlet_id,
            status: 'failed',
            message: 'Seeding failed.',
            error_message: summary.message,
            orders_target: summary.ordersTarget,
            orders_inserted: summary.ordersInserted,
            orders_updated: summary.ordersUpdated,
            orders_reused: summary.ordersReused,
          });
        } catch (logError) {
          summary.message = `${summary.message} | Log write failed: ${String(logError && logError.message ? logError.message : logError)}`;
        }
      }
    }

    summaries.push(summary);
  }

  const finishedAt = new Date();
  return {
    ok: failedTargets === 0,
    requestId,
    triggerSource,
    seedDate,
    timezone,
    dryRun,
    totalTargets: summaries.length,
    failedTargets,
    skippedTargets,
    insertedTotal,
    updatedTotal,
    reusedTotal,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    targets: summaries,
  };
}

module.exports = {
  runDemoOrderSeedCron,
  getDateKeyInTimeZone,
  DEFAULT_TIMEZONE,
};
