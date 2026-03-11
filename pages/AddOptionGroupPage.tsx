
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { OptionGroup, OptionItem, LinkedProduct } from '../types';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api'; // Use Centralized API

// --- Error Modal ---
const ValidationModal = ({ isOpen, onClose, message }: { isOpen: boolean; onClose: () => void; message: string }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Validasi Gagal</h3>
        <p className="text-sm text-gray-600 mb-6">{message}</p>
        <Button onClick={onClose} fullWidth variant="danger">Saya Mengerti</Button>
      </div>
    </div>
  );
};

export const AddOptionGroupPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const { activeBusiness } = useAuth();

  // Form State
  const [formData, setFormData] = useState<Partial<OptionGroup>>({
    name: '',
    type: 'single',
    isRequired: true,
    min: 1,
    max: 1
  });

  const [items, setItems] = useState<OptionItem[]>([
    { id: `new-${Date.now()}`, name: '', price: 0, isAvailable: true }
  ]);

  const [linkedProducts, setLinkedProducts] = useState<LinkedProduct[]>([]);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Drag State
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Load Data
  useEffect(() => {
    const fetchGroup = async () => {
        if (isEditMode && id) {
            const res = await api.optionGroups.get(id);
            if (res.data) {
                // Type assertion as needed if properties are missing in type definition but present in mock
                const group = res.data as OptionGroup;
                setFormData({
                  name: group.name,
                  type: group.type,
                  isRequired: group.isRequired,
                  min: group.min,
                  max: group.max
                });
                setItems(JSON.parse(JSON.stringify(group.options))); // Deep copy
                setLinkedProducts(group.linkedProducts || []);
            }
        }
    };
    fetchGroup();
  }, [isEditMode, id]);

  const handleAddItem = () => {
    setItems([...items, { id: `new-${Date.now() + items.length}`, name: '', price: 0, isAvailable: true }]);
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== idx));
    }
  };

  const updateItem = (idx: number, field: keyof OptionItem, value: any) => {
    const newItems = [...items];
    newItems[idx] = { ...newItems[idx], [field]: value };
    setItems(newItems);
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const type = e.target.value as 'single' | 'multiple' | 'quantity';
    setFormData(prev => ({
      ...prev, 
      type,
      min: type === 'single' ? 1 : 0,
      max: type === 'single' ? 1 : items.length,
      // If changing to Single, usually it implies Required unless specified otherwise, but keeping existing logic safe
      isRequired: type === 'single' ? true : false 
    }));
  };

  const handleRequiredToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isReq = e.target.checked;
    setFormData(prev => {
        let newMin = prev.min;
        // Logic for Multiple/Quantity: Sync Min with Required
        if (prev.type !== 'single') {
            if (isReq && (prev.min === 0 || prev.min === undefined)) newMin = 1;
            if (!isReq) newMin = 0;
        }
        return { ...prev, isRequired: isReq, min: newMin };
    });
  };

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value) || 0;
    setFormData(prev => ({
        ...prev,
        min: val,
        // Logic for Multiple/Quantity: If Min > 0, it must be Required
        isRequired: prev.type !== 'single' ? val > 0 : prev.isRequired 
    }));
  };

  // --- Drag and Drop Handlers ---
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragEnter = (index: number) => {
    if (draggedIndex === null) return;
    if (draggedIndex === index) return;

    const newItems = [...items];
    const draggedItem = newItems[draggedIndex];
    
    // Remove the dragged item
    newItems.splice(draggedIndex, 1);
    // Insert it at the new position
    newItems.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setItems(newItems);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const validate = (): boolean => {
    const cleanItems = items.filter(i => i.name.trim() !== '');
    if (cleanItems.length === 0) {
      setErrorMessage('Minimal harus ada 1 opsi yang diisi.');
      return false;
    }

    // --- Active Item Count Calculation ---
    const activeItemCount = items.filter(i => i.isAvailable).length;

    // --- KEY REQUIREMENT 1: Wajib must have active FREE option ---
    if (formData.isRequired) {
      const hasActiveFreeOption = items.some(item => item.isAvailable && item.price === 0);
      if (!hasActiveFreeOption) {
        setErrorMessage('Grup opsi "Wajib Pilih" harus memiliki setidaknya satu pilihan gratis (Rp 0) yang aktif agar bisa disimpan.');
        return false;
      }
    }

    // --- KEY REQUIREMENT 2: Logic Check for Checkbox Max ---
    // If type is multiple (checkbox), max cannot exceed active items
    if (formData.type === 'multiple' && (formData.max || 0) > activeItemCount) {
       setErrorMessage(`Untuk tipe "Pilih Banyak (Checkbox)", jumlah Max Pilih tidak boleh melebihi jumlah opsi yang aktif (${activeItemCount}).`);
       return false;
    }

    // Standard Min/Max logic
    if (formData.type !== 'single' && (formData.max || 0) < (formData.min || 0) && (formData.max !== 0)) {
        setErrorMessage('Jumlah Max Pilih tidak boleh lebih kecil dari Min Pilih.');
        return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setShowError(true);
      return;
    }

    if (!activeBusiness) return;

    const payload = { 
        ...formData, 
        options: items,
        lastEdited: new Date().toISOString(),
        businessId: activeBusiness.id
    };

    if (isEditMode && id) {
        await api.optionGroups.update(id, payload);
    } else {
        await api.optionGroups.create(payload);
    }

    navigate('/app/option-groups');
  };

  const activeCount = items.filter(i => i.isAvailable).length;

  return (
    <div className="max-w-full pb-10">
      <ValidationModal 
        isOpen={showError} 
        onClose={() => setShowError(false)} 
        message={errorMessage} 
      />

      <header className="mb-6 flex items-center gap-4">
        <button 
          onClick={() => navigate('/app/option-groups')} 
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Grup Opsi' : 'Tambah Grup Opsi'}
          </h1>
          <p className="text-sm text-gray-500">
            {isEditMode ? 'Atur detail pilihan dan harga.' : 'Buat grup variasi baru untuk menu Anda.'}
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* --- LEFT COLUMN: FORM --- */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card 1: General Info */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Dasar</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Grup</label>
                <input 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Contoh: Level Pedas, Extra Topping"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Pilihan</label>
                  <select 
                    value={formData.type}
                    onChange={handleTypeChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white"
                  >
                    <option value="single">Pilih Satu (Radio)</option>
                    <option value="multiple">Pilih Banyak (Checkbox)</option>
                    <option value="quantity">Pilih Satu (Qty) / Counter</option>
                  </select>
                </div>
                
                <div className="flex items-center pt-6">
                   <label className="flex items-center cursor-pointer">
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          className="sr-only" 
                          checked={formData.isRequired}
                          onChange={handleRequiredToggle}
                        />
                        <div className={`block w-10 h-6 rounded-full transition-colors ${formData.isRequired ? 'bg-red-50' : 'bg-gray-300'}`}></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.isRequired ? 'translate-x-4 bg-red-500' : 'translate-x-0'}`}></div>
                      </div>
                      <div className="ml-3">
                        <span className="text-sm font-medium text-gray-900">Wajib Pilih</span>
                        <p className="text-xs text-gray-500">Pelanggan harus memilih minimal 1.</p>
                      </div>
                   </label>
                </div>
              </div>

              {/* Min/Max Inputs - Only for Multiple or Quantity */}
              {formData.type !== 'single' && (
                <div className="flex gap-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                   <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase">Min Pilih</label>
                      <input 
                        type="number" 
                        min="0"
                        value={formData.min}
                        onChange={handleMinChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      />
                   </div>
                   <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase">Max Pilih</label>
                      <input 
                        type="number" 
                        min="1"
                        value={formData.max}
                        onChange={e => setFormData({...formData, max: parseInt(e.target.value) || 0})}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
                           formData.type === 'multiple' && (formData.max || 0) > activeCount ? 'border-red-300 bg-red-50' : 'border-gray-300'
                        }`}
                      />
                      {/* Checkbox Restriction Warning */}
                      {formData.type === 'multiple' && (
                         <p className={`text-[10px] mt-1 ${
                            (formData.max || 0) > activeCount ? 'text-red-600 font-bold' : 'text-gray-500'
                         }`}>
                            Maksimal: {activeCount} (Sesuai opsi aktif)
                         </p>
                      )}
                      {formData.type === 'quantity' && (
                         <p className="text-[10px] mt-1 text-gray-500">
                            Total kuantitas item yang bisa dipilih.
                         </p>
                      )}
                   </div>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Options List */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
               <h2 className="text-lg font-semibold text-gray-900">Daftar Opsi</h2>
               <button type="button" onClick={handleAddItem} className="text-sm text-indigo-600 font-medium hover:text-indigo-800 flex items-center gap-1">
                 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                 Tambah Baris
               </button>
            </div>
            
            <div className="space-y-3">
               {items.map((item, idx) => (
                 <div 
                    key={item.id} 
                    className={`flex items-center gap-3 p-2 rounded-lg border transition-all ${
                        draggedIndex === idx 
                        ? 'bg-indigo-50 border-indigo-300 opacity-50' 
                        : 'bg-gray-50 border-gray-100 hover:border-gray-200'
                    }`}
                    draggable
                    onDragStart={() => handleDragStart(idx)}
                    onDragEnter={() => handleDragEnter(idx)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                 >
                    <div className="w-6 h-6 flex items-center justify-center text-gray-400 cursor-move" title="Drag untuk mengubah urutan">
                       <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 shrink-0 select-none">
                       {idx + 1}
                    </div>
                    <div className="flex-1">
                       <input 
                         placeholder="Nama Opsi"
                         value={item.name}
                         onChange={e => updateItem(idx, 'name', e.target.value)}
                         className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                         required
                       />
                    </div>
                    <div className="w-32 relative">
                       <span className="absolute left-3 top-2 text-gray-500 text-xs">Rp</span>
                       <input 
                         type="number"
                         placeholder="0"
                         value={item.price}
                         onChange={e => updateItem(idx, 'price', parseInt(e.target.value) || 0)}
                         className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm text-right ${item.price === 0 ? 'text-green-600 font-bold' : 'text-gray-900 border-gray-300'}`}
                       />
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                       <button 
                         type="button" 
                         onClick={() => updateItem(idx, 'isAvailable', !item.isAvailable)}
                         title={item.isAvailable ? "Non-aktifkan" : "Aktifkan"}
                         className={`w-10 h-6 rounded-full p-1 transition-colors ${item.isAvailable ? 'bg-green-500' : 'bg-gray-300'}`}
                       >
                          <div className={`w-4 h-4 rounded-full bg-white transition-transform ${item.isAvailable ? 'translate-x-4' : ''}`} />
                       </button>
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="text-gray-400 hover:text-red-500 p-2"
                      disabled={items.length === 1}
                    >
                       <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                 </div>
               ))}
            </div>
            
            {formData.isRequired && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg flex gap-3 text-sm text-blue-800">
                    <svg className="w-5 h-5 text-blue-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <p>Karena grup ini <strong>Wajib Pilih</strong>, pastikan setidaknya ada satu opsi dengan harga <strong>Rp 0</strong> (Gratis) yang aktif agar pelanggan tidak terpaksa membayar biaya tambahan tanpa pilihan.</p>
                </div>
            )}
          </div>

          <div className="flex gap-4 pt-4">
             <Button variant="secondary" type="button" onClick={() => navigate('/app/option-groups')} className="w-1/3">
                Batal
             </Button>
             <Button type="submit" fullWidth>
                Simpan Grup
             </Button>
          </div>
        </div>

        {/* --- RIGHT COLUMN: INFO & LINKED MENUS --- */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Menu Terhubung</h2>
              
              {linkedProducts.length === 0 ? (
                 <div className="text-center py-8 text-gray-500 text-sm">
                    Belum ada menu yang menggunakan grup ini.
                 </div>
              ) : (
                 <div className="space-y-3">
                    <p className="text-xs text-gray-500 mb-2">{linkedProducts.length} menu menggunakan opsi ini.</p>
                    {linkedProducts.map(prod => (
                       <div key={prod.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors border border-transparent hover:border-gray-100">
                          <div className="w-10 h-10 bg-gray-100 rounded-md overflow-hidden shrink-0">
                             {prod.image ? (
                                <img src={prod.image} className="w-full h-full object-cover" alt={prod.name} />
                             ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                </div>
                             )}
                          </div>
                          <div className="flex-1 min-w-0">
                             <div className="text-sm font-medium text-gray-900 truncate">{prod.name}</div>
                             <div className="text-xs text-gray-500">{prod.sku}</div>
                          </div>
                          <div>
                             <span className={`inline-block w-2 h-2 rounded-full ${prod.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </div>
        </div>

      </form>
    </div>
  );
};
