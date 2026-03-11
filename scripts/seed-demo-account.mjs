#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const DEMO_SEED_VERSION = 'demo-seed-v1';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const cur = argv[i];
    if (!cur.startsWith('--')) continue;
    const eq = cur.indexOf('=');
    if (eq > -1) {
      out[cur.slice(2, eq)] = cur.slice(eq + 1);
      continue;
    }
    const key = cur.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      out[key] = true;
      continue;
    }
    out[key] = next;
    i += 1;
  }
  return out;
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value;
  const v = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(v)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(v)) return false;
  return fallback;
}

function printHelp() {
  console.log(`
Demo Seeder for Orderin POS

Usage:
  npm run seed:demo -- [options]
  node scripts/seed-demo-account.mjs [options]

Options:
  --businessId <id>        Target business id
  --business-id <id>       Alias for --businessId
  --outletId <id>          Target outlet id (optional if only one outlet in business)
  --outlet-id <id>         Alias for --outletId
  --outletIds <ids>        Comma/JSON list of outlet ids to seed in one run
  --outlet-ids <ids>       Alias for --outletIds
  --companyId <id>         Force company id for seeded staff/roles
  --company-id <id>        Alias for --companyId
  --email <email>          Supabase login email (if using anon key)
  --password <password>    Supabase login password (if using anon key)
  --email-domain <domain>  Domain for generated demo staff emails (default: demo.orderin.local)
  --list-businesses        List visible businesses + outlet counts, then exit
  --dry-run                Read-only simulation (no write)
  --verbose                Verbose logs
  --help                   Show this help

Env supported:
  VITE_SUPABASE_URL
  VITE_SUPABASE_ANON_KEY
  SUPABASE_SERVICE_ROLE_KEY
  DEMO_SEED_EMAIL
  DEMO_SEED_PASSWORD
  DEMO_SEED_BUSINESS_ID
  DEMO_SEED_OUTLET_ID
  DEMO_SEED_COMPANY_ID
`);
}

