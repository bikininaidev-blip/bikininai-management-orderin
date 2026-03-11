
import React, { useState } from 'react';
import { Button } from '../components/Button';
import { RawMaterial } from './RawMaterialsPage';

// Simplified Mock Data Import (In real app, use Context or API)
const MOCK_MATERIALS_OPNAME: RawMaterial[] = [
  { id: 'RM-001', name: 'Beras Putih', unit: 'gram', minStock: 10, currentStock: 45000, costPerUnit: 12, category: 'Dry Food', businessId: 'BIZ-001' },
  { id: 'RM-002', name: 'Telur Ayam', unit: 'butir', minStock: 30, currentStock: 120, costPerUnit: 2000, category: 'Fresh', businessId: 'BIZ-001' },
  { id: 'RM-003', name: 'Minyak Goreng', unit: 'ml', minStock: 5, currentStock: 15000, costPerUnit: 14, category: 'Dry Food', businessId: 'BIZ-001' },
];

export const StockOpnamePage = () => {
  // We copy to local state to allow editing
  const [items, setItems] = useState(MOCK_MATERIALS_OPNAME.map(m => ({ ...m, physicalStock: m.currentStock, notes: '' })));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStockChange = (id: string, val: string) => {
      const numVal = parseFloat(val);
      setItems(prev => prev.map(item => item.id === id ? { ...item, physicalStock: isNaN(numVal) ? 0 : numVal } : item));
  };

  const handleNotesChange = (id: string, val: string) => {
      setItems(prev => prev.map(item => item.id === id ? { ...item, notes: val } : item));
  };

  const handleSubmit = () => {
      setIsSubmitting(true);
      // Simulate API Call
      setTimeout(() => {
          setIsSubmitting(false);
          alert('Stock Opname berhasil disimpan! Stok sistem telah diperbarui.');
          // Reset logic would go here
      }, 1500);
  };

  return (
    <div className="space-y-6 pb-20">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Stock Opname</h2>
          <p className="text-gray-500 text-base">Sesuaikan stok sistem dengan stok fisik aktual.</p>
        </div>
        <div className="text-sm text-gray-500">
            Tanggal: <strong>{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong>
        </div>
      </header>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
         <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
               <thead className="bg-gray-50">
                  <tr>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Bahan</th>
                     <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Satuan</th>
                     <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Stok Sistem</th>
                     <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Stok Fisik</th>
                     <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Selisih</th>
                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Catatan</th>
                  </tr>
               </thead>
               <tbody className="bg-white divide-y divide-gray-200">
                  {items.map(item => {
                      const diff = item.physicalStock - item.currentStock;
                      const diffColor = diff < 0 ? 'text-red-600' : diff > 0 ? 'text-green-600' : 'text-gray-400';
                      const diffBg = diff < 0 ? 'bg-red-50' : diff > 0 ? 'bg-green-50' : 'bg-transparent';

                      return (
                          <tr key={item.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4">
                                  <div className="text-sm font-bold text-gray-900">{item.name}</div>
                                  <div className="text-xs text-gray-500">{item.id}</div>
                              </td>
                              <td className="px-6 py-4 text-center text-sm text-gray-500">
                                  {item.unit}
                              </td>
                              <td className="px-6 py-4 text-right text-sm font-medium text-gray-700">
                                  {item.currentStock.toLocaleString()}
                              </td>
                              <td className="px-6 py-4">
                                  <input 
                                    type="number" 
                                    min="0"
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-right focus:ring-indigo-500 focus:border-indigo-500"
                                    value={item.physicalStock}
                                    onChange={(e) => handleStockChange(item.id, e.target.value)}
                                  />
                              </td>
                              <td className={`px-6 py-4 text-right text-sm font-bold ${diffColor}`}>
                                  <span className={`px-2 py-1 rounded ${diffBg}`}>
                                    {diff > 0 ? '+' : ''}{diff.toLocaleString()}
                                  </span>
                              </td>
                              <td className="px-6 py-4">
                                  <input 
                                    type="text" 
                                    className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:border-indigo-500"
                                    placeholder={diff !== 0 ? "Alasan selisih..." : ""}
                                    value={item.notes}
                                    onChange={(e) => handleNotesChange(item.id, e.target.value)}
                                  />
                              </td>
                          </tr>
                      );
                  })}
               </tbody>
            </table>
         </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-gray-200">
          <Button onClick={handleSubmit} disabled={isSubmitting} className="w-48">
              {isSubmitting ? 'Memproses...' : 'Selesai & Simpan'}
          </Button>
      </div>
    </div>
  );
};
