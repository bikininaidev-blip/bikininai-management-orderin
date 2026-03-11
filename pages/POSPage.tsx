import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { MenuItem, Table, OrderItem, OrderType } from '../types';
import { api } from '../services/api'; // Using centralized API
import { Button } from '../components/Button';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
};

export const POSPage = () => {
  const { user } = useAuth();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Cart State
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      // Fixed: Using api.products instead of api.menuItems property which doesn't exist in services/api.ts
      const menuRes = await api.products.list();
      const tableRes = await api.tables.list();
      
      setMenuItems(menuRes.data as MenuItem[]);
      setTables(tableRes.data as Table[]);
    };
    fetchData();
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(menuItems.map(i => i.category));
    return ['All', ...Array.from(cats)];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch && item.is_available;
    });
  }, [menuItems, activeCategory, searchQuery]);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.item_id === item.id);
      if (existing) {
        return prev.map(i => i.item_id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { item_id: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.item_id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + delta) };
      }
      return item;
    }).filter(i => i.quantity > 0));
  };

  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.10; // 10% tax
    return { subtotal, tax, total: subtotal + tax };
  }, [cart]);

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    if (orderType === 'dine_in' && !selectedTable) {
      alert("Please select a table for Dine-in orders.");
      return;
    }

    setIsProcessing(true);
    try {
      const payload = {
        table_id: orderType === 'dine_in' ? selectedTable : null,
        order_number: Math.floor(1000 + Math.random() * 9000).toString(),
        type: orderType,
        status: 'new',
        payment_status: 'pending',
        items: cart,
        subtotal: cartTotals.subtotal,
        tax: cartTotals.tax,
        total_amount: cartTotals.total,
        created_by: user?.id
      };
      
      // Fixed: Use Centralized API create method which is now correctly exposed on api.orders
      await api.orders.create(payload);
      
      // Reset
      setCart([]);
      setSelectedTable(null);
      alert("Order placed successfully!");
    } catch (e: any) {
      alert("Failed to place order: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6">
      {/* Left: Menu & Catalog */}
      <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-gray-100 flex gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === cat 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map(item => (
              <div 
                key={item.id}
                onClick={() => addToCart(item)}
                className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all active:scale-95 flex flex-col justify-between h-40"
              >
                <div>
                  <h3 className="font-semibold text-gray-900 line-clamp-2">{item.name}</h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                </div>
                <div className="flex justify-between items-end mt-2">
                   <span className="font-bold text-indigo-600">{formatCurrency(item.price)}</span>
                   <div className="h-8 w-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Cart & Checkout */}
      <div className="w-96 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Order Details Header */}
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <div className="flex gap-2 mb-4">
            <button 
              onClick={() => setOrderType('dine_in')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg border ${orderType === 'dine_in' ? 'bg-white border-indigo-600 text-indigo-600 ring-1 ring-indigo-600' : 'bg-gray-100 border-transparent text-gray-500'}`}
            >
              Dine In
            </button>
            <button 
              onClick={() => { setOrderType('takeaway'); setSelectedTable(null); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg border ${orderType === 'takeaway' ? 'bg-white border-indigo-600 text-indigo-700 ring-1 ring-indigo-600' : 'bg-gray-100 border-transparent text-gray-500'}`}
            >
              Takeaway
            </button>
          </div>

          {orderType === 'dine_in' && (
            <div className="relative">
              <select 
                value={selectedTable || ''}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="w-full appearance-none bg-white border border-gray-300 text-gray-700 py-2 px-3 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white focus:border-indigo-500"
              >
                <option value="" disabled>Select Table</option>
                {tables.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
               <svg className="w-12 h-12 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
               <p className="text-sm">Cart is empty</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.item_id} className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{formatCurrency(item.price)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => updateQuantity(item.item_id, -1)}
                    className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
                  >
                    -
                  </button>
                  <span className="text-sm font-semibold w-4 text-center">{item.quantity}</span>
                  <button 
                    onClick={() => updateQuantity(item.item_id, 1)}
                    className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <div className="space-y-2 mb-4 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatCurrency(cartTotals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax (10%)</span>
              <span>{formatCurrency(cartTotals.tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>{formatCurrency(cartTotals.total)}</span>
            </div>
          </div>
          <Button 
            fullWidth 
            onClick={handlePlaceOrder} 
            disabled={cart.length === 0 || isProcessing || (orderType === 'dine_in' && !selectedTable)}
          >
            {isProcessing ? 'Processing...' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  );
};
