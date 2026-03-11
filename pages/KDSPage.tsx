
import React, { useEffect, useState } from 'react';
import { Order, OrderStatus } from '../types';
import { api } from '../services/api';

export const KDSPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    // Kitchen only cares about New and Cooking
    const response = await api.orders.getActive();
    if (response.data) {
      setOrders(
        (response.data as Order[])
        .filter(o => ['new', 'cooking'].includes(o.status))
        .sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) // Oldest first
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const bumpStatus = async (orderId: string, currentStatus: OrderStatus) => {
    const next = currentStatus === 'new' ? 'cooking' : 'ready';
    await api.orders.updateStatus(orderId, next);
    fetchOrders();
  };

  if (loading) return <div className="text-gray-900">Loading KDS...</div>;

  return (
    <div className="bg-gray-100 -m-8 p-8 min-h-screen">
      <header className="flex justify-between items-center mb-6">
         <h1 className="text-2xl font-bold text-gray-900 tracking-wider">KDS - KITCHEN DISPLAY</h1>
         <div className="text-gray-600 font-mono">{new Date().toLocaleTimeString()}</div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {orders.map(order => (
          <div key={order.id} className={`flex flex-col rounded-xl overflow-hidden border-t-8 shadow-sm border border-gray-200 ${order.status === 'new' ? 'border-t-blue-500 bg-white' : 'border-t-orange-500 bg-white'}`}>
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <div className="flex justify-between items-center mb-2">
                <span className="text-2xl font-bold text-gray-900">#{order.order_number}</span>
                <span className="font-mono text-xl text-yellow-600 font-bold">
                  {Math.floor((new Date().getTime() - new Date(order.created_at).getTime()) / 60000)}m
                </span>
              </div>
              <div className="flex gap-2">
                 <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${order.status === 'new' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                   {order.status}
                 </span>
                 <span className="text-gray-500 text-xs uppercase font-medium">{order.type.replace('_', ' ')}</span>
                 {order.table_id && <span className="text-gray-500 text-xs font-medium">• {order.table_id}</span>}
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex gap-3 text-lg">
                  <span className="font-bold text-gray-900 w-8 text-right">{item.quantity}</span>
                  <span className="text-gray-700 leading-tight">{item.name}</span>
                </div>
              ))}
            </div>

            <button 
              onClick={() => bumpStatus(order.id, order.status)}
              className={`w-full py-4 text-center font-bold text-lg uppercase transition-colors ${
                order.status === 'new' 
                ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
            >
              {order.status === 'new' ? 'Start Cooking' : 'Order Ready'}
            </button>
          </div>
        ))}
        
        {orders.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center h-96 text-gray-400">
            <svg className="w-16 h-16 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            <span className="text-xl font-medium opacity-50">All caught up!</span>
          </div>
        )}
      </div>
    </div>
  );
};
