
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Role, AppView } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

interface MenuItem {
  id: AppView;
  label: string;
  icon: React.ReactNode;
  allowedRoles: Role[];
  badge?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate }) => {
  const { user, activeOutlet, accessibleOutlets, selectOutlet, logout } = useAuth();
  const [isOutletMenuOpen, setIsOutletMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOutletMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);

  if (!user || !activeOutlet) return null;

  const handleOutletSelect = (outletId: string) => {
    selectOutlet(outletId);
    setIsOutletMenuOpen(false);
  };

  const menuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      allowedRoles: ['owner', 'manager'],
      icon: <path d="M3 3h7v7H3V3zm11 0h7v7h-7V3zm0 11h7v7h-7V3zm0 11h7v7h-7v-7zM3 14h7v7H3v-7z" />
    },
    {
      id: 'pos',
      label: 'New Order (POS)',
      allowedRoles: ['owner', 'manager', 'cashier'],
      icon: <path d="M12 4v16m8-8H4" />,
      badge: "SALE"
    },
    {
      id: 'orders',
      label: 'Active Orders',
      allowedRoles: ['owner', 'manager', 'cashier'],
      icon: <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    },
    {
      id: 'payments',
      label: 'Payments',
      allowedRoles: ['owner', 'manager', 'cashier'],
      icon: <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    },
    {
      id: 'kds',
      label: 'Kitchen Display',
      allowedRoles: ['owner', 'manager', 'kitchen'],
      icon: <path d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />,
      badge: "LIVE"
    },
    {
      id: 'reports',
      label: 'Reports',
      allowedRoles: ['owner', 'manager'],
      icon: <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    },
    {
      id: 'menu',
      label: 'Menu Mgmt',
      allowedRoles: ['owner'],
      icon: <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    },
    {
      id: 'settings',
      label: 'Settings',
      allowedRoles: ['owner', 'manager'],
      icon: <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    },
  ];

  const filteredMenu = menuItems.filter(item => item.allowedRoles.includes(user.role));

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col fixed inset-y-0 z-20">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <img src="https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/Orderin-Icon.webp" alt="Orderin" className="h-8 w-8 rounded-lg mr-3 shadow-sm" />
          <span className="text-lg font-bold text-gray-900 tracking-tight">Orderin POS</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {filteredMenu.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors group relative
                ${currentView === item.id
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <svg className={`mr-3 h-5 w-5 ${currentView === item.id ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-500'}`} 
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {item.icon}
              </svg>
              {item.label}
              {item.badge && (
                <span className="ml-auto bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-[10px] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-center text-gray-400">v1.0.0 &bull; {user.role}</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-10 px-8 flex items-center justify-between shadow-sm">
           
           {/* Outlet Switcher */}
           <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setIsOutletMenuOpen(!isOutletMenuOpen)}
                className="flex items-center space-x-3 hover:bg-gray-50 p-2 rounded-lg transition-colors group border border-transparent hover:border-gray-200"
              >
                <div className="flex flex-col items-start">
                  <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Active Outlet</span>
                  <div className="flex items-center">
                    <span className="text-sm font-bold text-gray-900">{activeOutlet.name}</span>
                    <svg className={`w-4 h-4 ml-2 text-gray-400 transition-transform ${isOutletMenuOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </button>

              {/* Dropdown Menu */}
              {isOutletMenuOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-100 py-1 overflow-hidden">
                  <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase">Switch Location</p>
                  </div>
                  {accessibleOutlets.map(outlet => (
                    <button
                      key={outlet.id}
                      onClick={() => handleOutletSelect(outlet.id)}
                      className="w-full text-left px-4 py-3 text-sm hover:bg-indigo-50 transition-colors flex items-center justify-between"
                    >
                      <div>
                        <p className={`font-medium ${outlet.id === activeOutlet.id ? 'text-indigo-700' : 'text-gray-900'}`}>
                          {outlet.name}
                        </p>
                        <p className="text-xs text-gray-500">{outlet.address}</p>
                      </div>
                      {outlet.id === activeOutlet.id && (
                        <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                      )}
                    </button>
                  ))}
                </div>
              )}
           </div>

           {/* User Profile & Logout */}
           <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className="text-right mr-3 hidden md:block">
                  <p className="text-sm font-medium text-gray-900">{user.fullName}</p>
                  <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                </div>
                <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full bg-gray-100 border border-gray-200" />
              </div>
              <div className="h-8 w-px bg-gray-200 mx-2"></div>
              <button 
                onClick={logout}
                className="text-gray-500 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                title="Sign Out"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
           </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-8 bg-gray-50 overflow-hidden">
          <div className="max-w-[1600px] mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
