
import React, { useState } from 'react';
import { Button } from './Button';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title: string;
  checkPin: (pin: string) => Promise<boolean>;
}

export const PinModal: React.FC<PinModalProps> = ({ isOpen, onClose, onSuccess, title, checkPin }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const isValid = await checkPin(pin);
      if (isValid) {
        onSuccess();
        setPin('');
        onClose();
      } else {
        setError('Invalid PIN');
        setPin('');
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-xs shadow-xl">
        <h3 className="text-lg font-bold text-gray-900 mb-2">Manager Override</h3>
        <p className="text-sm text-gray-600 mb-4">{title}</p>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <input
              type="password"
              inputMode="numeric"
              className="w-full text-center text-3xl tracking-widest py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              placeholder="••••••"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoFocus
            />
            {error && <p className="text-center text-red-500 text-sm mt-2">{error}</p>}
          </div>
          
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose} fullWidth>
              Cancel
            </Button>
            <Button type="submit" fullWidth disabled={pin.length < 6 || loading}>
              {loading ? 'Verifying...' : 'Authorize'}
            </Button>
          </div>
        </form>
        <p className="text-xs text-center text-gray-400 mt-4">Demo PIN: 123456</p>
      </div>
    </div>
  );
};
