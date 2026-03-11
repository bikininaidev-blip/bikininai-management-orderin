
import React, { useState } from 'react';
import { Button } from '../components/Button';
import { useResource } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext';

interface TaxFee {
  id: string;
  name: string;
  type: 'Percentage' | 'Fixed';
  value: number;
  category: 'Tax' | 'Service';
  isActive: boolean;
  appliesTo: 'All' | 'Specific';
  businessId: string;
}

export const TaxFeesPage = () => {
  const { activeBusiness } = useAuth();
  
  // Use Hook
  const { data: taxes, loading, create, update, remove } = useResource<TaxFee>('taxes');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<TaxFee>>({
    name: '',
    type: 'Percentage',
    value: 0,
    category: 'Tax',
    isActive: true,
    appliesTo: 'All'
  });

  const handleEdit = (tax: TaxFee) => {
    setEditingId(tax.id);
    setFormData(tax);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({ name: '', type: 'Percentage', value: 0, category: 'Tax', isActive: true, appliesTo: 'All' });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;

    if (editingId) {
      await update(editingId, formData);
    } else {
      await create({
          ...formData,
          businessId: activeBusiness.id,
          id: `TAX-${Date.now()}`
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string) => {
      if(confirm('Hapus biaya ini?')) {
          await remove(id);
      }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pajak & Biaya Layanan</h2>
          <p className="text-gray-500 text-base">Atur komponen biaya tambahan pada struk (PPN, Service Charge).</p>
        </div>
        <Button onClick={handleCreate}>+ Tambah Biaya</Button>
      </header>

      {loading ? (
          <div className="p-8 text-center text-gray-500">Memuat data...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {taxes.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">Belum ada pajak/biaya yang diatur.</div>
            )}
            {taxes.map(tax => (
            <div key={tax.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col hover:border-indigo-300 transition-colors">
                <div className="flex justify-between items-start mb-4">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${tax.category === 'Tax' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                    {tax.category === 'Tax' ? 'Pajak (Tax)' : 'Layanan (Service)'}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${tax.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {tax.isActive ? 'Aktif' : 'Non-Aktif'}
                </span>
                </div>
                
                <h3 className="text-lg font-bold text-gray-900 mb-1">{tax.name}</h3>
                <div className="text-3xl font-bold text-gray-900 mb-4">
                {tax.type === 'Percentage' ? `${tax.value}%` : `Rp ${tax.value.toLocaleString()}`}
                </div>
                
                <div className="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center text-sm">
                <span className="text-gray-500">Berlaku: {tax.appliesTo === 'All' ? 'Semua Outlet' : 'Outlet Tertentu'}</span>
                <div className="flex gap-3">
                    <button onClick={() => handleEdit(tax)} className="text-indigo-600 font-medium hover:text-indigo-800">Edit</button>
                    <button onClick={() => handleDelete(tax.id)} className="text-red-600 font-medium hover:text-red-800">Hapus</button>
                </div>
                </div>
            </div>
            ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">{editingId ? 'Edit Komponen' : 'Tambah Komponen Biaya'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Komponen</label>
                <input required className="w-full px-3 py-2 border rounded-lg" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Contoh: PB1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select className="w-full px-3 py-2 border rounded-lg bg-white" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as any})}>
                    <option value="Tax">Pajak Negara</option>
                    <option value="Service">Biaya Layanan/Toko</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Nilai</label>
                  <select className="w-full px-3 py-2 border rounded-lg bg-white" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})}>
                    <option value="Percentage">Persentase (%)</option>
                    <option value="Fixed">Nominal (Rp)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nilai {formData.type === 'Percentage' ? '(%)' : '(Rp)'}</label>
                <input required type="number" className="w-full px-3 py-2 border rounded-lg" value={formData.value} onChange={e => setFormData({...formData, value: Number(e.target.value)})} />
              </div>
              
              <div className="flex items-center gap-2 pt-2">
                <input type="checkbox" id="isActive" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
                <label htmlFor="isActive" className="text-sm text-gray-700">Aktifkan komponen ini</label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>Batal</Button>
                <Button type="submit">Simpan</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
