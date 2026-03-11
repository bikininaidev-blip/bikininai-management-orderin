
import React from 'react';

interface GenericPageProps {
  title: string;
  description: string;
  viewId: string;
}

export const GenericPage: React.FC<GenericPageProps> = ({ title, description, viewId }) => {
  return (
    <div className="space-y-6 animate-fade-in">
      <header className="border-b border-gray-200 pb-5">
        <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
        <p className="text-gray-500 mt-2">{description}</p>
      </header>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 text-center py-20">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 mb-4">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">Coming Soon</h3>
          <p className="text-gray-500 max-w-sm mx-auto mb-6">
            The <span className="font-semibold text-gray-700">{title}</span> module is currently under development for v1 release.
          </p>
          <div className="inline-block bg-gray-100 rounded-lg px-4 py-2 text-xs font-mono text-gray-600 border border-gray-200">
            Debug: /app/{viewId}
          </div>
        </div>
      </div>
    </div>
  );
};
