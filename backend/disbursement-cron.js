const crypto = require('crypto');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

const DISBURSEMENT_CRON_VERSION = 'disbursement-cron-v1';
const DEFAULT_TIMEZONE = 'Asia/Jakarta';
const DEFAULT_CURRENCY = 'IDR';
const MAX_ORDERS_PER_UPDATE = 500;

function createRequestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return crypto.randomBytes(16).toString('hex');
}

function createDisbursementId() {
  const ts = Date.now().toString(36);
  const random = crypto.randomBytes(6).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
  return `orderin_${ts}${random}`.toLowerCase();
}

function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function roundMoney(value) {
  return Math.round((asNumber(value, 0) + Number.EPSILON) * 100) / 100;
}

function maskAccountNumber(value) {
  const raw = String(value || '');
  if (!raw) return '';
  if (raw.length <= 4) return raw;
  return `${'*'.repeat(raw.length - 4)}${raw.slice(-4)}`;
}

function getDateKeyInTimeZone(date = new Date(), timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = {};
  for (const part of parts) {
    if (part.type === 'literal') continue;
    map[part.type] = part.value;
  }
  return `${map.year}-${map.month}-${map.day}`;
}

function normalizeXenditStatus(rawStatus) {
  const status = String(rawStatus || '').trim().toLowerCase();
  if (!status) return 'processing';
  if (status === 'succeeded') return 'succeeded';
  if (status === 'failed') return 'failed';
  if (status === 'reversed') return 'reversed';
  if (status === 'cancelled' || status === 'canceled') return 'cancelled';
  if (status === 'queued' || status === 'requested') return status;
  return 'processing';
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

async function logDisbursementEvent(supabase, payload) {
  const row = {
    disbursement_request_id: payload.disbursement_request_id || null,
    log_type: payload.log_type || 'scheduler',
    status_code: payload.status_code ?? null,
    message: payload.message || null,
    payload: payload.payload || {},
  };
  const { error } = await supabase.from('disbursement_request_logs').insert(row);
  if (error) {
    console.warn('[disbursement] failed to insert request log:', error.message);
  }
}

async function insertWebhookLog(supabase, payload) {
  const row = {
    disbursement_request_id: payload.disbursement_request_id || null,
    xendit_payout_id: payload.xendit_payout_id || null,
    reference_id: payload.reference_id || null,
    event_name: payload.event_name || null,
    status: payload.status || null,
    headers: payload.headers || {},
    payload: payload.payload || {},
    process_result: payload.process_result || null,
    received_at: payload.received_at || new Date().toISOString(),
    processed_at: payload.processed_at || null,
  };
  const { error } = await supabase.from('disbursement_webhook_logs').insert(row);
  if (error) {
    console.warn('[disbursement] failed to insert webhook log:', error.message);
  }
}

async function chunkedMarkOrdersDisbursed(supabase, orderIds, disbursementId, disbursedAtIso) {
  if (!Array.isArray(orderIds) || orderIds.length === 0) return 0;
  let affected = 0;

  for (let i = 0; i < orderIds.length; i += MAX_ORDERS_PER_UPDATE) {
    const chunk = orderIds.slice(i, i + MAX_ORDERS_PER_UPDATE);
    const { data, error } = await supabase
      .from('orders')
      .update({
        is_disbursed: true,
        disbursement_id: disbursementId,
        disbursed_at: disbursedAtIso,
      })
      .in('id', chunk)
      .select('id');

    if (error) throw new Error(`[orders] mark disbursed failed: ${error.message}`);
    affected += Array.isArray(data) ? data.length : 0;
  }

  return affected;
}

async function getActiveFeeRule(supabase) {
  const { data, error } = await supabase
    .from('disbursement_fee_rules')
    .select('*')
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`[disbursement_fee_rules] select failed: ${error.message}`);
  if (!data) {
    throw new Error('No active disbursement fee rule found. Seed disbursement_fee_rules first.');
  }
  return data;
}

async function fetchCandidateOrders(supabase) {
  const { data, error } = await supabase
    .from('orders')
    .select('id, businessId, outletId, totalAmount, updated_at, created_at, status, paymentStatus, is_xendit, is_disbursed, disbursement_id')
    .eq('is_xendit', true)
    .eq('is_disbursed', false)
    .is('disbursement_id', null)
    .order('updated_at', { ascending: true, nullsFirst: true });

  if (error) throw new Error(`[orders] select candidates failed: ${error.message}`);
  return data || [];
}

