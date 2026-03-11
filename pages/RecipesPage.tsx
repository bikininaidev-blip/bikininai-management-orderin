
import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '../components/Button';
import { api } from '../services/api'; 
import { RawMaterial } from './RawMaterialsPage';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

interface RecipeItem {
    materialId: string;
    amount: number;
}

interface ProductRecipe {
    id: string; // Resource ID
    productId: string;
    productName: string;
    ingredients: RecipeItem[];
    businessId: string; // Scope
}

// --- Sub-Components ---

const IngredientsListModal = ({ isOpen, onClose, productName, ingredients, materials }: { 
    isOpen: boolean; 
    onClose: () => void; 
    productName: string;
    ingredients: RecipeItem[];
    materials: RawMaterial[];
}) => {
    if (!isOpen) return null;

    const totalCost = ingredients.reduce((sum, item) => {
        const mat = materials.find(m => m.id === item.materialId);
        return sum + (item.amount * (mat?.costPerUnit || 0));
    }, 0);

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
                <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Rincian Bahan</h3>
                        <p className="text-xs text-gray-500">{productName}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-0">
                   <table className="min-w-full divide-y divide-gray-100">
                       <thead className="bg-white sticky top-0">
                           <tr>
                               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama Bahan</th>
                               <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Jumlah</th>
                               <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Estimasi Cost</th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-100">
                           {ingredients.map((ing, idx) => {
                               const mat = materials.find(m => m.id === ing.materialId);
                               const cost = ing.amount * (mat?.costPerUnit || 0);
                               return (
                                   <tr key={idx} className="hover:bg-gray-50">
                                       <td className="px-6 py-3">
                                           <div className="text-sm font-medium text-gray-900">{mat?.name || 'Unknown'}</div>
                                           <div className="text-xs text-gray-500">@ Rp {mat?.costPerUnit}/{mat?.unit}</div>
                                       </td>
                                       <td className="px-6 py-3 text-right text-sm text-gray-600">
                                           {ing.amount} {mat?.unit}
                                       </td>
                                       <td className="px-6 py-3 text-right text-sm font-medium text-gray-900">
                                           Rp {cost.toLocaleString()}
                                       </td>
                                   </tr>
                               );
                           })}
                       </tbody>
                   </table>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-500 uppercase">Total HPP</span>
                    <span className="text-lg font-bold text-indigo-700">Rp {totalCost.toLocaleString()}</span>
                </div>
            </div>
        </div>
    );
};

