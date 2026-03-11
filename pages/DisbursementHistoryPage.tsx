import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { Button } from '../components/Button';
import type { Outlet } from '../types';

type DisbursementStatus =
  | 'queued'
  | 'requested'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'reversed'
  | 'cancelled'
  | 'all';

interface DisbursementRequestRow {
  id: string;
  disbursement_id: string;
  business_id: string;
  outlet_id: string;
  channel_code: string;
  gross_amount: number;
  qris_fee_amount: number;
  payout_fee_amount: number;
  net_amount: number;
  order_count: number;
  status: DisbursementStatus;
  error_message?: string | null;
  created_at: string;
  processed_at?: string | null;
  disbursed_at?: string | null;
}

interface BankChannel {
  channel_code: string;
  channel_name: string;
}

interface UpcomingOrderRow {
  id: string;
  outletId?: string | null;
  outlet_id?: string | null;
  orderNumber?: string | null;
  order_number?: string | null;
  totalAmount?: number | null;
  total_amount?: number | null;
  created_at?: string | null;
  is_xendit?: boolean | null;
  is_disbursed?: boolean | null;
}

interface UpcomingOrderItem {
  id: string;
  outletId: string;
  orderNumber: string;
  totalAmount: number;
  createdAt: string | null;
  estimatedDisbursementAt: string | null;
}

const formatIdr = (value: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number.isFinite(value) ? value : 0
  );

const formatDateTime = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const statusClassMap: Record<string, string> = {
  queued: 'bg-gray-100 text-gray-700',
  requested: 'bg-blue-100 text-blue-700',
  processing: 'bg-amber-100 text-amber-700',
  succeeded: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  reversed: 'bg-orange-100 text-orange-700',
  cancelled: 'bg-zinc-100 text-zinc-700',
};

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

const resolveOrderOutletId = (row: UpcomingOrderRow) => String(row.outletId || row.outlet_id || '');

const resolveOrderNumber = (row: UpcomingOrderRow) => String(row.orderNumber || row.order_number || row.id);

const resolveOrderTotalAmount = (row: UpcomingOrderRow) => {
  const value = Number(row.totalAmount ?? row.total_amount ?? 0);
  return Number.isFinite(value) ? value : 0;
};

const buildEstimatedDisbursementAt = (createdAt?: string | null) => {
  if (!createdAt) return null;
  const createdTime = new Date(createdAt).getTime();
  if (Number.isNaN(createdTime)) return null;
  return new Date(createdTime + THREE_DAYS_MS).toISOString();
};