async function fetchAlreadyLinkedOrders(supabase, orderIds) {
  if (!orderIds.length) return new Set();
  const { data, error } = await supabase
    .from('disbursement_request_orders')
    .select('order_id')
    .in('order_id', orderIds);

  if (error) throw new Error(`[disbursement_request_orders] select existing links failed: ${error.message}`);
  return new Set((data || []).map((row) => row.order_id));
}

function groupOrdersByBusinessAndOutlet(orders) {
  const grouped = new Map();
  for (const order of orders) {
    const businessId = String(order.businessId || '');
    const outletId = String(order.outletId || '');
    if (!businessId || !outletId) continue;
    const key = `${businessId}::${outletId}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(order);
  }
  return grouped;
}

async function fetchDisbursementSettings(supabase, businessIds, outletIds) {
  if (!businessIds.length || !outletIds.length) return [];

  const { data, error } = await supabase
    .from('disbursement_settings')
    .select('*')
    .eq('is_active', true)
    .in('business_id', businessIds)
    .in('outlet_id', outletIds);

  if (error) throw new Error(`[disbursement_settings] select failed: ${error.message}`);
  return data || [];
}

function calculateRequestAmounts(orders, qrisFeeRatio, payoutFixedFee, payoutFeeTaxRatio) {
  const rows = [];
  let grossAmount = 0;
  let qrisFeeAmount = 0;

  for (const order of orders) {
    const orderAmount = roundMoney(asNumber(order.totalAmount, 0));
    if (orderAmount <= 0) continue;

    const feePerOrder = roundMoney(orderAmount * qrisFeeRatio);
    const netOrder = roundMoney(orderAmount - feePerOrder);

    rows.push({
      order_id: order.id,
      order_amount: orderAmount,
      qris_fee_amount: feePerOrder,
      net_amount: netOrder,
    });

    grossAmount = roundMoney(grossAmount + orderAmount);
    qrisFeeAmount = roundMoney(qrisFeeAmount + feePerOrder);
  }

  const payoutFeeAmount = roundMoney(payoutFixedFee * payoutFeeTaxRatio);
  const netAmount = roundMoney(grossAmount - qrisFeeAmount - payoutFeeAmount);

  return {
    rows,
    grossAmount,
    qrisFeeAmount,
    payoutFeeAmount,
    netAmount,
  };
}

function pickMeaningfulMessage(payload) {
  if (!payload || typeof payload !== 'object') return '';
  const msg = payload.failure_message || payload.error_message || payload.message || payload.reason || '';
  return String(msg || '').trim();
}

async function createXenditPayout({
  disbursementId,
  idempotencyKey,
  channelCode,
  accountNumber,
  accountHolderName,
  amount,
  currency,
  description,
  metadata,
}) {
  const secretKey = process.env.XENDIT_SECRET_KEY || '';
  if (!secretKey) {
    throw new Error('XENDIT_SECRET_KEY is not configured on server.');
  }

  const baseUrl = String(process.env.XENDIT_BASE_URL || 'https://api.xendit.co').replace(/\/+$/, '');
  const url = `${baseUrl}/v2/payouts`;
  const auth = Buffer.from(`${secretKey}:`).toString('base64');

  const payload = {
    reference_id: disbursementId,
    channel_code: channelCode,
    channel_properties: {
      account_number: accountNumber,
      account_holder_name: accountHolderName,
    },
    amount: roundMoney(amount),
    description,
    currency: currency || DEFAULT_CURRENCY,
    metadata: metadata || {},
  };

  const response = await axios.post(url, payload, {
    timeout: 30000,
    validateStatus: () => true,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      'Idempotency-key': idempotencyKey,
    },
  });

  return {
    statusCode: response.status,
    data: response.data || {},
    requestPayload: payload,
  };
}

async function runDisbursementCron(options = {}) {
  const startedAt = new Date();
  const supabase = createSupabaseAdminClient();
  const requestId = options.requestId || createRequestId();
  const triggerSource = options.triggerSource || 'cloud-scheduler';
  const dryRun = !!options.dryRun;
  const force = !!options.force;
  const timezone = options.timeZone || process.env.DISBURSEMENT_TIMEZONE || DEFAULT_TIMEZONE;
  const runDate = options.runDate || getDateKeyInTimeZone(startedAt, timezone);

  const feeRule = await getActiveFeeRule(supabase);
  const qrisFeeRatio = asNumber(feeRule.qris_fee_ratio, 0.007);
  const payoutFixedFee = asNumber(feeRule.payout_fixed_fee, 2500);
  const payoutFeeTaxRatio = asNumber(feeRule.payout_fee_tax_ratio, 1.11);
  const holdDays = Math.max(0, Math.floor(asNumber(feeRule.settlement_hold_days, 3)));
  const cutoffIso = new Date(startedAt.getTime() - holdDays * 24 * 60 * 60 * 1000).toISOString();

  const rawOrders = await fetchCandidateOrders(supabase);
  const maturedOrders = rawOrders.filter((order) => {
    if (String(order.status || '').toLowerCase() !== 'completed') return false;
    if (String(order.paymentStatus || '').toLowerCase() !== 'paid') return false;
    if (order.is_disbursed) return false;
    if (!order.is_xendit) return false;
    if (order.disbursement_id) return false;

    if (force) return true;

    const ageSource = order.updated_at || order.created_at;
    if (!ageSource) return false;
    const age = new Date(ageSource).toISOString();
    return age <= cutoffIso;
  });

  const linkedOrderIds = await fetchAlreadyLinkedOrders(
    supabase,
    maturedOrders.map((order) => order.id)
  );

  const eligibleOrders = maturedOrders.filter((order) => !linkedOrderIds.has(order.id));
  const grouped = groupOrdersByBusinessAndOutlet(eligibleOrders);

  if (grouped.size === 0) {
    return {
      ok: true,
      requestId,
      triggerSource,
      runDate,
      dryRun,
      force,
      holdDays,
      feeRuleId: feeRule.id,
      groupsTotal: 0,
      groupsProcessed: 0,
      groupsFailed: 0,
      disbursementsCreated: 0,
      ordersEvaluated: rawOrders.length,
      ordersEligible: eligibleOrders.length,
      message: 'No eligible orders to disburse.',
      details: [],
    };
  }

  const keys = [...grouped.keys()];
  const businessIds = [...new Set(keys.map((key) => key.split('::')[0]))];
  const outletIds = [...new Set(keys.map((key) => key.split('::')[1]))];
  const settings = await fetchDisbursementSettings(supabase, businessIds, outletIds);
  const settingsMap = new Map(settings.map((row) => [`${row.business_id}::${row.outlet_id}`, row]));

  const details = [];
  let groupsProcessed = 0;
  let groupsFailed = 0;
  let disbursementsCreated = 0;
  let ordersLinked = 0;
  let ordersMarkedDisbursed = 0;

  for (const [groupKey, orders] of grouped.entries()) {
    const [businessId, outletId] = groupKey.split('::');
    const setting = settingsMap.get(groupKey);

    const detail = {
      businessId,
      outletId,
      ordersCount: orders.length,
      status: 'skipped',
      message: '',
      disbursementId: null,
      netAmount: 0,
      requestId: null,
    };

    if (!setting) {
      detail.status = 'skipped';
      detail.message = 'No active disbursement setting found for outlet.';
      details.push(detail);
      continue;
    }

    const amounts = calculateRequestAmounts(orders, qrisFeeRatio, payoutFixedFee, payoutFeeTaxRatio);
    detail.netAmount = amounts.netAmount;

    if (amounts.rows.length === 0 || amounts.netAmount <= 0) {
      detail.status = 'failed';
      detail.message = 'Computed net payout amount is zero or negative.';
      groupsFailed += 1;
      details.push(detail);
      continue;
    }

    const disbursementId = createDisbursementId();
    const idempotencyKey = disbursementId;
    const description = `Orderin disbursement ${outletId} ${runDate}`;
    detail.disbursementId = disbursementId;

    if (dryRun) {
      detail.status = 'dry-run';
      detail.message = 'Dry-run mode: disbursement request and payout were not created.';
      details.push(detail);
      groupsProcessed += 1;
      continue;
    }

    const requestPayload = {
      disbursement_id: disbursementId,
      idempotency_key: idempotencyKey,
      business_id: businessId,
      outlet_id: outletId,
      disbursement_setting_id: setting.id,
      fee_rule_id: feeRule.id,
      channel_code: setting.channel_code,
      account_number: setting.account_number,
      account_holder_name: setting.account_holder_name,
      currency: feeRule.currency || DEFAULT_CURRENCY,
      gross_amount: amounts.grossAmount,
      qris_fee_amount: amounts.qrisFeeAmount,
      payout_fee_amount: amounts.payoutFeeAmount,
      net_amount: amounts.netAmount,
      order_count: amounts.rows.length,
      status: 'queued',
      description,
      scheduled_for_date: runDate,
      request_source: triggerSource,
      metadata: {
        request_id: requestId,
        trigger_source: triggerSource,
        cutoff_iso: cutoffIso,
        hold_days: holdDays,
        version: DISBURSEMENT_CRON_VERSION,
      },
    };

    let requestRow = null;
    const insertRequest = await supabase
      .from('disbursement_requests')
      .insert(requestPayload)
      .select('*')
      .single();

    if (insertRequest.error) {
      detail.status = 'failed';
      detail.message = `[disbursement_requests] insert failed: ${insertRequest.error.message}`;
      groupsFailed += 1;
      details.push(detail);
      continue;
    }

    requestRow = insertRequest.data;
    detail.requestId = requestRow.id;
    disbursementsCreated += 1;

    const requestOrderRows = amounts.rows.map((row) => ({
      disbursement_request_id: requestRow.id,
      order_id: row.order_id,
      business_id: businessId,
      outlet_id: outletId,
      order_amount: row.order_amount,
      qris_fee_amount: row.qris_fee_amount,
      net_amount: row.net_amount,
    }));

    const linkOrders = await supabase.from('disbursement_request_orders').insert(requestOrderRows);
    if (linkOrders.error) {
      await supabase
        .from('disbursement_requests')
        .update({
          status: 'failed',
          error_message: `[disbursement_request_orders] insert failed: ${linkOrders.error.message}`,
        })
        .eq('id', requestRow.id);

      detail.status = 'failed';
      detail.message = `[disbursement_request_orders] insert failed: ${linkOrders.error.message}`;
      groupsFailed += 1;
      details.push(detail);
      continue;
    }

    ordersLinked += requestOrderRows.length;

    await logDisbursementEvent(supabase, {
      disbursement_request_id: requestRow.id,
      log_type: 'scheduler',
      message: 'Disbursement request created by scheduler.',
      payload: {
        request_id: requestId,
        trigger_source: triggerSource,
        run_date: runDate,
        cutoff_iso: cutoffIso,
        gross_amount: amounts.grossAmount,
        qris_fee_amount: amounts.qrisFeeAmount,
        payout_fee_amount: amounts.payoutFeeAmount,
        net_amount: amounts.netAmount,
        orders_count: requestOrderRows.length,
      },
    });

    const payoutMetadata = {
      business_id: businessId,
      outlet_id: outletId,
      order_count: requestOrderRows.length,
      disbursement_id: disbursementId,
    };

    try {
      const payoutResult = await createXenditPayout({
        disbursementId,
        idempotencyKey,
        channelCode: setting.channel_code,
        accountNumber: setting.account_number,
        accountHolderName: setting.account_holder_name,
        amount: amounts.netAmount,
        currency: feeRule.currency || DEFAULT_CURRENCY,
        description,
        metadata: payoutMetadata,
      });

      await logDisbursementEvent(supabase, {
        disbursement_request_id: requestRow.id,
        log_type: 'xendit-request',
        message: 'Payout request sent to Xendit.',
        payload: {
          endpoint: '/v2/payouts',
          idempotency_key: idempotencyKey,
          reference_id: disbursementId,
          channel_code: setting.channel_code,
          channel_properties: {
            account_number: maskAccountNumber(setting.account_number),
            account_holder_name: setting.account_holder_name,
          },
          amount: roundMoney(amounts.netAmount),
          currency: feeRule.currency || DEFAULT_CURRENCY,
        },
      });

      const statusCode = payoutResult.statusCode;
      const payoutData = payoutResult.data || {};
      const normalizedStatus = normalizeXenditStatus(payoutData.status);
      const failureMessage = pickMeaningfulMessage(payoutData);

      await logDisbursementEvent(supabase, {
        disbursement_request_id: requestRow.id,
        log_type: statusCode >= 200 && statusCode < 300 ? 'xendit-response' : 'xendit-error',
        status_code: statusCode,
        message:
          statusCode >= 200 && statusCode < 300
            ? 'Payout response received from Xendit.'
            : 'Xendit payout request returned non-2xx status.',
        payload: payoutData,
      });

      const requestPatch = {
        status: statusCode >= 200 && statusCode < 300 ? normalizedStatus : 'failed',
        xendit_payout_id: payoutData.id || null,
        xendit_reference_id: payoutData.reference_id || disbursementId,
        requested_at: new Date().toISOString(),
        processed_at:
          normalizedStatus === 'succeeded' || normalizedStatus === 'failed' || normalizedStatus === 'reversed'
            ? new Date().toISOString()
            : null,
        error_message: statusCode >= 200 && statusCode < 300 ? null : failureMessage || `HTTP ${statusCode}`,
      };

      await supabase.from('disbursement_requests').update(requestPatch).eq('id', requestRow.id);

      if (requestPatch.status === 'succeeded') {
        const nowIso = new Date().toISOString();
        const marked = await chunkedMarkOrdersDisbursed(
          supabase,
          requestOrderRows.map((row) => row.order_id),
          disbursementId,
          nowIso
        );

        await supabase
          .from('disbursement_requests')
          .update({ disbursed_at: nowIso, processed_at: nowIso })
          .eq('id', requestRow.id);

        ordersMarkedDisbursed += marked;
      }

      detail.status = requestPatch.status;
      detail.message =
        statusCode >= 200 && statusCode < 300
          ? 'Payout request sent successfully.'
          : `Xendit returned HTTP ${statusCode}.`;
      details.push(detail);
      groupsProcessed += 1;
    } catch (error) {
      const message = String(error?.message || error);
      await supabase
        .from('disbursement_requests')
        .update({
          status: 'failed',
          requested_at: new Date().toISOString(),
          error_message: message,
        })
        .eq('id', requestRow.id);

      await logDisbursementEvent(supabase, {
        disbursement_request_id: requestRow.id,
        log_type: 'xendit-error',
        message: 'Failed to call Xendit payout API.',
        payload: { error: message },
      });

      detail.status = 'failed';
      detail.message = message;
      details.push(detail);
      groupsFailed += 1;
    }
  }

  return {
    ok: groupsFailed === 0,
    requestId,
    triggerSource,
    runDate,
    dryRun,
    force,
    cutoffIso,
    holdDays,
    feeRuleId: feeRule.id,
    feeRule: {
      qris_fee_ratio: qrisFeeRatio,
      payout_fixed_fee: payoutFixedFee,
      payout_fee_tax_ratio: payoutFeeTaxRatio,
      currency: feeRule.currency || DEFAULT_CURRENCY,
    },
    groupsTotal: grouped.size,
    groupsProcessed,
    groupsFailed,
    disbursementsCreated,
    ordersEvaluated: rawOrders.length,
    ordersEligible: eligibleOrders.length,
    ordersLinked,
    ordersMarkedDisbursed,
    details,
  };
}

function extractWebhookValues(payload, headers) {
  const obj = payload && typeof payload === 'object' ? payload : {};
  const nested = obj.data && typeof obj.data === 'object' ? obj.data : {};

  const referenceId =
    obj.reference_id ||
    nested.reference_id ||
    obj.external_id ||
    nested.external_id ||
    obj.disbursement_id ||
    null;
  const payoutId = obj.id || nested.id || obj.payout_id || nested.payout_id || null;
  const status = obj.status || nested.status || null;
  const eventName =
    obj.event ||
    obj.event_name ||
    nested.event ||
    String(headers?.['x-callback-event'] || headers?.['x-xendit-event'] || '');
  const failureMessage = pickMeaningfulMessage(obj) || pickMeaningfulMessage(nested);

  return {
    referenceId: referenceId ? String(referenceId) : null,
    payoutId: payoutId ? String(payoutId) : null,
    status: status ? String(status) : null,
    eventName: eventName ? String(eventName) : null,
    failureMessage,
  };
}

function compactHeaders(headers) {
  const safe = {};
  if (!headers || typeof headers !== 'object') return safe;

  const allowList = [
    'content-type',
    'user-agent',
    'x-callback-event',
    'x-xendit-event',
    'x-forwarded-for',
    'x-forwarded-proto',
    'x-jualin-secret',
  ];

  for (const key of allowList) {
    if (headers[key] === undefined) continue;
    const value = headers[key];
    if (Array.isArray(value)) {
      safe[key] = value.map((item) => String(item).slice(0, 200));
    } else {
      safe[key] = String(value).slice(0, 200);
    }
  }

  return safe;
}

async function processDisbursementWebhook(options = {}) {
  const supabase = createSupabaseAdminClient();
  const payload = options.payload || {};
  const headers = options.headers || {};
  const nowIso = new Date().toISOString();

  const extracted = extractWebhookValues(payload, headers);
  const normalizedStatus = normalizeXenditStatus(extracted.status);

  let requestRow = null;
  if (extracted.referenceId) {
    const byRef = await supabase
      .from('disbursement_requests')
      .select('*')
      .eq('disbursement_id', extracted.referenceId)
      .maybeSingle();
    if (byRef.error) {
      throw new Error(`[disbursement_requests] find by disbursement_id failed: ${byRef.error.message}`);
    }
    requestRow = byRef.data || null;
  }

  if (!requestRow && extracted.payoutId) {
    const byPayoutId = await supabase
      .from('disbursement_requests')
      .select('*')
      .eq('xendit_payout_id', extracted.payoutId)
      .maybeSingle();
    if (byPayoutId.error) {
      throw new Error(`[disbursement_requests] find by xendit_payout_id failed: ${byPayoutId.error.message}`);
    }
    requestRow = byPayoutId.data || null;
  }

  if (!requestRow) {
    await insertWebhookLog(supabase, {
      disbursement_request_id: null,
      xendit_payout_id: extracted.payoutId,
      reference_id: extracted.referenceId,
      event_name: extracted.eventName,
      status: extracted.status,
      headers: compactHeaders(headers),
      payload,
      process_result: 'request_not_found',
      received_at: nowIso,
      processed_at: nowIso,
    });

    return {
      ok: false,
      status: 'request_not_found',
      referenceId: extracted.referenceId,
      xenditPayoutId: extracted.payoutId,
      message: 'No disbursement request matched webhook payload.',
    };
  }

  const requestPatch = {
    status: normalizedStatus,
    xendit_payout_id: extracted.payoutId || requestRow.xendit_payout_id || null,
    xendit_reference_id: extracted.referenceId || requestRow.xendit_reference_id || requestRow.disbursement_id,
    processed_at: nowIso,
    error_message:
      normalizedStatus === 'failed' || normalizedStatus === 'reversed' ? extracted.failureMessage || null : null,
    disbursed_at: normalizedStatus === 'succeeded' ? nowIso : requestRow.disbursed_at,
  };

  const updateRequest = await supabase.from('disbursement_requests').update(requestPatch).eq('id', requestRow.id);
  if (updateRequest.error) {
    throw new Error(`[disbursement_requests] update from webhook failed: ${updateRequest.error.message}`);
  }

  await logDisbursementEvent(supabase, {
    disbursement_request_id: requestRow.id,
    log_type: 'webhook',
    message: 'Webhook payout status processed.',
    payload: {
      reference_id: extracted.referenceId,
      xendit_payout_id: extracted.payoutId,
      event_name: extracted.eventName,
      status: extracted.status,
      normalized_status: normalizedStatus,
      failure_message: extracted.failureMessage || null,
    },
  });

  let ordersMarkedDisbursed = 0;
  if (normalizedStatus === 'succeeded') {
    const { data: orderRefs, error: orderRefErr } = await supabase
      .from('disbursement_request_orders')
      .select('order_id')
      .eq('disbursement_request_id', requestRow.id);

    if (orderRefErr) {
      throw new Error(`[disbursement_request_orders] select for webhook failed: ${orderRefErr.message}`);
    }

    const orderIds = (orderRefs || []).map((row) => row.order_id).filter(Boolean);
    ordersMarkedDisbursed = await chunkedMarkOrdersDisbursed(
      supabase,
      orderIds,
      requestRow.disbursement_id,
      nowIso
    );
  }

  await insertWebhookLog(supabase, {
    disbursement_request_id: requestRow.id,
    xendit_payout_id: extracted.payoutId || requestRow.xendit_payout_id || null,
    reference_id: extracted.referenceId || requestRow.disbursement_id,
    event_name: extracted.eventName,
    status: extracted.status,
    headers: compactHeaders(headers),
    payload,
    process_result: `updated:${normalizedStatus}`,
    received_at: nowIso,
    processed_at: nowIso,
  });

  return {
    ok: true,
    status: normalizedStatus,
    disbursementRequestId: requestRow.id,
    disbursementId: requestRow.disbursement_id,
    xenditPayoutId: extracted.payoutId || requestRow.xendit_payout_id || null,
    ordersMarkedDisbursed,
  };
}

module.exports = {
  runDisbursementCron,
  processDisbursementWebhook,
};
