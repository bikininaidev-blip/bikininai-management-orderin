// src/pages/DashboardPage.tsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { useResource } from '../hooks/useResource';
import type { Order, Product } from '../types';

// --- COMPONENTS ---

const StatCard = ({ title, value, subtext, trend, icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-start justify-between hover:border-indigo-200 transition-colors">
    <div>
      <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{title}</p>
      <h3 className="text-2xl font-bold text-gray-900 mt-1">{value}</h3>
      <div className="flex items-center mt-2 gap-2">
        <span
          className={`text-xs font-bold px-1.5 py-0.5 rounded ${
            trend === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {trend === 'up' ? '↑' : '↓'} {subtext}
        </span>
        <span className="text-xs text-gray-400">vs kemarin</span>
      </div>
    </div>
    <div className={`p-3 rounded-lg ${color} text-white shadow-sm`}>{icon}</div>
  </div>
);

// ---------- LINE CHART (SVG) ----------
type LinePoint = { x: number; y: number; label: string; value: number };

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

const formatCompactId = (n: number) => {
  const v = Number(n || 0);
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) >= 1_000_000_000) return `${Math.round(v / 1_000_000_000)}B`;
  if (Math.abs(v) >= 1_000_000) return `${Math.round(v / 1_000_000)}JT`;
  if (Math.abs(v) >= 1_000) return `${Math.round(v / 1_000)}RB`;
  return `${Math.round(v)}`;
};

const LineChart = ({
  title,
  subtitle,
  data,
  valuePrefix,
  valueFormatter,
}: {
  title: string;
  subtitle: string;
  data: { label: string; value: number }[];
  valuePrefix?: string;
  valueFormatter?: (n: number) => string;
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // chart geometry
  const W = 720;
  const H = 240;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 34;

  const safeData = Array.isArray(data) ? data : [];
  const values = safeData.map((d) => Number(d.value) || 0);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);

  // if all same value, expand range a bit so line visible
  const range = maxVal - minVal;
  const minYVal = range === 0 ? minVal - 1 : minVal;
  const maxYVal = range === 0 ? maxVal + 1 : maxVal;

  const points: LinePoint[] = safeData.map((d, i) => {
    const x = safeData.length <= 1 ? padL : padL + (i * (W - padL - padR)) / (safeData.length - 1);

    const v = Number(d.value) || 0;
    const t = (v - minYVal) / (maxYVal - minYVal); // 0..1
    const y = padT + (1 - t) * (H - padT - padB);

    return { x, y, label: d.label, value: v };
  });

  const lineD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');

  const areaD =
    points.length > 0
      ? `${lineD} L ${points[points.length - 1].x.toFixed(2)} ${(H - padB).toFixed(2)} L ${points[0].x.toFixed(
          2
        )} ${(H - padB).toFixed(2)} Z`
      : '';

  const fmt = valueFormatter ?? ((n: number) => n.toLocaleString('id-ID'));
  const displayVal = (n: number) => `${valuePrefix ?? ''}${fmt(n)}`;

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>

        {hoverIdx != null && points[hoverIdx] ? (
          <div className="text-right">
            <div className="text-xs text-gray-500">{points[hoverIdx].label}</div>
            <div className="text-sm font-bold text-gray-900">{displayVal(points[hoverIdx].value)}</div>
          </div>
        ) : (
          <div className="text-right">
            <div className="text-xs text-gray-500">Range</div>
            <div className="text-sm font-bold text-gray-900">
              {displayVal(minVal)} – {displayVal(maxVal)}
            </div>
          </div>
        )}
      </div>

      <div className="w-full">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-64" role="img" aria-label={title}>
          {/* grid lines */}
          <g>
            {[0, 1, 2, 3].map((i) => {
              const y = padT + (i * (H - padT - padB)) / 3;
              return (
                <line
                  key={i}
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke="rgba(0,0,0,0.06)"
                  strokeWidth="1"
                />
              );
            })}
          </g>

          {/* y labels (left) */}
          <g>
            {[0, 1, 2, 3].map((i) => {
              const t = 1 - i / 3;
              const v = minYVal + t * (maxYVal - minYVal);
              const y = padT + (i * (H - padT - padB)) / 3;
              return (
                <text
                  key={i}
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="rgba(0,0,0,0.40)"
                >
                  {formatCompactId(v)}
                </text>
              );
            })}
          </g>

          {/* area under line */}
          {areaD ? <path d={areaD} fill="rgba(79,70,229,0.12)" /> : null}

          {/* line */}
          <path d={lineD} fill="none" stroke="rgba(79,70,229,0.95)" strokeWidth="3" />

          {/* points + hover */}
          <g>
            {points.map((p, idx) => {
              const isHover = hoverIdx === idx;
              return (
                <g
                  key={idx}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  style={{ cursor: 'default' }}
                >
                  {/* hit area */}
                  <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHover ? 6 : 4}
                    fill="white"
                    stroke="rgba(79,70,229,0.95)"
                    strokeWidth={isHover ? 3 : 2}
                  />

                  {/* tooltip */}
                  {isHover ? (
                    <g>
                      <line x1={p.x} x2={p.x} y1={padT} y2={H - padB} stroke="rgba(79,70,229,0.22)" strokeWidth="2" />
                      <rect
                        x={clamp(p.x - 85, padL, W - padR - 170)}
                        y={clamp(p.y - 44, padT, H - padB - 44)}
                        width={170}
                        height={36}
                        rx={10}
                        fill="rgba(17,24,39,0.92)"
                      />
                      <text
                        x={clamp(p.x - 85, padL, W - padR - 170) + 10}
                        y={clamp(p.y - 44, padT, H - padB - 44) + 14}
                        fontSize="11"
                        fill="rgba(255,255,255,0.75)"
                      >
                        {p.label}
                      </text>
                      <text
                        x={clamp(p.x - 85, padL, W - padR - 170) + 10}
                        y={clamp(p.y - 44, padT, H - padB - 44) + 30}
                        fontSize="13"
                        fontWeight="700"
                        fill="white"
                      >
                        {displayVal(p.value)}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* x labels */}
          <g>
            {points.map((p, idx) => (
              <text key={idx} x={p.x} y={H - 12} textAnchor="middle" fontSize="12" fill="rgba(0,0,0,0.55)">
                {p.label}
              </text>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
};

// ---------- TABLE ----------
const RecentOrdersTable = ({ orders }: { orders: Order[] }) => {
  const navigate = useNavigate();

  const getDisplayOrderNumber = (order: any) => {
    const value = order?.orderNumber ?? order?.order_number;
    if (value !== null && value !== undefined && String(value).trim() !== '') return String(value);
    if (typeof order?.id === 'string' && order.id.trim() !== '') return order.id.slice(-6).toUpperCase();
    return '-';
  };

  const getDisplayTotal = (order: any) =>
    Number(order?.totalAmount ?? order?.total_amount ?? order?.total ?? order?.subtotal ?? 0) || 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold uppercase">Baru</span>;
      case 'cooking':
        return (
          <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-xs font-bold uppercase">Dimasak</span>
        );
      case 'ready':
        return (
          <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-bold uppercase">Siap</span>
        );
      default:
        return (
          <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs font-bold uppercase">{status}</span>
        );
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-full flex flex-col">
      <div className="p-5 border-b border-gray-100 flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-900">Pesanan Terbaru</h3>
        <button onClick={() => navigate('/app/orders')} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
          Lihat Semua
        </button>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipe</th>
              <th className="px-5 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(orders || []).map((order) => (
              <tr key={order.id} className="hover:bg-gray-50">
                <td className="px-5 py-3 text-sm font-bold text-gray-900">
                  #{getDisplayOrderNumber(order)}
                  <div className="text-xs font-normal text-gray-500">
                    {new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>
                <td className="px-5 py-3 text-sm text-gray-600">
                  {order.type === 'dine_in' ? (
                    <span className="flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                        />
                      </svg>{' '}
                      Dine In {order.table_id ? `(${order.table_id})` : ''}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                      </svg>{' '}
                      Takeaway
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 text-center">{getStatusBadge(order.status)}</td>
                <td className="px-5 py-3 text-right text-sm font-medium text-gray-900">
                  Rp {getDisplayTotal(order).toLocaleString('id-ID')}
                </td>
              </tr>
            ))}
            {(orders || []).length === 0 && (
              <tr>
                <td className="px-5 py-6 text-sm text-gray-500" colSpan={4}>
                  Belum ada order.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- Helpers (local, no UI change) ---

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const addDays = (d: Date, days: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
};

const pctChange = (today: number, yesterday: number) => {
  const t = Number(today) || 0;
  const y = Number(yesterday) || 0;
  if (y === 0) return t === 0 ? 0 : 100;
  return ((t - y) / y) * 100;
};

const trendFrom = (today: number, yesterday: number) => {
  const t = Number(today) || 0;
  const y = Number(yesterday) || 0;
  return t >= y ? 'up' : 'down';
};

const fmtPct = (p: number) => {
  const val = Number.isFinite(p) ? p : 0;
  const abs = Math.abs(val);
  const s = abs.toFixed(1).replace(/\.0$/, '.0');
  return `${s}%`;
};

type TopProductRow = { id: string; name: string; sold: number; revenue: number; image?: string };

export const DashboardPage = () => {
  const { user, activeOutlet, activeBusiness } = useAuth();
  const navigate = useNavigate();

  const { data: ordersRaw } = useResource<Order>(
    'orders',
    activeOutlet?.id ? { outletId: activeOutlet.id } : {},
    { autoFetch: true, businessScoped: true }
  );

  const { data: productsRaw } = useResource<Product>('products', {}, { autoFetch: true, businessScoped: true });

  const computed = useMemo(() => {
    const now = new Date();
    const today0 = startOfDay(now);
    const tomorrow0 = addDays(today0, 1);
    const yesterday0 = addDays(today0, -1);

    const last7Start = addDays(today0, -6); // include today -> 7 points

    const scopedOrders = (ordersRaw || [])
      .filter((o) => {
        // extra safety: enforce business/outlet scope at UI layer too
        if (activeBusiness?.id && (o as any).businessId && (o as any).businessId !== activeBusiness.id) return false;
        if (activeOutlet?.id && (o as any).outletId && (o as any).outletId !== activeOutlet.id) return false;
        return true;
      })
      .map((o) => ({
        ...o,
        subtotal: Number((o as any).subtotal) || 0,
        discount: Number((o as any).discount) || 0,
        service: Number((o as any).service ?? (o as any).service_charge) || 0,
        total_amount: Number((o as any).total_amount) || 0,
      }));

    const products = productsRaw || [];
    const productById = new Map<string, Product>();
    const productByName = new Map<string, Product>();
    for (const p of products) {
      if (p?.id) productById.set(p.id, p);
      if ((p as any)?.name) productByName.set((p as any).name, p);
    }

    const isBetween = (iso: string, a: Date, b: Date) => {
      const t = new Date(iso).getTime();
      return t >= a.getTime() && t < b.getTime();
    };

    const isCompletedOrder = (order: any) => String(order?.status || '').toLowerCase() === 'completed';
    const getNetSales = (order: any) =>
      (Number(order?.subtotal) || 0) - (Number(order?.discount) || 0) + (Number(order?.service) || 0);

    // Keep Dashboard sales metrics aligned with Laporan Penjualan basis (completed orders only).
    const completedOrders = scopedOrders.filter(isCompletedOrder);

    // --- TODAY / YESTERDAY metrics (for StatCard trend/subtext) ---
    const todayOrders = completedOrders.filter((o) => isBetween((o as any).created_at, today0, tomorrow0));
    const yesterdayOrders = completedOrders.filter((o) => isBetween((o as any).created_at, yesterday0, today0));

    const salesToday = todayOrders.reduce((sum, o) => sum + getNetSales(o), 0);
    const salesYesterday = yesterdayOrders.reduce((sum, o) => sum + getNetSales(o), 0);

    const ordersTodayCount = todayOrders.length;
    const ordersYesterdayCount = yesterdayOrders.length;

    const aovToday = Math.round(salesToday / (ordersTodayCount || 1));
    const aovYesterday = Math.round(salesYesterday / (ordersYesterdayCount || 1));

    const customersToday = Math.round(ordersTodayCount * 0.8);
    const customersYesterday = Math.round(ordersYesterdayCount * 0.8);

    const salesPct = pctChange(salesToday, salesYesterday);
    const ordersPct = pctChange(ordersTodayCount, ordersYesterdayCount);
    const aovPct = pctChange(aovToday, aovYesterday);
    const customersPct = pctChange(customersToday, customersYesterday);

    // --- Trend 7 days (chronological) for line charts ---
    const revenueSeries: { label: string; value: number }[] = [];
    const orderSeries: { label: string; value: number }[] = [];

    for (let i = 0; i < 7; i++) {
      const dayStart = addDays(last7Start, i);
      const dayEnd = addDays(dayStart, 1);
      const dayOrders = completedOrders.filter((o) => isBetween((o as any).created_at, dayStart, dayEnd));

      const dayRevenue = dayOrders.reduce((sum, o) => sum + getNetSales(o), 0);
      const dayCount = dayOrders.length;

      const dow = dayStart.getDay(); // 0=Sun
      const dayLabel = DAY_LABELS[dow] || '';

      revenueSeries.push({ label: dayLabel, value: dayRevenue });
      orderSeries.push({ label: dayLabel, value: dayCount });
    }

    // --- Top products (last 7 days) ---
    const last7Orders = completedOrders.filter((o) => isBetween((o as any).created_at, last7Start, tomorrow0));
    const agg = new Map<string, { id: string; name: string; sold: number; revenue: number; image?: string }>();

    for (const o of last7Orders) {
      for (const it of ((o as any).items || []) as any[]) {
        const itemId = String((it as any).item_id || '');
        const name = String((it as any).name || 'Item');
        const qty = Number((it as any).quantity) || 0;
        const price = Number((it as any).price) || 0;
        const revenue = price * qty;

        const key = itemId || name;

        const existing = agg.get(key);
        if (existing) {
          existing.sold += qty;
          existing.revenue += revenue;
        } else {
          const p = itemId ? productById.get(itemId) : productByName.get(name);
          agg.set(key, {
            id: itemId || key,
            name,
            sold: qty,
            revenue,
            image: (p as any)?.image,
          });
        }
      }
    }

    const topProducts: TopProductRow[] = Array.from(agg.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // --- Recent orders (newest 5) ---
    const recentOrders: Order[] = [...scopedOrders]
      .sort((a: any, b: any) => new Date((b as any).created_at).getTime() - new Date((a as any).created_at).getTime())
      .slice(0, 5);

    return {
      // values
      salesToday,
      ordersTodayCount,
      aovToday,
      customersToday,

      // statcard trend/subtext computed
      statSales: { trend: trendFrom(salesToday, salesYesterday), subtext: fmtPct(salesPct) },
      statOrders: { trend: trendFrom(ordersTodayCount, ordersYesterdayCount), subtext: fmtPct(ordersPct) },
      statAov: { trend: trendFrom(aovToday, aovYesterday), subtext: fmtPct(aovPct) },
      statCustomers: { trend: trendFrom(customersToday, customersYesterday), subtext: fmtPct(customersPct) },

      // charts
      revenueSeries,
      orderSeries,

      // other UI data
      topProducts,
      recentOrders,
    };
  }, [ordersRaw, productsRaw, activeBusiness?.id, activeOutlet?.id]);

  return (
    <div className="space-y-6 pb-10">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Halo, {user?.fullName?.split(' ')[0]}! 👋</h1>
          <p className="text-gray-500 text-sm mt-1">
            Berikut ringkasan performa <strong>{activeOutlet?.name || activeBusiness?.name || 'Bisnis Anda'}</strong> hari ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => navigate('/app/pos')} className="flex items-center gap-2 shadow-lg shadow-indigo-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Order Baru (POS)
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Penjualan Bersih"
          value={`Rp ${computed.salesToday.toLocaleString('id-ID')}`}
          subtext={computed.statSales.subtext}
          trend={computed.statSales.trend}
          color="bg-indigo-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          }
        />
        <StatCard
          title="Total Order"
          value={computed.ordersTodayCount}
          subtext={computed.statOrders.subtext}
          trend={computed.statOrders.trend}
          color="bg-orange-500"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
              />
            </svg>
          }
        />
        <StatCard
          title="Rata-rata Order (AOV)"
          value={`Rp ${computed.aovToday.toLocaleString('id-ID')}`}
          subtext={computed.statAov.subtext}
          trend={computed.statAov.trend}
          color="bg-blue-500"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
        />
        <StatCard
          title="Pelanggan"
          value={computed.customersToday}
          subtext={computed.statCustomers.subtext}
          trend={computed.statCustomers.trend}
          color="bg-green-600"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          }
        />
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto">
        {/* Left: Charts (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1) Revenue line chart (same look as TSX 2) */}
          <LineChart
            title="Tren Revenue"
            subtitle="7 Hari Terakhir"
            data={computed.revenueSeries}
            valuePrefix="Rp "
            valueFormatter={(n) => Math.round(n).toLocaleString('id-ID')}
          />

          {/* 2) Order count line chart (same look as TSX 2) */}
          <LineChart
            title="Tren Order"
            subtitle="7 Hari Terakhir"
            data={computed.orderSeries}
            valuePrefix=""
            valueFormatter={(n) => `${Math.round(n)}`}
          />

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">Produk Terlaris</h3>
              <button onClick={() => navigate('/app/reports/sales')} className="text-sm text-indigo-600 hover:underline">
                Lihat Laporan Lengkap
              </button>
            </div>
            <div className="space-y-4">
              {computed.topProducts.map((prod, idx) => (
                <div key={prod.id} className="flex items-center gap-4 p-2 hover:bg-gray-50 rounded-lg transition-colors">
                  <span className="font-bold text-gray-400 w-4 text-center">{idx + 1}</span>
                  <img
                    src={
                      prod.image ||
                      'data:image/svg+xml;utf8,' +
                        encodeURIComponent(
                          `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="100%" height="100%" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="10" fill="#9ca3af">No Image</text></svg>`
                        )
                    }
                    alt={prod.name}
                    className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{prod.name}</div>
                    <div className="text-xs text-gray-500">{prod.sold} terjual</div>
                  </div>
                  <div className="text-right font-medium text-gray-900">Rp {prod.revenue.toLocaleString('id-ID')}</div>
                </div>
              ))}
              {computed.topProducts.length === 0 && (
                <div className="text-sm text-gray-500">Belum ada data penjualan untuk 7 hari terakhir.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Activity & Quick Links (1/3) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="min-h-[400px]">
            <RecentOrdersTable orders={computed.recentOrders} />
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">Akses Cepat</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/app/products/new')}
                className="flex flex-col items-center justify-center p-3 rounded-lg border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 mb-2 group-hover:bg-indigo-200">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <span className="text-xs font-medium text-gray-700">Tambah Menu</span>
              </button>

              <button
                onClick={() => navigate('/app/staff')}
                className="flex flex-col items-center justify-center p-3 rounded-lg border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 mb-2 group-hover:bg-orange-200">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                </div>
                <span className="text-xs font-medium text-gray-700">Kelola Staff</span>
              </button>

              <button
                onClick={() => navigate('/app/reports/stock')}
                className="flex flex-col items-center justify-center p-3 rounded-lg border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mb-2 group-hover:bg-blue-200">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <span className="text-xs font-medium text-gray-700">Laporan Stok</span>
              </button>

              <button
                onClick={() => navigate('/app/reports/pnl')}
                className="flex flex-col items-center justify-center p-3 rounded-lg border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 mb-2 group-hover:bg-green-200">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <span className="text-xs font-medium text-gray-700">Laba Rugi</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
