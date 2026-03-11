
// import React, { useState, useMemo } from 'react';
// import { MOCK_OUTLETS } from '../constants';

// interface HistoryLog {
//     id: string;
//     outletId: string; // Added outletId
//     date: string;
//     item: string;
//     type: string;
//     qty: number;
//     unit: string;
//     ref: string;
//     user: string;
// }

// // Updated Mock Data with outletId
// const HISTORY_LOGS: HistoryLog[] = [
//     { id: '1', outletId: 'OUT-001', date: '2023-10-27 14:30', item: 'Telur Ayam', type: 'Deduction', qty: -5, unit: 'butir', ref: 'POS Order #1005', user: 'System' },
//     { id: '2', outletId: 'OUT-001', date: '2023-10-27 14:15', item: 'Beras Putih', type: 'Deduction', qty: -200, unit: 'gram', ref: 'POS Order #1004', user: 'System' },
//     { id: '3', outletId: 'OUT-001', date: '2023-10-27 09:00', item: 'Telur Ayam', type: 'Restock', qty: +50, unit: 'butir', ref: 'Beli di Pasar', user: 'Budi (Manager)' },
//     { id: '4', outletId: 'OUT-001', date: '2023-10-26 21:00', item: 'Minyak Goreng', type: 'Adjustment', qty: -500, unit: 'ml', ref: 'Stock Opname (Tumpah)', user: 'Budi (Manager)' },
//     { id: '5', outletId: 'OUT-007', date: '2023-10-27 10:00', item: 'Ayam Fillet', type: 'Deduction', qty: -500, unit: 'gram', ref: 'POS Order #5021', user: 'System' },
//     { id: '6', outletId: 'OUT-007', date: '2023-10-26 08:00', item: 'Minyak Goreng', type: 'Restock', qty: +5000, unit: 'ml', ref: 'Supplier A', user: 'Siti (Admin)' },
// ];

// export const InventoryHistoryPage = () => {
//   const [selectedOutletId, setSelectedOutletId] = useState<string>('');

//   const filteredLogs = useMemo(() => {
//       if (!selectedOutletId) return HISTORY_LOGS;
//       return HISTORY_LOGS.filter(log => log.outletId === selectedOutletId);
//   }, [selectedOutletId]);

//   return (
//     <div className="space-y-6">
//       <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
//         <div>
//             <h2 className="text-2xl font-bold text-gray-900">Riwayat Stok</h2>
//             <p className="text-gray-500 text-base">Log pergerakan stok masuk dan keluar per outlet.</p>
//         </div>
        
//         {/* Outlet Filter */}
//         <div className="w-full md:w-64">
//             <select 
//                 className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-indigo-500 focus:border-indigo-500"
//                 value={selectedOutletId}
//                 onChange={(e) => setSelectedOutletId(e.target.value)}
//             >
//                 <option value="">Semua Outlet</option>
//                 {MOCK_OUTLETS.map(outlet => (
//                     <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
//                 ))}
//             </select>
//         </div>
//       </header>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
//          <table className="min-w-full divide-y divide-gray-200">
//             <thead className="bg-gray-50">
//                <tr>
//                   <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Waktu</th>
//                   {!selectedOutletId && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet</th>}
//                   <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Bahan</th>
//                   <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Tipe</th>
//                   <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Qty</th>
//                   <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Referensi / Catatan</th>
//                   <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
//                </tr>
//             </thead>
//             <tbody className="bg-white divide-y divide-gray-200">
//                {filteredLogs.length === 0 ? (
//                    <tr>
//                        <td colSpan={selectedOutletId ? 6 : 7} className="px-6 py-8 text-center text-gray-500">
//                            Tidak ada riwayat stok ditemukan.
//                        </td>
//                    </tr>
//                ) : (
//                    filteredLogs.map(log => {
//                        const outletName = MOCK_OUTLETS.find(o => o.id === log.outletId)?.name || 'Unknown';
//                        return (
//                            <tr key={log.id} className="hover:bg-gray-50">
//                                <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{log.date}</td>
//                                {!selectedOutletId && (
//                                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{outletName}</td>
//                                )}
//                                <td className="px-6 py-4 text-sm font-bold text-gray-900">{log.item}</td>
//                                <td className="px-6 py-4 text-center">
//                                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
//                                        log.type === 'Restock' ? 'bg-green-100 text-green-700' : 
//                                        log.type === 'Deduction' ? 'bg-blue-50 text-blue-700' : 
//                                        'bg-orange-100 text-orange-700'
//                                    }`}>
//                                        {log.type}
//                                    </span>
//                                </td>
//                                <td className={`px-6 py-4 text-right text-sm font-bold ${log.qty > 0 ? 'text-green-600' : 'text-red-600'}`}>
//                                    {log.qty > 0 ? '+' : ''}{log.qty} {log.unit}
//                                </td>
//                                <td className="px-6 py-4 text-sm text-gray-600">{log.ref}</td>
//                                <td className="px-6 py-4 text-sm text-gray-500">{log.user}</td>
//                            </tr>
//                        );
//                    })
//                )}
//             </tbody>
//          </table>
//       </div>
//     </div>
//   );
// };
