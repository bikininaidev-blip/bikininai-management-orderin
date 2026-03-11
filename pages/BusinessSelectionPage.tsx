import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';

// Internal Component: Success Modal
const BusinessCreatedModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center transform transition-all scale-100">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce-short">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Bisnis Berhasil Dibuat!</h3>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          Bisnis baru Anda telah ditambahkan ke daftar. <br />
          <strong>Silakan klik kartu bisnis tersebut</strong> untuk masuk ke dashboard dan mulai mengatur outlet & menu.
        </p>
        <Button onClick={onClose} fullWidth className="bg-green-600 hover:bg-green-700 border-transparent">
          Siap, Mengerti
        </Button>
      </div>
    </div>
  );
};

// Internal Component: Add Business Modal
const AddBusinessModal = ({
  isOpen,
  onClose,
  onSuccess
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const { addBusiness } = useAuth();
  const [businessName, setBusinessName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when opening
  useEffect(() => {
    if (isOpen) {
      setBusinessName('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;

    setIsSubmitting(true);

    try {
      const success = await addBusiness(businessName);
      if (success) {
        onClose(); // Close form
        onSuccess(); // Open success modal
      } else {
        alert('Gagal membuat bisnis. Silakan coba lagi.');
      }
    } catch (error) {
      console.error(error);
      alert('Terjadi kesalahan sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Buat Bisnis Baru</h3>
            <p className="text-xs text-gray-500">Mulai kelola usaha Anda dengan Orderin.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama Bisnis / Brand <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Kopi Kenangan, Sate Khas..."
              autoFocus
            />
            <p className="text-xs text-gray-500 mt-2">
              Bisnis baru akan otomatis terdaftar dalam paket <strong>Free</strong>. Anda dapat upgrade kapan saja.
            </p>
          </div>

          <div className="pt-2">
            <Button type="submit" fullWidth disabled={isSubmitting || !businessName.trim()}>
              {isSubmitting ? 'Memproses...' : 'Buat Bisnis'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const BusinessSelectionPage = () => {
  const { user, accessibleBusinesses, selectBusiness, logout, activeBusiness } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // State
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const ITEMS_PER_PAGE = 5;

  // NEW: detect "switch mode" (user comes here from inside app)
  const isSwitchMode = React.useMemo(() => {
    const sp = new URLSearchParams(location.search || '');
    return sp.get('switch') === '1';
  }, [location.search]);

  // Guard: If no user, go to login
  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  // IMPORTANT: Only auto-redirect to dashboard when NOT switching.
  // This keeps initial flow fast, but allows staying on this page when user wants to switch business.
  useEffect(() => {
    if (!isSwitchMode && activeBusiness) navigate('/app/dashboard');
  }, [activeBusiness, isSwitchMode, navigate]);

  const handleSelect = async (id: string) => {
    try {
      const res = selectBusiness(id) as unknown;
      if (res && typeof (res as Promise<unknown>).then === 'function') {
        await (res as Promise<unknown>);
      }

      // When switching, we DO want to go back to dashboard after user selects.
      navigate('/app/dashboard');
    } catch (e) {
      console.error(e);
      alert('Gagal memilih bisnis. Silakan coba lagi.');
    }
  };

  const handleLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  // Pagination Logic
  const totalPages = Math.ceil(accessibleBusinesses.length / ITEMS_PER_PAGE);
  const displayedBusinesses = accessibleBusinesses.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const goToNextPage = () => setCurrentPage((p) => Math.min(totalPages, p + 1));
  const goToPrevPage = () => setCurrentPage((p) => Math.max(1, p - 1));

  const hasBusinesses = accessibleBusinesses.length > 0;

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 font-inter bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/BG-Orderin.webp')" }}
    >
      {/* Modal Form */}
      <AddBusinessModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSuccess={() => setIsSuccessModalOpen(true)} />

      {/* Modal Success */}
      <BusinessCreatedModal isOpen={isSuccessModalOpen} onClose={() => setIsSuccessModalOpen(false)} />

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
              <Button variant="secondary" onClick={() => setIsLogoutModalOpen(false)} fullWidth>
                Batal
              </Button>
              <Button onClick={confirmLogout} variant="danger" fullWidth>
                Logout
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>

      <div className="bg-white w-full max-w-6xl rounded-[2rem] shadow-2xl overflow-hidden flex min-h-[650px] lg:min-h-[700px] relative z-10">
        {/* LEFT COLUMN: Robot Illustration */}
        <div className="hidden lg:flex w-5/12 bg-indigo-50 relative items-center justify-center p-12">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          <div className="relative z-10 flex flex-col items-center">
            <img
              src="https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/orderin-robot.webp"
              alt="Orderin Robot"
              className="w-full max-w-sm object-contain drop-shadow-xl transform hover:scale-105 transition-transform duration-500"
            />
            <div className="mt-8 text-center">
              <h2 className="text-2xl font-bold text-indigo-900 mb-2">Kelola Bisnis Lebih Cerdas</h2>
              <p className="text-indigo-600/80 text-sm max-w-xs mx-auto">
                Optimalkan operasional F&amp;B Anda dengan teknologi AI terintegrasi dari Orderin.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Content */}
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center relative">
          <div className="max-w-md mx-auto w-full flex flex-col h-full justify-center">
            {/* Header */}
            <div className="mb-6 flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Halo, {user?.fullName?.split(' ')[0]}! 👋</h1>
                {hasBusinesses ? <p className="text-gray-500">Pilih bisnis untuk dikelola.</p> : <p className="text-gray-500">Belum ada bisnis terhubung.</p>}
              </div>
              <Button onClick={() => setIsAddModalOpen(true)} className="text-xs px-3 py-2 flex items-center gap-1 shadow-md shadow-indigo-100">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Bisnis
              </Button>
            </div>

            {/* CONTENT AREA: Either List or Empty State */}
            <div className="flex-1 flex flex-col justify-center">
              {hasBusinesses ? (
                <>
                  {/* Business List */}
                  <div className="space-y-4 mb-4">
                    {displayedBusinesses.map((biz) => (
                      <div
                        key={biz.id}
                        onClick={() => handleSelect(biz.id)}
                        className="group flex items-center p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo-500 hover:shadow-md cursor-pointer transition-all relative overflow-hidden"
                      >
                        <div className="w-1.5 h-full bg-indigo-500 absolute left-0 top-0 bottom-0 transform -translate-x-full group-hover:translate-x-0 transition-transform"></div>

                        <img src={biz.logo} alt={biz.name} className="w-12 h-12 rounded-lg object-cover bg-gray-100 border border-gray-100 shrink-0" />

                        <div className="ml-4 flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <h3 className="text-base font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">{biz.name}</h3>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                biz.plan === 'Enterprise'
                                  ? 'bg-purple-100 text-purple-700'
                                  : biz.plan === 'Premium'
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {biz.plan}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">Owner: {biz.ownerName} • ID: {biz.id}</p>
                        </div>

                        <div className="text-gray-300 group-hover:text-indigo-500 transition-colors">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between mb-4 pt-2">
                      <span className="text-xs text-gray-400">
                        Halaman {currentPage} dari {totalPages}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={goToPrevPage}
                          disabled={currentPage === 1}
                          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        <button
                          onClick={goToNextPage}
                          disabled={currentPage === totalPages}
                          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                // EMPTY STATE (No Business)
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-10 h-10 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg flex gap-3 items-start border border-blue-100 w-full text-left">
                    <svg className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="text-xs text-blue-800 font-medium">Selamat Datang di Orderin!</p>
                      <p className="text-[11px] text-blue-600 mt-0.5">
                        Mulai dengan membuat bisnis baru Anda. Jika Anda adalah karyawan, mintalah akses kepada pemilik bisnis.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="mt-auto pt-6 border-t border-gray-100 flex items-center justify-between">
              <div className="text-xs text-gray-400 leading-relaxed">
                <p>&copy; 2026 Orderin AI.</p>
                <p>Powered by Bikinin AI</p>
              </div>
              <Button
                variant="secondary"
                onClick={handleLogout}
                className="text-sm px-5 border-gray-300 hover:border-gray-400 hover:text-red-600 hover:bg-red-50"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
