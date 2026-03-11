
import React, { useMemo, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Sidebar, SubMenuItem } from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { Button } from '../components/Button';

// --- Icons ---
const Icons = {
  Dashboard: <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Building: <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Globe: <path d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Cart: <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  List: <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Fire: <path d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  CreditCard: <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Box: <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Users: <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Chart: <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Cog: <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Table: <path d="M4 6h16M4 10h16M4 14h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Grid: <path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 01-2 2v-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Tag: <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 8V3c0-1.105.895-2 2-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Ticket: <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Book: <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Bundle: <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Briefcase: <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Key: <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Receipt: <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Percent: <path d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Clock: <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Calendar: <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  ClipboardCheck: <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  UserGroup: <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Cube: <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Scale: <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Beaker: <path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  Refresh: <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  PresentationChart: <path d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
  ClipboardList: <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />,
};

const SVGIcon = ({ children }: { children?: React.ReactNode }) => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">{children}</svg>
);

// --- Navigation Configuration ---
type TopMenuKey = 'dashboard' | 'bisnis' | 'operasional' | 'disbursement' | 'produk' | 'laporan';

interface NavConfigItem {
  key: TopMenuKey;
  label: string;
  allowedRoles: Role[];
  subMenus: (SubMenuItem & { allowedRoles: Role[] })[];
}

