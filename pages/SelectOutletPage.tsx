
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Outlet } from '../types';
import { OutletCard } from '../components/OutletCard';
import { Button } from '../components/Button';

export default function SelectOutletPage() {
  const { user, activeBusiness, accessibleOutlets, selectOutlet, logout } = useAuth();
  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Guard: If no user, go to login
  useEffect(() => {
    if (!user) navigate('/login');
    // If no business selected, go back to business selection
    else if (!activeBusiness) navigate('/select-business');
  }, [user, activeBusiness, navigate]);

  const handleSelect = (id: string) => {
    selectOutlet(id);
    // Redirect based on role
    if (user?.role === 'kitchen') navigate('/app/kds');
    else navigate('/app/dashboard');
  };

  const handleLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center pt-20">
      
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

      <div className="max-w-4xl w-full">
        <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
               <button 
                 onClick={() => navigate('/select-business')}
                 className="text-xs font-bold uppercase text-indigo-600 tracking-wider hover:underline"
               >
                 {activeBusiness?.name}
               </button>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Pilih Outlet</h1>
            <p className="text-gray-600 mt-1">Lokasi mana yang ingin Anda kelola hari ini?</p>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user?.fullName}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
             </div>
             <Button variant="secondary" onClick={handleLogout}>Logout</Button>
          </div>
        </div>

        {accessibleOutlets.length === 0 ? (
          <div className="text-center bg-white p-8 rounded-xl border border-red-200">
             <p className="text-red-600 font-medium">Tidak ada outlet ditemukan untuk bisnis ini.</p>
             <button onClick={() => navigate('/select-business')} className="mt-4 text-indigo-600 hover:underline">Kembali ke Pilih Bisnis</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {accessibleOutlets.map(outlet => (
              <OutletCard 
                key={outlet.id} 
                outlet={outlet} 
                onSelect={() => handleSelect(outlet.id)} 
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
