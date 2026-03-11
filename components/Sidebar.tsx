
import React, { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Business } from '../types';

export interface SubMenuItem {
  to: string;
  label: string;
  icon?: React.ReactNode;
  withSeparator?: boolean;
}

interface SidebarProps {
  title: string;
  items: SubMenuItem[];
  activeBusiness: Business | null;
  accessibleBusinesses: Business[]; // Added list of businesses
  onSelectBusiness: (id: string) => void; // Added selection handler
  onSwitchBusiness: () => void; // Kept for "Add Business" navigation
}

export function Sidebar({ title, items, activeBusiness, accessibleBusinesses, onSelectBusiness, onSwitchBusiness }: SidebarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuRef]);

  if (items.length === 0) return null;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shrink-0 transition-all duration-300">
      <div className="h-14 flex items-center px-6 border-b border-gray-100 bg-gray-50/50 shrink-0">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{title}</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((m) => (
          <React.Fragment key={m.to}>
            {m.withSeparator && (
              <div className="my-2 border-t border-gray-100 mx-2"></div>
            )}
            <NavLink
              to={m.to}
              className={({ isActive }) =>
                `flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors group ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-700' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <span className={`mr-3 ${m.icon ? '' : 'hidden'}`}>{m.icon}</span>
              {m.label}
            </NavLink>
          </React.Fragment>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200 bg-white shrink-0">
        {activeBusiness && (
            <div className="mb-4 relative" ref={menuRef}>
                {/* Popup Menu */}
                {isMenuOpen && (
                  <div className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-fade-in origin-bottom">
                    <div className="p-2 border-b border-gray-100 bg-gray-50">
                      <p className="text-[10px] font-bold text-gray-500 uppercase px-2">Pilih Bisnis</p>
                    </div>
                    <div className="max-h-60 overflow-y-auto p-1 space-y-1">
                      {accessibleBusinesses.map((biz) => (
                        <button
                          key={biz.id}
                          onClick={() => {
                            onSelectBusiness(biz.id);
                            setIsMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors ${activeBusiness.id === biz.id ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-gray-50 border border-transparent'}`}
                        >
                          <div className="w-6 h-6 rounded-md bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-[10px] shrink-0">
                             {biz.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                             <p className={`text-xs font-bold truncate ${activeBusiness.id === biz.id ? 'text-indigo-700' : 'text-gray-800'}`}>{biz.name}</p>
                          </div>
                          {activeBusiness.id === biz.id && (
                             <svg className="w-3 h-3 text-indigo-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="p-1 border-t border-gray-100 bg-gray-50">
                        <button 
                          onClick={() => {
                            onSwitchBusiness(); // Navigate to main selection page
                            setIsMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-center gap-2 p-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                          Kelola / Tambah Bisnis
                        </button>
                    </div>
                  </div>
                )}

                {/* Main Card Trigger */}
                <div 
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${isMenuOpen ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-100' : 'bg-gray-50 border-gray-100 hover:border-indigo-300 hover:shadow-sm'}`}
                >
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                            {activeBusiness.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate" title={activeBusiness.name}>{activeBusiness.name}</p>
                            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                                activeBusiness.plan === 'Enterprise' ? 'text-purple-700 bg-purple-50 border-purple-100' :
                                activeBusiness.plan === 'Premium' ? 'text-orange-700 bg-orange-50 border-orange-100' :
                                'text-blue-700 bg-blue-50 border-blue-100'
                            }`}>
                                {activeBusiness.plan}
                            </span>
                        </div>
                        <div className="text-gray-400">
                           <svg className={`w-4 h-4 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </div>
                    </div>
                </div>
            </div>
        )}
        <p className="text-[10px] text-center text-gray-400">Orderin POS v1.0</p>
      </div>
    </aside>
  );
}
