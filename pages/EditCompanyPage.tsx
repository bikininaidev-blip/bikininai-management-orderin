
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { api } from '../services/api';
import { Company } from '../types';
import { useAuth } from '../context/AuthContext';

// Internal Warning Modal Component
const CodeChangeWarningModal = ({ isOpen, onClose, onConfirm, oldCode, newCode }: { isOpen: boolean; onClose: () => void; onConfirm: () => void; oldCode: string; newCode: string }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center shrink-0">
            <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Perubahan Kode Perusahaan</h3>
            <p className="text-sm text-gray-500">Konfirmasi perubahan data sensitif.</p>
          </div>
        </div>
        
        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-800 mb-2">
            Anda mengubah kode dari <strong>{oldCode}</strong> menjadi <strong>{newCode}</strong>.
          </p>
          <ul className="list-disc pl-5 text-xs text-yellow-700 space-y-1">
            <li>Data Brand dan Outlet yang terhubung mungkin perlu sinkronisasi manual jika sistem backend tidak menanganinya otomatis.</li>
            <li>Kode ini digunakan sebagai ID unik dalam sistem laporan.</li>
          </ul>
        </div>

        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={onClose} type="button">Batal</Button>
          <Button onClick={onConfirm} className="bg-yellow-600 hover:bg-yellow-700 text-white border-transparent" type="button">
            Ya, Simpan Perubahan
          </Button>
        </div>
      </div>
    </div>
  );
};

