
import React from 'react';

export const MobileRestriction = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center font-inter">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 max-w-xs w-full flex flex-col items-center">
        <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        
        <h1 className="text-xl font-bold text-gray-900 mb-3">
          Gunakan Desktop
        </h1>
        
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          Mohon maaf, aplikasi Orderin POS didesain untuk layar <strong>Desktop</strong> atau <strong>Laptop</strong> agar pengalaman operasional Anda lebih maksimal.
        </p>

        <div className="flex gap-3 justify-center text-gray-400">
           <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
             <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
           </svg>
           <div className="w-px h-6 bg-gray-200"></div>
           <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
             <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
           </svg>
        </div>
      </div>
      <p className="mt-8 text-xs text-gray-400">Orderin POS v1.0</p>
    </div>
  );
};