const RecipeEditorModal = ({ isOpen, onClose, product, initialRecipe, onSave, availableMaterials }: { 
    isOpen: boolean; 
    onClose: () => void; 
    product: { id: string, name: string, price: number }; 
    initialRecipe: RecipeItem[];
    onSave: (items: RecipeItem[]) => void;
    availableMaterials: RawMaterial[];
}) => {
    const [ingredients, setIngredients] = useState<RecipeItem[]>(initialRecipe);
    const [selectedMaterialId, setSelectedMaterialId] = useState('');

    React.useEffect(() => {
        if(isOpen) {
            setIngredients(initialRecipe);
            setSelectedMaterialId('');
        }
    }, [isOpen, initialRecipe]);

    const addIngredient = () => {
        if (!selectedMaterialId) return;
        // Check if exists
        if (ingredients.some(i => i.materialId === selectedMaterialId)) return;
        
        setIngredients([...ingredients, { materialId: selectedMaterialId, amount: 0 }]);
        setSelectedMaterialId('');
    };

    const removeIngredient = (idx: number) => {
        setIngredients(ingredients.filter((_, i) => i !== idx));
    };

    const updateAmount = (idx: number, val: number) => {
        const newIng = [...ingredients];
        newIng[idx].amount = val;
        setIngredients(newIng);
    };

    // Calculate COGS
    const totalCost = ingredients.reduce((sum, item) => {
        const mat = availableMaterials.find(m => m.id === item.materialId);
        return sum + (item.amount * (mat?.costPerUnit || 0));
    }, 0);

    const margin = product.price - totalCost;
    const marginPercent = product.price > 0 ? (margin / product.price) * 100 : 0;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                    <div>
                        <h3 className="font-bold text-gray-900">Resep: {product.name}</h3>
                        <p className="text-xs text-gray-500">Harga Jual: Rp {product.price.toLocaleString()}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>

                <div className="p-6 flex-1 overflow-y-auto">
                    {/* Add Bar */}
                    <div className="flex gap-2 mb-4 p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                        <select 
                            className="flex-1 px-3 py-2 border border-indigo-200 rounded-md text-sm bg-white"
                            value={selectedMaterialId}
                            onChange={(e) => setSelectedMaterialId(e.target.value)}
                        >
                            <option value="">Pilih Bahan Baku...</option>
                            {availableMaterials.filter(m => !ingredients.some(i => i.materialId === m.id)).map(m => (
                                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                            ))}
                        </select>
                        <Button onClick={addIngredient} disabled={!selectedMaterialId} className="text-xs">
                            + Tambah Bahan
                        </Button>
                    </div>

                    {/* List */}
                    <div className="space-y-2">
                        {ingredients.length === 0 ? (
                            <p className="text-center text-gray-400 text-sm py-8">Belum ada bahan baku yang ditambahkan.</p>
                        ) : (
                            ingredients.map((item, idx) => {
                                const mat = availableMaterials.find(m => m.id === item.materialId);
                                const cost = item.amount * (mat?.costPerUnit || 0);
                                return (
                                    <div key={item.materialId} className="flex items-center gap-3 p-3 border rounded-lg bg-white">
                                        <div className="flex-1">
                                            <div className="text-sm font-bold text-gray-900">{mat?.name}</div>
                                            <div className="text-xs text-gray-500">Cost: Rp {mat?.costPerUnit}/{mat?.unit}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="number" 
                                                min="0"
                                                className="w-20 px-2 py-1 border rounded text-right text-sm"
                                                value={item.amount}
                                                onChange={(e) => updateAmount(idx, Number(e.target.value))}
                                            />
                                            <span className="text-xs font-medium w-10">{mat?.unit}</span>
                                        </div>
                                        <div className="text-sm font-mono font-medium text-gray-700 w-24 text-right">
                                            Rp {cost.toLocaleString()}
                                        </div>
                                        <button onClick={() => removeIngredient(idx)} className="text-red-500 hover:text-red-700 p-1">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Footer Totals */}
                <div className="p-4 border-t border-gray-100 bg-gray-50">
                    <div className="flex justify-between items-end mb-4">
                        <div>
                            <span className="text-xs text-gray-500 uppercase font-bold">Total HPP (COGS)</span>
                            <div className="text-xl font-bold text-red-600">Rp {totalCost.toLocaleString()}</div>
                        </div>
                        <div className="text-right">
                            <span className="text-xs text-gray-500 uppercase font-bold">Estimasi Profit (Margin)</span>
                            <div className="text-xl font-bold text-green-600">Rp {margin.toLocaleString()}</div>
                            <div className="text-xs font-medium text-green-700">{marginPercent.toFixed(1)}%</div>
                        </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                        <Button variant="secondary" onClick={onClose}>Batal</Button>
                        <Button onClick={() => { onSave(ingredients); onClose(); }}>Simpan Resep</Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const RecipesPage = () => {
  const { activeBusiness } = useAuth();
  
  // Use Hooks for centralized data access
  const { data: recipes, create: createRecipe, update: updateRecipe } = useResource<ProductRecipe>('recipes');
  const { data: products } = useResource<any>('products');
  const { data: materials } = useResource<RawMaterial>('rawMaterials');

  const [editingProduct, setEditingProduct] = useState<{ id: string, name: string, price: number } | null>(null);
  const [viewingIngredients, setViewingIngredients] = useState<{ id: string, name: string, ingredients: RecipeItem[] } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleEditRecipe = (product: { id: string, name: string, price: number }) => {
      setEditingProduct(product);
  };

  const handleSaveRecipe = async (newIngredients: RecipeItem[]) => {
      if (!activeBusiness || !editingProduct) return;

      const existingRecipe = recipes.find(r => r.productId === editingProduct.id);
      
      if (existingRecipe) {
          await updateRecipe(existingRecipe.id, { ingredients: newIngredients });
      } else {
          await createRecipe({
              productId: editingProduct.id,
              productName: editingProduct.name,
              ingredients: newIngredients,
              businessId: activeBusiness.id
          });
      }
  };

  // Filter logic for products (Main Table Data)
  const filteredProducts = products.filter((p: any) => {
      return p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="space-y-6 pb-20">
      <RecipeEditorModal 
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        product={editingProduct || {id:'', name:'', price: 0}}
        initialRecipe={recipes.find(r => r.productId === editingProduct?.id)?.ingredients || []}
        onSave={handleSaveRecipe}
        availableMaterials={materials}
      />

      <IngredientsListModal
        isOpen={!!viewingIngredients}
        onClose={() => setViewingIngredients(null)}
        productName={viewingIngredients?.name || ''}
        ingredients={viewingIngredients?.ingredients || []}
        materials={materials}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Resep & Komposisi</h2>
          <p className="text-gray-500 text-base">Hubungkan menu penjualan dengan bahan baku untuk otomatisasi stok dan HPP.</p>
        </div>
      </header>

      {/* Toolbar */}
      <div className="flex gap-3">
         <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <input 
                type="text" 
                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Cari menu atau SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
         </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left w-12"></th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Menu Item</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Harga Jual</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">HPP (COGS)</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Margin</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Item Bahan</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProducts.length === 0 ? (
                        <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">Tidak ada menu ditemukan.</td></tr>
                    ) : filteredProducts.map((product: any) => {
                        const recipe = recipes.find(r => r.productId === product.id);
                        const ingredients = recipe?.ingredients || [];
                        const hasRecipe = ingredients.length > 0;

                        // Calculate COGS
                        const cogs = ingredients.reduce((sum, item) => {
                            const mat = materials.find(m => m.id === item.materialId);
                            return sum + (item.amount * (mat?.costPerUnit || 0));
                        }, 0);

                        const margin = product.price - cogs;
                        const marginPercent = product.price > 0 ? (margin / product.price) * 100 : 0;

                        return (
                            <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                    <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 overflow-hidden">
                                        {product.image ? (
                                            <img src={product.image} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm font-bold text-gray-900">{product.name}</div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-xs text-gray-500 font-mono">{product.sku}</span>
                                        {product.status === 'inactive' && (
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-500 uppercase border border-gray-200">Arsip</span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium text-gray-900">
                                    Rp {product.price.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    {hasRecipe ? (
                                        <div className="text-sm font-bold text-red-600">Rp {cogs.toLocaleString()}</div>
                                    ) : (
                                        <span className="text-xs text-gray-400 italic">Belum diset</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    {hasRecipe ? (
                                        <div>
                                            <div className="text-sm font-bold text-green-600">Rp {margin.toLocaleString()}</div>
                                            <div className="text-xs text-green-700">{marginPercent.toFixed(1)}%</div>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-gray-400">-</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                    {hasRecipe ? (
                                        <button 
                                            onClick={() => setViewingIngredients({ id: product.id, name: product.name, ingredients })}
                                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100 transition-colors"
                                        >
                                            {ingredients.length} Bahan
                                        </button>
                                    ) : (
                                        <span className="text-xs text-gray-400">0 Bahan</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <button 
                                        onClick={() => handleEditRecipe({ id: product.id, name: product.name, price: product.price })}
                                        className="text-gray-400 hover:text-indigo-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                                        title="Atur Resep"
                                    >
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};