function loadEnvFiles(files) {
  for (const rel of files) {
    const abs = path.resolve(process.cwd(), rel);
    if (!fs.existsSync(abs)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx < 0) continue;
      const key = trimmed.slice(0, idx).trim();
      if (!key || process.env[key] !== undefined) continue;
      let val = trimmed.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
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

function shortId() {
  return crypto.randomBytes(3).toString('hex');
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

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  if (typeof value === 'string') {
    const s = value.trim();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return s.includes(',') ? s.split(',').map((x) => x.trim()).filter(Boolean) : [s];
    }
  }
  return [];
}

function jsonEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

const stats = {
  categories: { created: 0, updated: 0, reused: 0 },
  optionGroups: { created: 0, updated: 0, reused: 0 },
  channels: { created: 0, updated: 0, reused: 0 },
  catalogs: { created: 0, updated: 0, reused: 0 },
  products: { created: 0, updated: 0, reused: 0 },
  bundles: { created: 0, updated: 0, reused: 0 },
  sections: { created: 0, updated: 0, reused: 0 },
  tables: { created: 0, updated: 0, reused: 0 },
  roles: { created: 0, updated: 0, reused: 0 },
  employees: { created: 0, updated: 0, reused: 0 },
  shiftTemplates: { created: 0, updated: 0, reused: 0 },
  shiftAssignments: { created: 0, updated: 0, reused: 0 },
  orders: { created: 0, updated: 0, reused: 0 },
};

function bump(scope, action) {
  if (!stats[scope]) return;
  if (!stats[scope][action]) stats[scope][action] = 0;
  stats[scope][action] += 1;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const dryRun = toBool(args['dry-run'], false);
  const verbose = toBool(args.verbose, false);

  const log = (...items) => console.log('[seed:demo]', ...items);
  const debug = (...items) => {
    if (verbose) log(...items);
  };

  loadEnvFiles(['.env.local', '.env']);

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const apiKey = serviceKey || anonKey;

  if (!supabaseUrl || !apiKey) {
    throw new Error('Missing Supabase env. Required: VITE_SUPABASE_URL + (SUPABASE_SERVICE_ROLE_KEY or VITE_SUPABASE_ANON_KEY).');
  }

  const supabase = createClient(supabaseUrl, apiKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const usingServiceRole = !!serviceKey;
  if (!usingServiceRole) {
    const email = args.email || process.env.DEMO_SEED_EMAIL;
    const password = args.password || process.env.DEMO_SEED_PASSWORD;
    if (email && password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(`Login failed for demo seeder: ${error.message}`);
      debug(`Logged in as ${email}`);
    } else {
      log('No login credentials provided. Proceeding with anon key only (may fail on RLS-protected writes).');
    }
  }

  async function selectRows(table, cfg = {}) {
    let q = supabase.from(table).select(cfg.columns || '*');

    if (cfg.eq) {
      for (const [k, v] of Object.entries(cfg.eq)) {
        if (v === undefined || v === null || v === '') continue;
        if (Array.isArray(v)) q = q.in(k, v);
        else q = q.eq(k, v);
      }
    }

    if (cfg.gte) {
      for (const [k, v] of Object.entries(cfg.gte)) {
        if (v === undefined || v === null || v === '') continue;
        q = q.gte(k, v);
      }
    }

    if (cfg.lte) {
      for (const [k, v] of Object.entries(cfg.lte)) {
        if (v === undefined || v === null || v === '') continue;
        q = q.lte(k, v);
      }
    }

    if (cfg.orderBy) q = q.order(cfg.orderBy, { ascending: cfg.ascending !== false });
    if (cfg.limit) q = q.limit(cfg.limit);

    const { data, error } = await q;
    if (error) throw new Error(`[${table}] select failed: ${error.message}`);
    return data || [];
  }

  async function findOne(table, eq) {
    const rows = await selectRows(table, { eq, limit: 1 });
    return rows[0] || null;
  }

  async function insertRow(table, payload, scopeForStats) {
    if (dryRun) {
      debug(`DRY RUN insert ${table}`, payload);
      if (scopeForStats) bump(scopeForStats, 'created');
      return payload;
    }

    const { data, error } = await supabase.from(table).insert(payload).select('*').single();
    if (error) throw new Error(`[${table}] insert failed: ${error.message}`);
    if (scopeForStats) bump(scopeForStats, 'created');
    return data;
  }

  async function updateRow(table, id, patch, scopeForStats) {
    if (dryRun) {
      debug(`DRY RUN update ${table}:${id}`, patch);
      if (scopeForStats) bump(scopeForStats, 'updated');
      return { id, ...patch };
    }

    const { data, error } = await supabase.from(table).update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(`[${table}] update failed: ${error.message}`);
    if (scopeForStats) bump(scopeForStats, 'updated');
    return data;
  }

  async function upsertBy(table, findEq, createPayload, scopeForStats, patchIfExists) {
    const existing = await findOne(table, findEq);
    if (!existing) return insertRow(table, createPayload, scopeForStats);

    if (!patchIfExists || Object.keys(patchIfExists).length === 0) {
      if (scopeForStats) bump(scopeForStats, 'reused');
      return existing;
    }

    const hasDiff = Object.entries(patchIfExists).some(([k, v]) => !jsonEqual(existing?.[k], v));
    if (!hasDiff) {
      if (scopeForStats) bump(scopeForStats, 'reused');
      return existing;
    }

    return updateRow(table, existing.id, patchIfExists, scopeForStats);
  }

  const configuredBusinessId = args.businessId || args['business-id'] || process.env.DEMO_SEED_BUSINESS_ID || '';
  const configuredOutletIdsRaw =
    args.outletIds || args['outlet-ids'] || args.outletId || args['outlet-id'] || process.env.DEMO_SEED_OUTLET_ID || '';
  const configuredCompanyId = args.companyId || args['company-id'] || process.env.DEMO_SEED_COMPANY_ID || '';
  const emailDomain = args['email-domain'] || args.emailDomain || 'demo.orderin.local';
  const listBusinesses = toBool(args['list-businesses'] ?? args.listBusinesses, false);

  const businesses = await selectRows('businesses', { orderBy: 'created_at', ascending: false });
  if (businesses.length === 0) {
    if (!usingServiceRole) {
      throw new Error(
        'No businesses found for current credentials. If RLS is enabled, run with --email and --password (or set SUPABASE_SERVICE_ROLE_KEY).'
      );
    }
    throw new Error('No businesses found for current credentials.');
  }

  const allOutlets = await selectRows('outlets', { orderBy: 'created_at', ascending: false });
  const outletsByBusinessId = new Map();
  for (const outletRow of allOutlets) {
    const key = String(outletRow.businessId || '');
    if (!key) continue;
    if (!outletsByBusinessId.has(key)) outletsByBusinessId.set(key, []);
    outletsByBusinessId.get(key).push(outletRow);
  }

  const formatBusinessChoices = () =>
    businesses
      .map((b) => {
        const count = (outletsByBusinessId.get(String(b.id)) || []).length;
        return `- ${b.name || 'Unnamed Business'} (${b.id}) | outlets=${count}`;
      })
      .join('\n');

  if (listBusinesses) {
    console.log('\nVisible businesses and outlet counts:');
    console.log(formatBusinessChoices());
    return;
  }

  let business = null;
  if (configuredBusinessId) {
    business = businesses.find((b) => String(b.id) === String(configuredBusinessId)) || null;
    if (!business) {
      throw new Error(`Business not found: ${configuredBusinessId}\nAvailable business IDs:\n${formatBusinessChoices()}`);
    }
  } else {
    business = businesses.find((b) => (outletsByBusinessId.get(String(b.id)) || []).length > 0) || businesses[0];
  }

  const outlets = outletsByBusinessId.get(String(business.id)) || [];
  if (outlets.length === 0) {
    throw new Error(
      `No outlets found under business ${business.id}. Create outlet first or choose another businessId.\nAvailable business IDs:\n${formatBusinessChoices()}`
    );
  }

  const configuredOutletIds = Array.from(
    new Set(
      parseJsonArray(configuredOutletIdsRaw)
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )
  );

  let selectedOutlets = [];
  if (configuredOutletIds.length > 0) {
    const outletById = new Map(outlets.map((o) => [String(o.id), o]));
    const missingIds = configuredOutletIds.filter((id) => !outletById.has(id));
    if (missingIds.length > 0) {
      const choices = outlets.map((o) => `- ${o.name || 'Unnamed Outlet'} (${o.id})`).join('\n');
      throw new Error(`Outlet(s) not found in business ${business.id}: ${missingIds.join(', ')}\nAvailable outlets:\n${choices}`);
    }
    selectedOutlets = configuredOutletIds.map((id) => outletById.get(id)).filter(Boolean);
  } else {
    selectedOutlets = [outlets.find((o) => !!o.isActive) || outlets[0]];
  }
  const primaryOutlet = selectedOutlets[0];

  const companies = await selectRows('companies', {
    eq: { businessId: business.id },
    orderBy: 'created_at',
    ascending: false,
  });
  const companyId = configuredCompanyId || primaryOutlet?.companyId || companies[0]?.id || null;

  log(`Business: ${business.name} (${business.id})`);
  log(`Outlets (${selectedOutlets.length}): ${selectedOutlets.map((o) => `${o.name} (${o.id})`).join(', ')}`);
  log(`Company: ${companyId || 'none'}`);
  if (dryRun) log('Dry-run enabled: no data will be written.');

  const categoryDefs = [
    {
      name: 'Makanan',
      code: 'FOOD',
      subCategories: [
        { name: 'Menu Utama', code: 'MAIN' },
        { name: 'Paket', code: 'BUNDLE' },
        { name: 'Side Dish', code: 'SIDE' },
      ],
    },
    {
      name: 'Minuman',
      code: 'DRINK',
      subCategories: [
        { name: 'Coffee', code: 'COFFEE' },
        { name: 'Non Coffee', code: 'NONCOFFEE' },
      ],
    },
  ];

  function normalizeSubList(parentId, rawList) {
    const arr = Array.isArray(rawList) ? rawList : [];
    return arr
      .map((s, idx) => {
        if (typeof s === 'string') {
          const name = s.trim();
          if (!name) return null;
          return { id: `${parentId}::${slugify(name)}`, name };
        }
        if (!s || !s.name) return null;
        return { ...s, id: s.id || `${parentId}::${slugify(s.name || `sub-${idx}`)}`, name: String(s.name) };
      })
      .filter(Boolean);
  }

  async function ensureCategory(def) {
    const existing = await findOne('categories', { businessId: business.id, name: def.name });
    if (!existing) {
      const id = `CAT-${slugify(def.code || def.name).toUpperCase()}-${shortId().toUpperCase()}`;
      const subCategories = def.subCategories.map((s) => ({
        id: `${id}::${slugify(s.name)}`,
        name: s.name,
        code: s.code || null,
      }));
      return insertRow(
        'categories',
        { id, businessId: business.id, name: def.name, code: def.code || null, subCategories, created_at: new Date().toISOString() },
        'categories'
      );
    }

    const normalizedCurrent = normalizeSubList(existing.id, existing.subCategories);
    const byName = new Map(normalizedCurrent.map((s) => [String(s.name).toLowerCase(), s]));
    let changed = false;

    for (const target of def.subCategories) {
      const key = target.name.toLowerCase();
      if (!byName.has(key)) {
        const row = { id: `${existing.id}::${slugify(target.name)}`, name: target.name, code: target.code || null };
        normalizedCurrent.push(row);
        byName.set(key, row);
        changed = true;
      }
    }

    if (!changed) {
      bump('categories', 'reused');
      return { ...existing, subCategories: normalizedCurrent };
    }

    return updateRow('categories', existing.id, { subCategories: normalizedCurrent }, 'categories');
  }

  const categories = [];
  for (const def of categoryDefs) categories.push(await ensureCategory(def));
  const categoryByName = Object.fromEntries(categories.map((c) => [String(c.name).toLowerCase(), c]));

  function pickSub(catName, preferredSub) {
    const cat = categoryByName[String(catName).toLowerCase()];
    if (!cat) return null;
    const subs = normalizeSubList(cat.id, cat.subCategories);
    if (!subs.length) return null;
    if (!preferredSub) return subs[0];
    return subs.find((s) => String(s.name).toLowerCase() === String(preferredSub).toLowerCase()) || subs[0];
  }

  function classifyProduct(product) {
    const text = `${product?.name || ''} ${product?.category || ''}`.toLowerCase();
    if (/(kopi|coffee|latte|espresso|tea|teh|minum|drink|jus|juice|boba|soda|milk|mocha)/.test(text)) {
      return { category: 'Minuman', subCategory: 'Non Coffee' };
    }
    if (/(kentang|fries|onion|snack|side|nugget)/.test(text)) {
      return { category: 'Makanan', subCategory: 'Side Dish' };
    }
    return { category: 'Makanan', subCategory: 'Menu Utama' };
  }

  const optionGroupDefs = [
    {
      name: 'Level Pedas',
      type: 'single',
      isRequired: true,
      min: 1,
      max: 1,
      options: [
        { id: 'opt-pedas-0', name: 'Tidak Pedas', price: 0, isAvailable: true },
        { id: 'opt-pedas-1', name: 'Sedang', price: 0, isAvailable: true },
        { id: 'opt-pedas-2', name: 'Pedas', price: 0, isAvailable: true },
        { id: 'opt-pedas-3', name: 'Sangat Pedas', price: 0, isAvailable: true },
      ],
    },
    {
      name: 'Extra Topping',
      type: 'multiple',
      isRequired: false,
      min: 0,
      max: 3,
      options: [
        { id: 'opt-topping-1', name: 'Keju', price: 4000, isAvailable: true },
        { id: 'opt-topping-2', name: 'Telur', price: 3500, isAvailable: true },
        { id: 'opt-topping-3', name: 'Saus Spesial', price: 2500, isAvailable: true },
      ],
    },
    {
      name: 'Tingkat Gula',
      type: 'single',
      isRequired: true,
      min: 1,
      max: 1,
      options: [
        { id: 'opt-gula-0', name: 'Normal', price: 0, isAvailable: true },
        { id: 'opt-gula-1', name: 'Less Sugar', price: 0, isAvailable: true },
        { id: 'opt-gula-2', name: 'No Sugar', price: 0, isAvailable: true },
      ],
    },
  ];

  const optionGroups = [];
  for (const def of optionGroupDefs) {
    const payload = {
      id: `OG-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
      businessId: business.id,
      name: def.name,
      type: def.type,
      isRequired: def.isRequired,
      min: def.min,
      max: def.max,
      options: def.options,
      linkedProducts: [],
      lastEdited: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    const row = await upsertBy(
      'option_groups',
      { businessId: business.id, name: def.name },
      payload,
      'optionGroups',
      { type: def.type, isRequired: def.isRequired, min: def.min, max: def.max, options: def.options, lastEdited: payload.lastEdited }
    );
    optionGroups.push(row);
  }

  const channelDefs = [
    { name: 'POS', type: 'Offline', fee: 0, color: 'bg-indigo-500', isActive: true, isLocked: true },
    { name: 'QR Table', type: 'Hybrid', fee: 0, color: 'bg-blue-600', isActive: true, isLocked: false },
  ];

  for (const outlet of selectedOutlets) {
    for (const def of channelDefs) {
      await upsertBy(
        'channels',
        { businessId: business.id, outletId: outlet.id, name: def.name },
        {
          id: `CH-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
          businessId: business.id,
          outletId: outlet.id,
          name: def.name,
          type: def.type,
          fee: def.fee,
          color: def.color,
          isActive: def.isActive,
          isLocked: def.isLocked,
          isComingSoon: false,
          created_at: new Date().toISOString(),
        },
        'channels',
        { type: def.type, fee: def.fee, color: def.color, isActive: def.isActive, isLocked: def.isLocked }
      );
    }
  }

  let products = await selectRows('products', { eq: { businessId: business.id } });

  if (products.length === 0) {
    log('No products found. Creating starter products for demo seeding...');
    const starter = [
      { name: 'Nasi Goreng Spesial', sku: `SKU-DEMO-${shortId().toUpperCase()}`, price: 32000 },
      { name: 'Mie Ayam Komplit', sku: `SKU-DEMO-${shortId().toUpperCase()}`, price: 28000 },
      { name: 'Es Teh Manis', sku: `SKU-DEMO-${shortId().toUpperCase()}`, price: 10000 },
      { name: 'Kopi Susu Gula Aren', sku: `SKU-DEMO-${shortId().toUpperCase()}`, price: 22000 },
    ];

    for (const item of starter) {
      const cls = classifyProduct(item);
      const cat = categoryByName[String(cls.category).toLowerCase()];
      const sub = pickSub(cls.category, cls.subCategory);
      const created = await insertRow(
        'products',
        {
          id: `PRD-${shortId().toUpperCase()}-${shortId().toUpperCase()}`,
          businessId: business.id,
          name: item.name,
          sku: item.sku,
          price: item.price,
          category: cls.category,
          subCategory: sub?.name || cls.subCategory,
          categoryId: cat?.id || null,
          subCategoryId: sub?.id || null,
          status: 'active',
          is_available: true,
          optionGroups: [],
          catalogs: [],
          description: `Produk demo ${DEMO_SEED_VERSION}`,
          created_at: new Date().toISOString(),
        },
        'products'
      );
      products.push(created);
    }
  }

  const catalogDefs = [
    { name: 'Menu Dine-In Standar', description: 'Katalog utama untuk kasir dan dine-in.', channels: ['POS', 'QR Table'], isActive: true, isFinalPrice: false },
    { name: 'Menu Delivery', description: 'Katalog online dengan penyesuaian channel delivery.', channels: ['GoFood', 'GrabFood'], isActive: true, isFinalPrice: false },
  ];

  const catalogs = [];
  for (const def of catalogDefs) {
    const payload = {
      id: `CATALOG-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
      businessId: business.id,
      name: def.name,
      description: def.description,
      channels: def.channels,
      itemCount: products.length,
      isActive: def.isActive,
      isFinalPrice: def.isFinalPrice,
      created_at: new Date().toISOString(),
    };

    const row = await upsertBy(
      'catalogs',
      { businessId: business.id, name: def.name },
      payload,
      'catalogs',
      { description: def.description, channels: def.channels, itemCount: products.length, isActive: def.isActive, isFinalPrice: def.isFinalPrice }
    );
    catalogs.push(row);
  }

  const dineInCatalog = catalogs.find((c) => c.name === 'Menu Dine-In Standar') || catalogs[0] || null;
  const deliveryCatalog = catalogs.find((c) => c.name === 'Menu Delivery') || catalogs[1] || null;

  const spicyGroup = optionGroups.find((g) => g.name === 'Level Pedas');
  const extraGroup = optionGroups.find((g) => g.name === 'Extra Topping');
  const sugarGroup = optionGroups.find((g) => g.name === 'Tingkat Gula');

  const refreshedProducts = [];
  for (let idx = 0; idx < products.length; idx += 1) {
    const p = products[idx];
    const cls = classifyProduct(p);
    const cat = categoryByName[String(cls.category).toLowerCase()];
    const sub = pickSub(cls.category, cls.subCategory);

    const existingCatalogs = parseJsonArray(p.catalogs).map(String);
    const mergedCatalogs = Array.from(new Set([...existingCatalogs, dineInCatalog?.id || null, deliveryCatalog?.id || null].filter(Boolean)));

    const existingGroups = parseJsonArray(p.optionGroups).map(String);
    const groupSet = new Set(existingGroups);
    if (idx % 3 === 0 && spicyGroup?.id) groupSet.add(String(spicyGroup.id));
    if (idx % 3 === 1 && sugarGroup?.id) groupSet.add(String(sugarGroup.id));
    if (idx % 2 === 0 && extraGroup?.id) groupSet.add(String(extraGroup.id));
    const mergedGroups = Array.from(groupSet);

    const patch = {
      category: cls.category,
      subCategory: sub?.name || cls.subCategory || null,
      categoryId: cat?.id || null,
      subCategoryId: sub?.id || null,
      catalogs: mergedCatalogs,
      optionGroups: mergedGroups,
      is_available: p.is_available === undefined || p.is_available === null ? true : p.is_available,
      status: p.status || 'active',
    };

    const diff = Object.entries(patch).some(([k, v]) => !jsonEqual(p?.[k], v));
    if (diff) refreshedProducts.push({ ...p, ...(await updateRow('products', p.id, patch, 'products')) });
    else {
      bump('products', 'reused');
      refreshedProducts.push(p);
    }
  }
  products = refreshedProducts;

  for (const c of catalogs) {
    if (!jsonEqual(c.itemCount, products.length)) await updateRow('catalogs', c.id, { itemCount: products.length }, 'catalogs');
    else bump('catalogs', 'reused');
  }

  const activeProducts = products.filter((p) => String(p.status || '').toLowerCase() !== 'inactive');
  const p1 = activeProducts[0] || products[0];
  const p2 = activeProducts[1] || products[1] || p1;
  const p3 = activeProducts[2] || products[2] || p1;
  const p4 = activeProducts[3] || products[3] || p2;

  const bundleDefs = [
    {
      name: 'Paket Hemat Berdua',
      sku: `BND-DEMO-${shortId().toUpperCase()}`,
      description: '2 menu utama + 1 minuman favorit',
      items: [
        { id: p1?.id, name: p1?.name, sku: p1?.sku, quantity: 2, image: p1?.image || null },
        { id: p3?.id, name: p3?.name, sku: p3?.sku, quantity: 1, image: p3?.image || null },
      ],
    },
    {
      name: 'Paket Family Combo',
      sku: `BND-DEMO-${shortId().toUpperCase()}`,
      description: '4 menu utama + 2 minuman',
      items: [
        { id: p1?.id, name: p1?.name, sku: p1?.sku, quantity: 2, image: p1?.image || null },
        { id: p2?.id, name: p2?.name, sku: p2?.sku, quantity: 2, image: p2?.image || null },
        { id: p4?.id, name: p4?.name, sku: p4?.sku, quantity: 2, image: p4?.image || null },
      ],
    },
  ];

  for (const def of bundleDefs) {
    const safeItems = def.items.filter((x) => !!x.id && !!x.name);
    if (!safeItems.length) continue;
    const originalPrice = safeItems.reduce((sum, item) => {
      const src = products.find((p) => p.id === item.id);
      return sum + Number(src?.price || 0) * Number(item.quantity || 1);
    }, 0);
    const promoPrice = Math.max(1000, Math.round(originalPrice * 0.85));

    await upsertBy(
      'bundles',
      { businessId: business.id, name: def.name },
      {
        id: `BND-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
        businessId: business.id,
        name: def.name,
        sku: def.sku,
        description: def.description,
        category: 'Makanan',
        subCategory: 'Paket',
        price: promoPrice,
        originalPrice,
        status: 'active',
        items: safeItems,
        catalogs: dineInCatalog?.id ? [dineInCatalog.id] : [],
        image: safeItems[0]?.image || null,
        created_at: new Date().toISOString(),
      },
      'bundles',
      {
        description: def.description,
        category: 'Makanan',
        subCategory: 'Paket',
        price: promoPrice,
        originalPrice,
        status: 'active',
        items: safeItems,
        catalogs: dineInCatalog?.id ? [dineInCatalog.id] : [],
        image: safeItems[0]?.image || null,
      }
    );
  }

  const sectionNames = ['Main Hall', 'Outdoor'];
  const defaultFees = { service: { enabled: true, value: 5 }, tax: { enabled: true, value: 10 }, custom: [] };
  const tableDefs = [
    { name: 'D-01', section: 'Main Hall', x: 80, y: 90, seats: 2, type: 'Square' },
    { name: 'D-02', section: 'Main Hall', x: 180, y: 90, seats: 4, type: 'Square' },
    { name: 'D-03', section: 'Main Hall', x: 290, y: 90, seats: 4, type: 'Square' },
    { name: 'D-04', section: 'Main Hall', x: 400, y: 90, seats: 6, type: 'Round' },
    { name: 'D-05', section: 'Outdoor', x: 120, y: 230, seats: 2, type: 'Square' },
    { name: 'D-06', section: 'Outdoor', x: 240, y: 230, seats: 4, type: 'Round' },
  ];

  const tablesByOutletId = new Map();
  for (const outlet of selectedOutlets) {
    const sections = [];
    for (const name of sectionNames) {
      sections.push(
        await upsertBy(
          'sections',
          { businessId: business.id, outletId: outlet.id, name },
          { id: `SEC-${slugify(name).toUpperCase()}-${shortId().toUpperCase()}`, businessId: business.id, outletId: outlet.id, name, created_at: new Date().toISOString() },
          'sections'
        )
      );
    }
    const sectionByName = Object.fromEntries(sections.map((s) => [String(s.name).toLowerCase(), s]));

    const seededTables = [];
    for (const def of tableDefs) {
      const sec = sectionByName[String(def.section).toLowerCase()];
      if (!sec) continue;
      seededTables.push(
        await upsertBy(
          'tables',
          { businessId: business.id, outletId: outlet.id, name: def.name },
          {
            id: `TBL-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
            businessId: business.id,
            outletId: outlet.id,
            sectionId: sec.id,
            name: def.name,
            status: 'available',
            type: def.type,
            seats: def.seats,
            minOrder: 0,
            x: def.x,
            y: def.y,
            w: 80,
            h: 80,
            catalogId: dineInCatalog?.id || null,
            fees: defaultFees,
            created_at: new Date().toISOString(),
          },
          'tables',
          {
            sectionId: sec.id,
            status: 'available',
            type: def.type,
            seats: def.seats,
            minOrder: 0,
            x: def.x,
            y: def.y,
            w: 80,
            h: 80,
            catalogId: dineInCatalog?.id || null,
            fees: defaultFees,
          }
        )
      );
    }
    tablesByOutletId.set(String(outlet.id), seededTables);
  }

  const roleDefs = [
    { name: 'Demo Supervisor', description: 'Akses lengkap operasional outlet demo.', scopeLevel: 'outlet', permissions: ['POS_ACCESS', 'POS_VOID', 'POS_DISCOUNT', 'RPT_SALES', 'PRD_VIEW', 'PRD_EDIT'] },
    { name: 'Demo Cashier', description: 'Role kasir demo.', scopeLevel: 'outlet', permissions: ['POS_ACCESS', 'POS_DISCOUNT'] },
    { name: 'Demo Kitchen', description: 'Role dapur demo.', scopeLevel: 'outlet', permissions: ['KDS_VIEW'] },
  ];

  const roles = [];
  for (const def of roleDefs) {
    roles.push(
      await upsertBy(
        'access_roles',
        { businessId: business.id, name: def.name },
        {
          id: `ROLE-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
          businessId: business.id,
          companyId: companyId || null,
          name: def.name,
          description: def.description,
          scopeLevel: def.scopeLevel,
          permissions: def.permissions,
          created_at: new Date().toISOString(),
        },
        'roles',
        { companyId: companyId || null, description: def.description, scopeLevel: def.scopeLevel, permissions: def.permissions }
      )
    );
  }
  const roleByName = Object.fromEntries(roles.map((r) => [String(r.name).toLowerCase(), r]));

  const staffDefs = [
    { name: 'Demo Supervisor', role: 'Demo Supervisor', pin: '123456', perms: { cashier: true, stock: true, void: true } },
    { name: 'Demo Cashier Pagi', role: 'Demo Cashier', pin: '111111', perms: { cashier: true, stock: false, void: false } },
    { name: 'Demo Cashier Malam', role: 'Demo Cashier', pin: '222222', perms: { cashier: true, stock: false, void: false } },
    { name: 'Demo Kitchen', role: 'Demo Kitchen', pin: '333333', perms: { cashier: false, stock: false, void: false } },
  ];

  const employees = [];
  for (const def of staffDefs) {
    const email = `${slugify(def.name).replace(/-/g, '.')}@${emailDomain}`;
    const role = roleByName[String(def.role).toLowerCase()];
    const outletAssignments = Object.fromEntries(selectedOutlets.map((o) => [o.id, def.perms]));

    employees.push(
      await upsertBy(
        'employees',
        { businessId: business.id, email },
        {
          id: `EMP-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
          businessId: business.id,
          companyId: companyId || null,
          name: def.name,
          email,
          roleId: role?.id || '',
          outletAssignments,
          isActive: true,
          joinedAt: new Date().toISOString(),
          pin: def.pin,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(def.name)}&background=FD7428&color=fff`,
          assignedBrandIds: [],
          created_at: new Date().toISOString(),
        },
        'employees',
        { companyId: companyId || null, name: def.name, roleId: role?.id || '', outletAssignments, isActive: true, pin: def.pin }
      )
    );
  }

  const shiftTemplateDefs = [
    { name: 'Shift Pagi', shortName: 'PG', startTime: '07:00', endTime: '15:00', color: 'bg-blue-100', textColor: 'text-blue-800' },
    { name: 'Shift Siang', shortName: 'SG', startTime: '15:00', endTime: '23:00', color: 'bg-green-100', textColor: 'text-green-800' },
    { name: 'Shift Malam', shortName: 'MLM', startTime: '23:00', endTime: '07:00', color: 'bg-purple-100', textColor: 'text-purple-800' },
  ];

  const getPrice = (value) => {
    const n = Number(value || 0);
    return Number.isFinite(n) ? n : 0;
  };

  const cashier = employees.find((e) => String(e.name || '').toLowerCase().includes('cashier')) || employees[0] || null;
  const orderWindowDays = 14;
  const minOrdersPerDay = 10;
  const maxOrdersPerDay = 20;
  const productPool = [p1, p2, p3, p4].filter(Boolean);
  const weekStart = startOfWeek(new Date());
  const weekEnd = addDays(weekStart, 6);
  const schemaMismatchRegex = /(column .* does not exist|could not find the .* column|null value in column|invalid input syntax)/i;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const buildOrderItems = (index, rng) => {
    const poolSize = productPool.length;
    if (!poolSize) {
      return [{ item_id: p1?.id, id: p1?.id, name: p1?.name, sku: p1?.sku, price: getPrice(p1?.price), quantity: 1 }];
    }

    const maxItems = Math.max(1, Math.min(4, poolSize));
    const itemCount = 1 + Math.floor(rng() * maxItems);
    const startOffset = Math.floor(rng() * poolSize);
    const items = [];
    for (let j = 0; j < itemCount; j += 1) {
      const product = productPool[(index + startOffset + j) % poolSize];
      if (!product) continue;
      items.push({
        item_id: product.id,
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: getPrice(product.price),
        quantity: 1 + Math.floor(rng() * 2),
      });
    }
    return items.length ? items : [{ item_id: p1?.id, id: p1?.id, name: p1?.name, sku: p1?.sku, price: getPrice(p1?.price), quantity: 1 }];
  };

  for (const outlet of selectedOutlets) {
    log(`Seeding outlet-specific data: ${outlet.name} (${outlet.id})`);

    const shiftTemplates = [];
    for (const def of shiftTemplateDefs) {
      const isOvernight = String(def.endTime) < String(def.startTime);
      shiftTemplates.push(
        await upsertBy(
          'shift_templates',
          { businessId: business.id, outletId: outlet.id, name: def.name },
          {
            id: `SFT-${slugify(def.name).toUpperCase()}-${shortId().toUpperCase()}`,
            businessId: business.id,
            outletId: outlet.id,
            name: def.name,
            shortName: def.shortName,
            startTime: def.startTime,
            endTime: def.endTime,
            color: def.color,
            textColor: def.textColor,
            isOvernight,
            data: { source: DEMO_SEED_VERSION },
            created_at: new Date().toISOString(),
          },
          'shiftTemplates',
          { shortName: def.shortName, startTime: def.startTime, endTime: def.endTime, color: def.color, textColor: def.textColor, isOvernight, data: { source: DEMO_SEED_VERSION } }
        )
      );
    }

    const existingAssignments = await selectRows('shift_assignments', {
      eq: { outletId: outlet.id },
      gte: { date: dateKey(weekStart) },
      lte: { date: dateKey(weekEnd) },
    });
    const assignmentByKey = new Map();
    for (const a of existingAssignments) assignmentByKey.set(`${a.outletId}|${a.employeeId}|${a.date}`, a);

    for (let dayIdx = 0; dayIdx < 7; dayIdx += 1) {
      const d = addDays(weekStart, dayIdx);
      const date = dateKey(d);

      for (let empIdx = 0; empIdx < employees.length; empIdx += 1) {
        const employee = employees[empIdx];
        const template = shiftTemplates[(empIdx + dayIdx) % shiftTemplates.length];
        if (!employee || !template) continue;

        const key = `${outlet.id}|${employee.id}|${date}`;
        const existing = assignmentByKey.get(key);
        const payload = { outletId: outlet.id, employeeId: employee.id, date, shiftId: template.id, businessId: business.id, data: { source: DEMO_SEED_VERSION } };

        if (!existing) {
          await insertRow(
            'shift_assignments',
            { id: `SAS-${slugify(outlet.id).toUpperCase()}-${shortId().toUpperCase()}-${dayIdx}${empIdx}`, created_at: new Date().toISOString(), ...payload },
            'shiftAssignments'
          );
        } else {
          const patch = {};
          if (!jsonEqual(existing.shiftId, payload.shiftId)) patch.shiftId = payload.shiftId;
          if (!jsonEqual(existing.businessId, payload.businessId)) patch.businessId = payload.businessId;
          if (!jsonEqual(existing.data, payload.data)) patch.data = payload.data;
          if (Object.keys(patch).length === 0) bump('shiftAssignments', 'reused');
          else await updateRow('shift_assignments', existing.id, patch, 'shiftAssignments');
        }
      }
    }

    const demoTables = tablesByOutletId.get(String(outlet.id)) || [{ id: null }];
    const orderTemplates = [];
    let orderSequence = 1;
    const outletOrderToken = hashString(outlet.id).toString(36).toUpperCase().slice(0, 3).padStart(3, '0');

    for (let daysAgo = orderWindowDays; daysAgo >= 1; daysAgo -= 1) {
      const dayStart = addDays(todayStart, -daysAgo);
      const dayKey = dateKey(dayStart);
      const dayRng = createRng(hashString(`${business.id}|${outlet.id}|${dayKey}|${DEMO_SEED_VERSION}`));
      const ordersToday = minOrdersPerDay + Math.floor(dayRng() * (maxOrdersPerDay - minOrdersPerDay + 1));
      const compactDate = dayKey.replace(/-/g, '');

      for (let dayIndex = 0; dayIndex < ordersToday; dayIndex += 1) {
        const orderRng = createRng(hashString(`${outlet.id}|${compactDate}|${dayIndex}`));
        const createdDate = new Date(dayStart);
        const hour = 8 + Math.floor(orderRng() * 14);
        const minute = Math.floor(orderRng() * 60);
        const second = Math.floor(orderRng() * 60);
        createdDate.setHours(hour, minute, second, 0);

        const status = orderRng() < 0.12 ? 'cancelled' : 'completed';
        const paymentStatus = status === 'cancelled' ? 'refunded' : 'paid';
        const type = orderRng() < 0.65 ? 'dine_in' : 'takeaway';
        const tableId = type === 'dine_in' ? demoTables[(orderSequence + dayIndex) % demoTables.length]?.id || null : null;
        const inDaySeq = String(dayIndex + 1).padStart(2, '0');
        const globalSeq = String(orderSequence).padStart(4, '0');

        orderTemplates.push({
          id: `ORD-${slugify(outlet.id).toUpperCase()}-DEMO-${compactDate}-${inDaySeq}`,
          orderNumber: `D${outletOrderToken}${compactDate.slice(2)}${globalSeq}`,
          status,
          type,
          paymentStatus,
          createdAt: createdDate.toISOString(),
          tableId,
          items: buildOrderItems(orderSequence + dayIndex, orderRng),
        });

        orderSequence += 1;
      }
    }

    log(
      `Generated ${orderTemplates.length} demo orders for outlet ${outlet.name} (${outlet.id}) over the last ${orderWindowDays} days (${minOrdersPerDay}-${maxOrdersPerDay} per day).`
    );

    let orderMode = 'auto';

    function buildOrderPayload(order, mode) {
      const subtotal = order.items.reduce((sum, item) => sum + getPrice(item.price) * Number(item.quantity || 1), 0);
      const tax = Math.round(subtotal * 0.1);
      const serviceCharge = Math.round(subtotal * 0.05);
      const totalAmount = subtotal + tax + serviceCharge;

      if (mode === 'snake') {
        return {
          id: order.id,
          businessId: business.id,
          outletId: outlet.id,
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
          created_by: cashier?.id || 'demo-seed',
        };
      }

      return {
        id: order.id,
        businessId: business.id,
        outletId: outlet.id,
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
        staffId: cashier?.id || null,
        statusHistory: [{ status: order.status, at: order.createdAt, source: DEMO_SEED_VERSION }],
        timestamps: { createdAt: order.createdAt, updatedAt: order.createdAt },
      };
    }

    async function upsertOrder(order) {
      const modes = orderMode === 'auto' ? ['camel', 'snake'] : [orderMode];
      let lastErr = null;

      for (const mode of modes) {
        const payload = buildOrderPayload(order, mode);
        try {
          const existing = await findOne('orders', { id: order.id });
          if (!existing) await insertRow('orders', payload, 'orders');
          else {
            const patch = { ...payload };
            delete patch.id;
            const diff = Object.entries(patch).some(([k, v]) => !jsonEqual(existing?.[k], v));
            if (!diff) bump('orders', 'reused');
            else await updateRow('orders', order.id, patch, 'orders');
          }
          orderMode = mode;
          return;
        } catch (err) {
          lastErr = err;
          const msg = String(err?.message || err);
          if (orderMode !== 'auto') throw err;
          if (!schemaMismatchRegex.test(msg)) throw err;
        }
      }

      throw lastErr || new Error('Unknown order upsert error');
    }

    for (const ord of orderTemplates) await upsertOrder(ord);
  }

  log('Seeding completed.');
  console.log('\n=== Demo Seed Summary ===');
  for (const [scope, actions] of Object.entries(stats)) {
    const created = actions.created || 0;
    const updated = actions.updated || 0;
    const reused = actions.reused || 0;
    console.log(`${scope}: created=${created}, updated=${updated}, reused=${reused}`);
  }

  if (cashier) {
    console.log('\nDemo cashier PIN reference (if needed):');
    console.log(`- ${cashier.name}: ${cashier.pin || 'not set'}`);
  }
}

main().catch((err) => {
  console.error('\n[seed:demo] FAILED');
  console.error(err?.message || err);
  process.exitCode = 1;
});
