
import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource'; // Import useResource

interface PaymentMethod {
  id: string;
  businessId: string; // Added businessId
  name: string;
  type: 'Cash' | 'Card' | 'E-Wallet' | 'QRIS' | 'Other';
  mdr: number; // Percentage
  isActive: boolean;
  logo?: string;
}

export const PaymentMethodsPage = () => {
  const { activeBusiness } = useAuth();
  
  // 1. USE HOOK: Centralized Data
  const { data: allMethods, create, update, remove } = useResource<PaymentMethod>('paymentMethods');
  
  // The hook already filters by businessId, so 'allMethods' contains only methods for activeBusiness
  const businessMethods = allMethods; 

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<PaymentMethod>>({ name: '', type: 'Other', mdr: 0, isActive: true });

  const toggleStatus = async (id: string) => {
    const method = allMethods.find(m => m.id === id);
    if(method) {
        await update(id, { isActive: !method.isActive });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;

    await create({
        ...formData,
        id: `PAY-${Date.now()}`,
        businessId: activeBusiness.id
    });
    
    setIsModalOpen(false);
  };

  const handleDelete = async (id: string) => {
      if(confirm('Hapus metode pembayaran ini?')) {
          await remove(id);
      }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Metode Pembayaran</h2>
          <p className="text-gray-500 text-base">Atur metode pembayaran yang diterima di kasir untuk <strong>{activeBusiness?.name}</strong>.</p>
        </div>
        <Button onClick={() => { setFormData({ name: '', type: 'Other', mdr: 0, isActive: true }); setIsModalOpen(true); }}>+ Tambah Metode</Button>
      </header>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama Metode</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipe</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">MDR / Biaya Admin (%)</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {businessMethods.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">Belum ada metode pembayaran.</td></tr>
            ) : businessMethods.map(method => (
              <tr key={method.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-bold text-gray-900">{method.name}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{method.type}</td>
                <td className="px-6 py-4 text-sm font-mono text-gray-600">{method.mdr > 0 ? `${method.mdr}%` : '-'}</td>
                <td className="px-6 py-4 text-center">
                  <button 
                    onClick={() => toggleStatus(method.id)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${method.isActive ? 'bg-green-500' : 'bg-gray-200'}`}
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${method.isActive ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => handleDelete(method.id)} className="text-red-600 hover:text-red-800 text-sm font-medium">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Tambah Metode Pembayaran</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Metode</label>
                <input required className="w-full px-3 py-2 border rounded-lg" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Contoh: ShopeePay" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipe</label>
                <select className="w-full px-3 py-2 border rounded-lg bg-white" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})}>
                  <option value="Cash">Tunai</option>
                  <option value="Card">Kartu Debit/Kredit</option>
                  <option value="QRIS">QRIS</option>
                  <option value="E-Wallet">E-Wallet</option>
                  <option value="Other">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">MDR / Potongan (%)</label>
                <input type="number" step="0.1" className="w-full px-3 py-2 border rounded-lg" value={formData.mdr} onChange={e => setFormData({...formData, mdr: Number(e.target.value)})} />
                <p className="text-xs text-gray-500 mt-1">Biaya admin yang dipotong oleh penyedia layanan.</p>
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