export const DisbursementHistoryPage = () => {
  const { activeBusiness, activeOutlet } = useAuth();
  const [statusFilter, setStatusFilter] = useState<DisbursementStatus>('all');

  const requestFilters = useMemo(
    () => ({
      business_id: activeBusiness?.id || '__none__',
      ...(activeOutlet?.id ? { outlet_id: activeOutlet.id } : {}),
    }),
    [activeBusiness?.id, activeOutlet?.id]
  );

  const {
    data: disbursementRows,
    loading,
    error,
    refresh: refreshHistory,
  } = useResource<DisbursementRequestRow>('disbursementRequests', requestFilters, {
    autoFetch: true,
    businessScoped: false,
  });

  const upcomingOrderFilters = useMemo(
    () => ({
      ...(activeOutlet?.id ? { outletId: activeOutlet.id } : {}),
      is_xendit: true,
      is_disbursed: false,
    }),
    [activeOutlet?.id]
  );

  const {
    data: upcomingOrderRows,
    loading: upcomingLoading,
    error: upcomingError,
    refresh: refreshUpcomingOrders,
  } = useResource<UpcomingOrderRow>('orders', upcomingOrderFilters);

  const { data: outlets } = useResource<Outlet>('outlets');
  const { data: bankChannels } = useResource<BankChannel>(
    'xenditBankChannels',
    { is_active: true, country: 'Indonesia' },
    { autoFetch: true, businessScoped: false }
  );

  const outletsById = useMemo(() => {
    const map: Record<string, Outlet> = {};
    for (const outlet of outlets || []) map[outlet.id] = outlet;
    return map;
  }, [outlets]);

  const bankChannelNameByCode = useMemo(() => {
    const map: Record<string, string> = {};
    for (const channel of bankChannels || []) {
      if (!channel.channel_code) continue;
      map[channel.channel_code] = channel.channel_name || 'Bank tidak diketahui';
    }
    return map;
  }, [bankChannels]);

  const filteredRows = useMemo(() => {
    const sorted = [...(disbursementRows || [])].sort((a, b) => {
      const aTime = new Date(a.created_at || 0).getTime();
      const bTime = new Date(b.created_at || 0).getTime();
      return bTime - aTime;
    });

    if (statusFilter === 'all') return sorted;
    return sorted.filter((row) => String(row.status || '').toLowerCase() === statusFilter);
  }, [disbursementRows, statusFilter]);

  const upcomingOrders = useMemo<UpcomingOrderItem[]>(() => {
    return (upcomingOrderRows || [])
      .filter((row) => row.is_xendit === true && row.is_disbursed === false)
      .map((row) => ({
        id: row.id,
        outletId: resolveOrderOutletId(row),
        orderNumber: resolveOrderNumber(row),
        totalAmount: resolveOrderTotalAmount(row),
        createdAt: row.created_at || null,
        estimatedDisbursementAt: buildEstimatedDisbursementAt(row.created_at),
      }))
      .sort((a, b) => {
        const aTime = new Date(a.estimatedDisbursementAt || 0).getTime();
        const bTime = new Date(b.estimatedDisbursementAt || 0).getTime();
        return aTime - bTime;
      });
  }, [upcomingOrderRows]);

  const upcomingTotalAmount = useMemo(
    () => upcomingOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0),
    [upcomingOrders]
  );

  const handleRefresh = async () => {
    await Promise.all([refreshHistory(), refreshUpcomingOrders()]);
  };

  const isPageLoading = loading || upcomingLoading;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Disbursement - Riwayat</h2>
          <p className="text-gray-500">
            Riwayat payout Xendit untuk <strong>{activeBusiness?.name || '-'}</strong>
            {activeOutlet?.name ? (
              <>
                {' '}
                pada outlet <strong>{activeOutlet.name}</strong>
              </>
            ) : null}
            .
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DisbursementStatus)}
          >
            <option value="all">Semua Status</option>
            <option value="queued">Queued</option>
            <option value="requested">Requested</option>
            <option value="processing">Processing</option>
            <option value="succeeded">Succeeded</option>
            <option value="failed">Failed</option>
            <option value="reversed">Reversed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button variant="secondary" onClick={() => void handleRefresh()} disabled={isPageLoading}>
            Refresh
          </Button>
        </div>
      </header>

      {error ? <div className="text-sm text-red-600">Gagal memuat data: {error}</div> : null}
      {upcomingError ? <div className="text-sm text-red-600">Gagal memuat upcoming disbursement: {upcomingError}</div> : null}

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Upcoming Disbursement</h3>
          <p className="text-sm text-gray-500">
            Order Xendit belum disburse dengan
            estimasi payout H+3.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-4 py-4 border-b border-gray-200 bg-gray-50">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Total Order</p>
            <p className="text-xl font-bold text-gray-900">{upcomingOrders.length}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Estimasi Nominal Disbursement</p>
            <p className="text-xl font-bold text-gray-900">{formatIdr(upcomingTotalAmount)}</p>
          </div>
        </div>

        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nominal</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Waktu Order</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estimasi Disburse</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {upcomingLoading ? (
              <tr>
                <td className="px-4 py-8 text-sm text-center text-gray-500" colSpan={5}>
                  Memuat upcoming disbursement...
                </td>
              </tr>
            ) : upcomingOrders.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-sm text-center text-gray-500" colSpan={5}>
                  Belum ada order upcoming disbursement.
                </td>
              </tr>
            ) : (
              upcomingOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 align-top">
                    <div className="text-sm font-semibold text-gray-900">{order.orderNumber}</div>
                    <div className="text-xs text-gray-500 mt-1">ID: {order.id}</div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700 align-top">
                    {outletsById[order.outletId]?.name || order.outletId || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-gray-900 align-top">
                    {formatIdr(order.totalAmount)}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700 align-top">{formatDateTime(order.createdAt)}</td>
                  <td className="px-4 py-4 text-sm text-gray-700 align-top">
                    {formatDateTime(order.estimatedDisbursementAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID Disbursement</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nominal Bersih</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Waktu Dibuat</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Diproses</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {loading ? (
              <tr>
                <td className="px-4 py-8 text-sm text-center text-gray-500" colSpan={6}>
                  Memuat riwayat disbursement...
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-sm text-center text-gray-500" colSpan={6}>
                  Belum ada data disbursement.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const status = String(row.status || '').toLowerCase();
                const channelName = bankChannelNameByCode[row.channel_code] || 'Bank terkonfigurasi';
                return (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 align-top">
                      <div className="text-sm font-semibold text-gray-900">{row.disbursement_id}</div>
                      <div className="text-xs text-gray-500 mt-1">Order: {row.order_count || 0}</div>
                      <div className="text-xs text-gray-500 mt-1">Channel: {channelName}</div>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-700 align-top">
                      {outletsById[row.outlet_id]?.name || row.outlet_id}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <div className="text-sm font-semibold text-gray-900">{formatIdr(Number(row.net_amount || 0))}</div>
                      <div className="text-xs text-gray-500 mt-1">Gross: {formatIdr(Number(row.gross_amount || 0))}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Fee QRIS: {formatIdr(Number(row.qris_fee_amount || 0))} | Payout Fee:{' '}
                        {formatIdr(Number(row.payout_fee_amount || 0))}
                      </div>
                      {row.error_message ? (
                        <div className="text-xs text-red-600 mt-2">Error: {row.error_message}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                          statusClassMap[status] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {status || 'unknown'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-700 align-top">{formatDateTime(row.created_at)}</td>
                    <td className="px-4 py-4 text-sm text-gray-700 align-top">
                      <div>{formatDateTime(row.processed_at)}</div>
                      {row.disbursed_at ? <div className="text-xs text-gray-500">Disbursed: {formatDateTime(row.disbursed_at)}</div> : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
