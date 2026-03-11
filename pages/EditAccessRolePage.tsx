
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { AccessRole, Permission } from '../types';
import { AVAILABLE_PERMISSIONS } from '../constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api'; // Use API

export const EditAccessRolePage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = id !== 'new' && id !== undefined;

  const [formData, setFormData] = useState<Partial<AccessRole>>({
    name: '',
    description: '',
    scopeLevel: 'outlet',
    permissions: []
  });

  const [isLoading, setIsLoading] = useState(false);

  // Load Data
  useEffect(() => {
    const loadRole = async () => {
        if (isEditMode && id) {
            const roleRes = await api.accessRoles.get(id);
            const role = roleRes.data;
            if (role) {
                setFormData(role);
            }
        }
    };
    loadRole();
  }, [isEditMode, id]);

  const handlePermissionToggle = (code: string) => {
    const current = new Set(formData.permissions || []);
    if (current.has(code)) current.delete(code);
    else current.add(code);
    setFormData(prev => ({ ...prev, permissions: Array.from(current) }));
  };

  const handleSelectAllCategory = (category: string, isSelect: boolean) => {
    const permsInCategory = AVAILABLE_PERMISSIONS.filter(p => p.category === category).map(p => p.code);
    const current = new Set(formData.permissions || []);
    
    permsInCategory.forEach(code => {
      if (isSelect) current.add(code);
      else current.delete(code);
    });
    setFormData(prev => ({ ...prev, permissions: Array.from(current) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;

    setIsLoading(true);
    
    const roleData = {
        ...formData,
        businessId: activeBusiness.id, // Assign to current business
    };

    if (isEditMode && id) {
        await api.accessRoles.update(id, roleData);
    } else {
        await api.accessRoles.create(roleData);
    }
    
    navigate('/app/access');
  };

  // Group Permissions by Category
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {};
    AVAILABLE_PERMISSIONS.forEach(p => {
      if (!groups[p.category]) groups[p.category] = [];
      groups[p.category].push(p);
    });
    return groups;
  }, []);

  return (
    <div className="max-w-full pb-20">
      <header className="mb-6 flex items-center gap-4">
        <button 
          onClick={() => navigate('/app/access')} 
          className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Edit Role' : 'Buat Role Baru'}</h1>
          <p className="text-sm text-gray-500">
            Tentukan kewenangan akses dan batasan data untuk role ini.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Column: Info & Scope */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Role</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Role</label>
                <input 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  placeholder="Contoh: Store Manager"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
                <textarea 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  rows={3}
                  placeholder="Deskripsi tugas dan tanggung jawab..."
                />
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-100 shadow-sm">
            <h2 className="text-lg font-semibold text-indigo-900 border-b border-indigo-200 pb-4 mb-4">Scope Akses (Horizontal)</h2>
            <p className="text-xs text-indigo-700 mb-4">
              Menentukan seberapa luas data yang dapat dilihat oleh pengguna.
            </p>
            
            <div className="space-y-3">
                <label className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${formData.scopeLevel === 'company' ? 'bg-white border-indigo-500 shadow-md' : 'bg-transparent border-indigo-200 hover:bg-white/50'}`}>
                  <input 
                    type="radio" 
                    name="scope"
                    value="company"
                    checked={formData.scopeLevel === 'company'}
                    onChange={() => setFormData({...formData, scopeLevel: 'company'})}
                    className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="ml-3">
                    <span className="block text-sm font-bold text-gray-900">Perusahaan (Global)</span>
                    <span className="block text-xs text-gray-500 mt-1">Akses penuh ke semua Brand dan Outlet di bawah perusahaan. Cocok untuk Owner/GM.</span>
                  </div>
                </label>

                <label className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${formData.scopeLevel === 'brand' ? 'bg-white border-indigo-500 shadow-md' : 'bg-transparent border-indigo-200 hover:bg-white/50'}`}>
                  <input 
                    type="radio" 
                    name="scope"
                    value="brand"
                    checked={formData.scopeLevel === 'brand'}
                    onChange={() => setFormData({...formData, scopeLevel: 'brand'})}
                    className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="ml-3">
                    <span className="block text-sm font-bold text-gray-900">Spesifik Brand</span>
                    <span className="block text-xs text-gray-500 mt-1">Hanya akses data pada Brand yang ditugaskan. Cocok untuk Brand Manager.</span>
                  </div>
                </label>

                <label className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${formData.scopeLevel === 'outlet' ? 'bg-white border-indigo-500 shadow-md' : 'bg-transparent border-indigo-200 hover:bg-white/50'}`}>
                  <input 
                    type="radio" 
                    name="scope"
                    value="outlet"
                    checked={formData.scopeLevel === 'outlet'}
                    onChange={() => setFormData({...formData, scopeLevel: 'outlet'})}
                    className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="ml-3">
                    <span className="block text-sm font-bold text-gray-900">Spesifik Outlet</span>
                    <span className="block text-xs text-gray-500 mt-1">Hanya akses data pada Outlet yang ditugaskan. Cocok untuk Kasir/Staff Toko.</span>
                  </div>
                </label>
            </div>
          </div>
        </div>

        {/* Right Column: Permission Matrix */}
        <div className="lg:col-span-2 space-y-6">
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-6">Matrix Izin (Vertikal)</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(groupedPermissions).map(([category, perms]) => {
                  const permissionsList = perms as Permission[];
                  const allSelected = permissionsList.every(p => formData.permissions?.includes(p.code));
                  return (
                    <div key={category} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                        <span className="font-bold text-sm text-gray-800 uppercase tracking-wide">{category}</span>
                        <button 
                          type="button"
                          onClick={() => handleSelectAllCategory(category, !allSelected)}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          {allSelected ? 'Unselect All' : 'Select All'}
                        </button>
                      </div>
                      <div className="p-4 space-y-3 bg-white">
                        {permissionsList.map(perm => (
                          <label key={perm.code} className="flex items-start cursor-pointer group">
                            <div className="flex items-center h-5">
                              <input
                                type="checkbox"
                                checked={formData.permissions?.includes(perm.code)}
                                onChange={() => handlePermissionToggle(perm.code)}
                                className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded cursor-pointer"
                              />
                            </div>
                            <div className="ml-3 text-sm">
                              <span className="font-medium text-gray-700 group-hover:text-gray-900">{perm.label}</span>
                              <p className="text-xs text-gray-400 font-mono mt-0.5">{perm.code}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
           </div>

           <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button variant="secondary" type="button" onClick={() => navigate('/app/access')} disabled={isLoading}>
                 Batal
              </Button>
              <Button type="submit" disabled={isLoading}>
                 {isLoading ? 'Menyimpan...' : 'Simpan Role'}
              </Button>
           </div>
        </div>

      </form>
    </div>
  );
};
