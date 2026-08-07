'use client';

import React, { useState } from 'react';
import { X, ArrowLeftRight, Loader2 } from 'lucide-react';
import { api } from '../lib/api';

interface PhotoItem {
  id: string;
  url: string;
  position: number;
  title?: string;
  mediaType?: string;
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
  const [selectedCategory, setSelectedCategory] = useState<'PHOTO' | 'BIG_PHOTO'>('PHOTO');
  const [photo1Id, setPhoto1Id] = useState('');
  const [photo2Id, setPhoto2Id] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Filter photos by category
  const filteredPhotos = photos.filter((p) => {
    if (selectedCategory === 'PHOTO') {
      return p.mediaType === 'PHOTO' || !p.mediaType;
    }
    if (selectedCategory === 'BIG_PHOTO') {
      return p.mediaType === 'BIG_PHOTO';
    }
    return true; // ALL (cho phép LANDSCAPE, VIDEO hoặc bất kỳ loại nào)
  });

  const handleSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo1Id || !photo2Id) {
      setError('Please select two items in the same category to swap positions');
      return;
    }
    if (photo1Id === photo2Id) {
      setError('Select two different items to swap');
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
    <div className="fixed inset-0 z-[100000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border-2 border-pink-200 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-pink-400 hover:text-pink-600 p-1 cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>

        <h3 className="text-xl font-bold text-pink-900 mb-2 flex items-center gap-2">
          <ArrowLeftRight className="w-6 h-6 text-pink-500" />
          Switch Photo Positions
        </h3>
        <p className="text-xs text-gray-500 mb-4">
          Select category to swap positions between items of the same type.
        </p>

        {/* Category Tabs */}
        <div className="flex bg-pink-50 p-1 rounded-xl mb-4 border border-pink-100 gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('PHOTO');
              setPhoto1Id('');
              setPhoto2Id('');
            }}
            className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              selectedCategory === 'PHOTO'
                ? 'bg-white text-pink-600 shadow-sm'
                : 'text-gray-500 hover:text-pink-600'
            }`}
          >
            📸 Grid ({photos.filter((p) => p.mediaType === 'PHOTO' || !p.mediaType).length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('BIG_PHOTO');
              setPhoto1Id('');
              setPhoto2Id('');
            }}
            className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              selectedCategory === 'BIG_PHOTO'
                ? 'bg-white text-pink-600 shadow-sm'
                : 'text-gray-500 hover:text-pink-600'
            }`}
          >
            🖼️ Big ({photos.filter((p) => p.mediaType === 'BIG_PHOTO').length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL' as any);
              setPhoto1Id('');
              setPhoto2Id('');
            }}
            className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              selectedCategory === ('ALL' as any)
                ? 'bg-white text-pink-600 shadow-sm'
                : 'text-gray-500 hover:text-pink-600'
            }`}
          >
            🌐 All / Other
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4 border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSwap} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-pink-800 mb-1">
              Select First Item (Position A)
            </label>
            <select
              value={photo1Id}
              onChange={(e) => setPhoto1Id(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
            >
              <option value="">-- Choose Item 1 --</option>
              {filteredPhotos.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  Pos #{p.position} - {p.title || `Item #${idx + 1}`} ({p.mediaType || 'PHOTO'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-pink-800 mb-1">
              Select Second Item (Position B)
            </label>
            <select
              value={photo2Id}
              onChange={(e) => setPhoto2Id(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
            >
              <option value="">-- Choose Item 2 --</option>
              {filteredPhotos.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  Pos #{p.position} - {p.title || `Item #${idx + 1}`} ({p.mediaType || 'PHOTO'})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading || !photo1Id || !photo2Id}
            className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-400 text-white font-semibold rounded-xl shadow-lg hover:from-pink-600 hover:to-rose-500 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2 cursor-pointer"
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