export const EditCompanyPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = id !== 'new' && id !== undefined;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    type: 'PT' as any,
    npwp: '',
    email: '',
    phone: '',
    address: '',
    website: ''
  });

  const [initialCode, setInitialCode] = useState(''); // Track original code
  const [showCodeWarning, setShowCodeWarning] = useState(false);
  
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
        if (isEditMode && id) {
            const res = await api.companies.get(id);
            const company = res.data as Company;
            if (company) {
                setFormData({
                    code: company.code,
                    name: company.name,
                    type: company.type,
                    npwp: company.npwp || '',
                    email: company.email || '',
                    phone: company.phone || '',
                    address: company.address || '',
                    website: company.website || 'www.osengnusantara.com'
                });
                setInitialCode(company.code);
                setLogoPreview(company.logo || null);
            }
        }
    };
    fetchData();
  }, [isEditMode, id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'code') setError(null); 
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);
      try {
          // Upload to 'branding' bucket
          const publicUrl = await api.storage.upload('branding', `company-logos/${Date.now()}-${file.name}`, file);
          setLogoPreview(publicUrl);
      } catch (err: any) {
          setError("Gagal mengupload gambar: " + err.message);
      } finally {
          setIsUploading(false);
      }
    }
  };

  const processSave = async () => {
    if (!activeBusiness) return;

    const payload = {
        ...formData,
        logo: logoPreview || undefined,
        businessId: activeBusiness.id
    };

    if (isEditMode && id) {
        await api.companies.update(id, payload);
    } else {
        await api.companies.create(payload);
    }
    navigate('/app/company');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation: Duplicate Code via API List
    const res = await api.companies.list();
    const existingCompanies = res.data as Company[];
    const isDuplicate = existingCompanies.some((c) => 
      c.code.toUpperCase() === formData.code.toUpperCase() && 
      c.id !== id
    );

    if (isDuplicate) {
      setError(`Kode Perusahaan "${formData.code}" sudah digunakan oleh perusahaan lain. Harap gunakan kode yang unik.`);
      return;
    }

    // Check if Code Changed in Edit Mode
    if (isEditMode && formData.code !== initialCode) {
      setShowCodeWarning(true);
    } else {
      processSave();
    }
  };

  return (
    <div className="max-w-full pb-20">
      {/* Warning Modal */}
      <CodeChangeWarningModal 
        isOpen={showCodeWarning} 
        onClose={() => setShowCodeWarning(false)}
        onConfirm={processSave}
        oldCode={initialCode}
        newCode={formData.code}
      />

      <header className="mb-6 flex items-center gap-4">
        <button 
          onClick={() => navigate('/app/company')} 
          className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Ubah Perusahaan' : 'Tambah Perusahaan Baru'}</h1>
          <p className="text-sm text-gray-500">
            Lengkapi data identitas dan informasi kontak perusahaan.
          </p>
        </div>
      </header>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start gap-2">
           <svg className="w-5 h-5 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           <div>
             <h4 className="font-bold text-sm">Gagal Menyimpan</h4>
             <p className="text-sm">{error}</p>
           </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Identity */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Identitas Perusahaan</h2>
            
            <div className="space-y-4">
              {/* Logo Upload */}
              <div className="flex items-center gap-4 mb-6">
                <div 
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  className={`w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:bg-gray-50 overflow-hidden relative bg-gray-50 group ${isUploading ? 'opacity-50 cursor-wait' : ''}`}
                >
                  {isUploading ? (
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                  ) : logoPreview ? (
                    <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-2">
                        <svg className="w-8 h-8 text-gray-400 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <span className="text-[10px] text-gray-500">Upload Logo</span>
                    </div>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                  {!isUploading && (
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white text-xs font-medium">Ubah</span>
                      </div>
                  )}
                </div>
                <div>
                   <p className="text-sm font-medium text-gray-900">Logo Perusahaan</p>
                   <p className="text-xs text-gray-500 mt-1">Format JPG/PNG, maks 800px. Otomatis dikompres ke WebP.</p>
                   {logoPreview && <button type="button" onClick={() => setLogoPreview(null)} className="text-xs text-red-600 hover:underline mt-1">Hapus Logo</button>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                 <div className="sm:col-span-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Badan Usaha</label>
                    <select 
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    >
                      <option value="PT">PT</option>
                      <option value="CV">CV</option>
                      <option value="Firma">Firma</option>
                      <option value="Perorangan">Perorangan</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                 </div>
                 <div className="sm:col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nama Perusahaan <span className="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Contoh: Oseng Nusantara Group"
                    />
                 </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kode Perusahaan <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input 
                      type="text" 
                      name="code"
                      required
                      value={formData.code}
                      onChange={(e) => {
                        // Force uppercase and no spaces for code
                        const val = e.target.value.toUpperCase().replace(/\s/g, '');
                        setFormData(prev => ({ ...prev, code: val }));
                        setError(null);
                      }}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 font-mono ${error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : 'border-gray-300'}`}
                      placeholder="CONTOH: ONG"
                    />
                    {error && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Kode unik sebagai identifikasi sistem (Maks. 5-10 karakter).</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Pokok Wajib Pajak (NPWP)</label>
                  <input 
                    type="text" 
                    name="npwp"
                    value={formData.npwp}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 font-mono"
                    placeholder="xx.xxx.xxx.x-xxx.xxx"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Contact */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-full">
              <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Kontak & Alamat</h2>
              <div className="space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Resmi</label>
                    <input 
                      type="email" 
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="finance@company.com"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Telepon / Fax</label>
                    <input 
                      type="text" 
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="021-xxxxxxx"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                    <input 
                      type="text" 
                      name="website"
                      value={formData.website}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="www.company.com"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Alamat Kantor Pusat</label>
                    <textarea 
                      name="address"
                      rows={4}
                      value={formData.address}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Nama Jalan, Gedung, Kota..."
                    />
                 </div>
              </div>
           </div>
        </div>

        {/* Footer */}
        <div className="lg:col-span-3 flex justify-end gap-3 pt-4 border-t border-gray-200">
           <Button variant="secondary" type="button" onClick={() => navigate('/app/company')} disabled={isUploading}>Batal</Button>
           <Button type="submit" disabled={isUploading}>
               {isUploading ? 'Mengupload...' : 'Simpan Data'}
           </Button>
        </div>
      </form>
    </div>
  );
};
