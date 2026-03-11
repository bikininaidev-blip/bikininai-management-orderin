import React from 'react';

export const PlaceholderPage = ({ title }: { title: string }) => (
  <div className="flex flex-col items-center justify-center h-full py-20 bg-white rounded-xl border border-gray-200 border-dashed">
    <div className="h-16 w-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
      <span className="text-2xl">🚧</span>
    </div>
    <h2 className="text-xl font-bold text-gray-900">{title}</h2>
    <p className="text-gray-500 mt-2">This module is part of the Orders update.</p>
  </div>
);
