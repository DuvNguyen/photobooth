'use client';

import React, { useState } from 'react';
import { X, ArrowLeftRight, Loader2 } from 'lucide-react';
import { api } from '../lib/api';

interface PhotoItem {
  id: string;
  url: string;
  position: number;
  title?: string;
}

interface PositionSwapModalProps {
  isOpen: boolean;
  photos: PhotoItem[];
  onClose: () => void;
  onSuccess: () => void;
}

export const PositionSwapModal: React.FC<PositionSwapModalProps> = ({
  isOpen,
  photos,
  onClose,
  onSuccess,
}) => {
  const [photo1Id, setPhoto1Id] = useState('');
  const [photo2Id, setPhoto2Id] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo1Id || !photo2Id) {
      setError('Please select two photos to swap positions');
      return;
    }
    if (photo1Id === photo2Id) {
      setError('Select two different photos to swap');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/photos/swap', { id1: photo1Id, id2: photo2Id });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to swap positions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border-2 border-pink-200 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-pink-400 hover:text-pink-600 p-1"
        >
          <X className="w-6 h-6" />
        </button>

        <h3 className="text-xl font-bold text-pink-900 mb-4 flex items-center gap-2">
          <ArrowLeftRight className="w-6 h-6 text-pink-500" />
          Switch Photo Positions
        </h3>

        {error && (
          <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4 border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSwap} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-pink-800 mb-1">
              Select First Photo (Position A)
            </label>
            <select
              value={photo1Id}
              onChange={(e) => setPhoto1Id(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
            >
              <option value="">-- Choose Photo 1 --</option>
              {photos.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  Pos #{p.position} - {p.title || `Photo #${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-pink-800 mb-1">
              Select Second Photo (Position B)
            </label>
            <select
              value={photo2Id}
              onChange={(e) => setPhoto2Id(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
            >
              <option value="">-- Choose Photo 2 --</option>
              {photos.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  Pos #{p.position} - {p.title || `Photo #${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-400 text-white font-semibold rounded-xl shadow-lg hover:from-pink-600 hover:to-rose-500 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Swapping positions...
              </>
            ) : (
              'Swap Positions Now 🔄'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
