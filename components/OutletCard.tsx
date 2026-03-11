
import React from 'react';
import { Outlet } from '../types';

interface OutletCardProps {
  outlet: Outlet;
  onSelect: (id: string) => void;
}

export const OutletCard: React.FC<OutletCardProps> = ({ outlet, onSelect }) => {
  return (
    <div 
      onClick={() => onSelect(outlet.id)}
      className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all group"
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-600">
            {outlet.name}
          </h3>
          <p className="text-sm text-gray-500 mt-1">{outlet.address}</p>
        </div>
        <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center group-hover:bg-indigo-50 group-hover:text-indigo-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
      <div className="mt-4 flex items-center">
        <span className={`inline-block w-2 h-2 rounded-full mr-2 ${outlet.isActive ? 'bg-green-500' : 'bg-gray-300'}`}></span>
        <span className="text-xs font-medium text-gray-500">
          {outlet.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
    </div>
  );
};