const NAV_CONFIG: NavConfigItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    allowedRoles: ['owner', 'manager'],
    subMenus: [
      { to: '/app/dashboard', label: 'Ringkasan', icon: <SVGIcon>{Icons.Dashboard}</SVGIcon>, allowedRoles: ['owner', 'manager'] }
    ]
  },
  {
    key: 'bisnis',
    label: 'Bisnis',
    allowedRoles: ['owner'],
    subMenus: [
      { to: '/app/company', label: 'Perusahaan', icon: <SVGIcon>{Icons.Briefcase}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/brand', label: 'Brand', icon: <SVGIcon>{Icons.Tag}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/outlets', label: 'Outlet', icon: <SVGIcon>{Icons.Building}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/users', label: 'Karyawan (Admin)', icon: <SVGIcon>{Icons.UserGroup}</SVGIcon>, allowedRoles: ['owner'], withSeparator: true },
      { to: '/app/access', label: 'Akses', icon: <SVGIcon>{Icons.Key}</SVGIcon>, allowedRoles: ['owner'] },
    ]
  },
  {
    key: 'operasional',
    label: 'Operasional',
    allowedRoles: ['owner', 'manager'],
    subMenus: [
      { to: '/app/channels', label: 'Channel Penjualan', icon: <SVGIcon>{Icons.Globe}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/tables', label: 'Meja & Layout', icon: <SVGIcon>{Icons.Table}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/payment-methods', label: 'Metode Bayar', icon: <SVGIcon>{Icons.CreditCard}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/receipts', label: 'Pengaturan Struk', icon: <SVGIcon>{Icons.Receipt}</SVGIcon>, allowedRoles: ['owner'] },
      
      { to: '/app/staff', label: 'Daftar Staff', icon: <SVGIcon>{Icons.UserGroup}</SVGIcon>, allowedRoles: ['owner', 'manager'], withSeparator: true },
      { to: '/app/shifts', label: 'Jadwal Shift', icon: <SVGIcon>{Icons.Calendar}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/attendance', label: 'Riwayat Absensi', icon: <SVGIcon>{Icons.ClipboardCheck}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      
      { to: '/app/customers', label: 'Daftar Customer', icon: <SVGIcon>{Icons.Users}</SVGIcon>, allowedRoles: ['owner', 'manager'], withSeparator: true },
      { to: '/app/loyalty', label: 'Program Loyalitas', icon: <SVGIcon>{Icons.Percent}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
    ]
  },
  {
    key: 'produk',
    label: 'Menu',
    allowedRoles: ['owner', 'manager'],
    subMenus: [
      { to: '/app/products', label: 'Menu Utama', icon: <SVGIcon>{Icons.Box}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/bundles', label: 'Paket Menu', icon: <SVGIcon>{Icons.Bundle}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/option-groups', label: 'Grup Opsi', icon: <SVGIcon>{Icons.Tag}</SVGIcon>, allowedRoles: ['owner', 'manager'], withSeparator: true },
      { to: '/app/categories', label: 'Kategori', icon: <SVGIcon>{Icons.Grid}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/catalogs', label: 'Katalog', icon: <SVGIcon>{Icons.Book}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      
      // Stock Management Section
      { to: '/app/raw-materials', label: 'Bahan Baku', icon: <SVGIcon>{Icons.Cube}</SVGIcon>, allowedRoles: ['owner', 'manager'], withSeparator: true },
      { to: '/app/recipes', label: 'Resep / Komposisi', icon: <SVGIcon>{Icons.Beaker}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
    ]
  },
  {
    key: 'laporan',
    label: 'Laporan',
    allowedRoles: ['owner', 'manager'],
    subMenus: [
      { to: '/app/reports/sales', label: 'Laporan Penjualan', icon: <SVGIcon>{Icons.Chart}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/reports/menu', label: 'Laporan Menu', icon: <SVGIcon>{Icons.ClipboardList}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/reports/stock', label: 'Laporan Stok', icon: <SVGIcon>{Icons.Cube}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
      { to: '/app/reports/pnl', label: 'Laba Rugi (P&L)', icon: <SVGIcon>{Icons.PresentationChart}</SVGIcon>, allowedRoles: ['owner', 'manager'] },
    ]
  },
  {
    key: 'disbursement',
    label: 'Disbursement',
    allowedRoles: ['owner'],
    subMenus: [
      { to: '/app/disbursement/riwayat', label: 'Riwayat', icon: <SVGIcon>{Icons.Receipt}</SVGIcon>, allowedRoles: ['owner'] },
      { to: '/app/disbursement/pengaturan', label: 'Pengaturan', icon: <SVGIcon>{Icons.Cog}</SVGIcon>, allowedRoles: ['owner'] },
    ]
  },
];

export function AppShell() {
  const { user, logout, activeBusiness, accessibleBusinesses, selectBusiness } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLogout = () => {
    setIsLogoutModalOpen(true);
  };

  // Determine active Top Menu based on current URL
  const activeTopMenu = useMemo(() => {
    const found = NAV_CONFIG.find(nav => 
      nav.subMenus.some(sub => location.pathname.startsWith(sub.to))
    );
    // Default to Dashboard if not found, or first allowed
    return found || NAV_CONFIG.find(nav => nav.allowedRoles.includes(user?.role || 'cashier')) || NAV_CONFIG[0];
  }, [location.pathname, user?.role]);

  // Filter Sidebar items based on role
  const sidebarItems = useMemo(() => {
    if (!user || !activeTopMenu) return [];
    return activeTopMenu.subMenus.filter(item => item.allowedRoles.includes(user.role));
  }, [activeTopMenu, user]);

  // Handle clicking Top Menu (Navigate to first available submenu)
  const handleTopMenuClick = (nav: NavConfigItem) => {
    const firstAllowed = nav.subMenus.find(sub => sub.allowedRoles.includes(user?.role || 'cashier'));
    if (firstAllowed) {
      navigate(firstAllowed.to);
    }
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-gray-50 flex-col overflow-hidden">
      
      {/* Logout Confirmation Modal */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
               <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
               </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Konfirmasi Logout</h3>
            <p className="text-sm text-gray-500 mb-6">Apakah Anda yakin ingin keluar dari aplikasi?</p>
            <div className="flex gap-3">
               <Button variant="secondary" onClick={() => setIsLogoutModalOpen(false)} fullWidth>Batal</Button>
               <Button onClick={confirmLogout} variant="danger" fullWidth>Logout</Button>
            </div>
          </div>
        </div>
      )}

      {/* --- Top Navigation Bar (Updated to #FFF8F4 Theme) --- */}
      <header className="h-16 bg-[#FFF8F4] text-gray-900 flex items-center justify-between px-4 shrink-0 border-b border-gray-200 z-10">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <img src="https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/Orderin-Icon.webp" alt="Orderin" className="h-8 w-8 rounded-lg" />
            <span className="font-bold text-lg tracking-tight hidden md:block text-gray-900">Orderin</span>
          </div>

          <div className="h-8 w-px bg-gray-200 hidden md:block"></div>

          {/* Top Menu Items */}
          <nav className="flex space-x-1 overflow-x-auto scrollbar-hide">
            {NAV_CONFIG.map(nav => {
              if (!nav.allowedRoles.includes(user.role)) return null;
              const isActive = activeTopMenu.key === nav.key;
              return (
                <button
                  key={nav.key}
                  onClick={() => handleTopMenuClick(nav)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive 
                      ? 'bg-indigo-50 text-indigo-700 shadow-sm' 
                      : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          
          {/* User Profile */}
          <div className="flex items-center gap-3">
             <div className="text-right hidden md:block">
               <p className="text-sm font-bold text-gray-900">{user.fullName}</p>
               <p className="text-xs text-gray-500">{user.email}</p>
             </div>
             <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full bg-gray-100 border border-gray-200" />
          </div>
          
          <button 
             onClick={handleLogout}
             className="p-2 bg-gray-100 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors text-gray-500"
             title="Sign Out"
           >
             <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
             </svg>
           </button>
        </div>
      </header>

      {/* --- Main Layout: Sidebar + Content --- */}
      <div className="flex-1 flex overflow-hidden">
        {/* Dynamic Sidebar */}
        {sidebarItems.length > 0 && (
          <Sidebar 
            title={activeTopMenu.label} 
            items={sidebarItems} 
            activeBusiness={activeBusiness}
            accessibleBusinesses={accessibleBusinesses}
            onSelectBusiness={selectBusiness}
            onSwitchBusiness={() => navigate('/select-business?switch=1')}
          />
        )}

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-gray-50 p-6 relative">
           <Outlet />
        </main>
      </div>
    </div>
  );
}
