'use client';

import React, { useState } from 'react';
import { X, ArrowLeftRight, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
  const [selectedCategory, setSelectedCategory] = useState<'PHOTO' | 'OTHERS'>('PHOTO');
  const [photo1Id, setPhoto1Id] = useState('');
  const [photo2Id, setPhoto2Id] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSwappingAnim, setIsSwappingAnim] = useState(false);
  const [swapSuccess, setSwapSuccess] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Filter photos by category (PHOTO vs OTHERS)
  const filteredPhotos = photos.filter((p) => {
    const isPhoto = !p.mediaType || p.mediaType === 'PHOTO';
    if (selectedCategory === 'PHOTO') {
      return isPhoto;
    }
    return !isPhoto; // OTHERS (BIG_PHOTO, LANDSCAPE, VIDEO)
  });

  const photo1 = photos.find((p) => p.id === photo1Id);
  const photo2 = photos.find((p) => p.id === photo2Id);

  const handleSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo1Id || !photo2Id) {
      setError('Vui lòng chọn 2 tấm ảnh trong cùng loại để hoán đổi vị trí');
      return;
    }
    if (photo1Id === photo2Id) {
      setError('Vui lòng chọn 2 tấm ảnh khác nhau');
      return;
    }

    setLoading(true);
    setIsSwappingAnim(true);
    setError('');

    try {
      await api.post('/photos/swap', { id1: photo1Id, id2: photo2Id });
      if (navigator.vibrate) navigator.vibrate([40, 30, 40]);

      setSwapSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        setSwapSuccess(false);
        setIsSwappingAnim(false);
      }, 700);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to swap positions');
      setIsSwappingAnim(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border-2 border-pink-200 relative overflow-hidden"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-pink-400 hover:text-pink-600 p-1 cursor-pointer transition-transform hover:scale-110"
          >
            <X className="w-6 h-6" />
          </button>

          <h3 className="text-xl font-bold text-pink-900 mb-1 flex items-center gap-2">
            <ArrowLeftRight className="w-6 h-6 text-pink-500" />
            Hoán Đổi Vị Trí Ảnh (Position Swap)
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Chọn 2 tấm ảnh trong cùng danh mục để đổi vị trí cho nhau với hiệu ứng chuyển động.
          </p>

          {/* Category Tabs: PHOTO vs OTHERS */}
          <div className="flex bg-pink-50 p-1 rounded-xl mb-4 border border-pink-100 gap-1">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('PHOTO');
                setPhoto1Id('');
                setPhoto2Id('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                selectedCategory === 'PHOTO'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-gray-500 hover:text-pink-600'
              }`}
            >
              📸 Grid Photos ({photos.filter((p) => p.mediaType === 'PHOTO' || !p.mediaType).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('OTHERS');
                setPhoto1Id('');
                setPhoto2Id('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                selectedCategory === 'OTHERS'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-gray-500 hover:text-pink-600'
              }`}
            >
              🎬 Others ({photos.filter((p) => p.mediaType && p.mediaType !== 'PHOTO').length})
            </button>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4 border border-red-200">
              {error}
            </div>
          )}

          {/* Live Visual Animated Preview Box */}
          {(photo1 || photo2) && (
            <div className="bg-gradient-to-r from-pink-50/80 to-rose-50/80 p-3 rounded-2xl border border-pink-200 mb-4">
              <div className="text-[11px] font-bold text-pink-800 mb-2 flex items-center justify-between">
                <span><span>✨ Xem trước chuyển vị trí (Live Motion Preview):</span></span>
                {swapSuccess && (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Đã đổi vị trí!
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 relative items-center">
                {/* Photo 1 Card */}
                <motion.div
                  layout
                  animate={isSwappingAnim ? { x: 120, scale: [1, 1.08, 1], rotate: [0, 5, 0] } : { x: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  className={`bg-white rounded-xl p-2 border-2 text-center shadow-sm relative ${
                    photo1 ? 'border-pink-400 bg-pink-50/50' : 'border-dashed border-gray-300'
                  }`}
                >
                  {photo1 ? (
                    <>
                      <span className="absolute top-1 left-1 bg-pink-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full z-10">
                        #{photo1.position}
                      </span>
                      <img
                        src={photo1.url}
                        alt=""
                        className="w-full h-20 object-cover rounded-lg mb-1"
                      />
                      <div className="text-[10px] font-bold text-gray-700 truncate">
                        {photo1.title || photo1.url.split('/').pop()}
                      </div>
                    </>
                  ) : (
                    <div className="h-24 flex items-center justify-center text-xs text-gray-400 font-medium">
                      Chọn Ảnh 1
                    </div>
                  )}
                </motion.div>

                {/* Animated Swap Arrow Icon */}
                {photo1 && photo2 && (
                  <motion.div
                    animate={isSwappingAnim ? { rotate: 360, scale: [1, 1.4, 1] } : { scale: [1, 1.1, 1] }}
                    transition={{ repeat: isSwappingAnim ? 0 : Infinity, duration: 1.5 }}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-pink-500 text-white p-2 rounded-full shadow-lg border-2 border-white"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </motion.div>
                )}

                {/* Photo 2 Card */}
                <motion.div
                  layout
                  animate={isSwappingAnim ? { x: -120, scale: [1, 1.08, 1], rotate: [0, -5, 0] } : { x: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  className={`bg-white rounded-xl p-2 border-2 text-center shadow-sm relative ${
                    photo2 ? 'border-rose-400 bg-rose-50/50' : 'border-dashed border-gray-300'
                  }`}
                >
                  {photo2 ? (
                    <>
                      <span className="absolute top-1 left-1 bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full z-10">
                        #{photo2.position}
                      </span>
                      <img
                        src={photo2.url}
                        alt=""
                        className="w-full h-20 object-cover rounded-lg mb-1"
                      />
                      <div className="text-[10px] font-bold text-gray-700 truncate">
                        {photo2.title || photo2.url.split('/').pop()}
                      </div>
                    </>
                  ) : (
                    <div className="h-24 flex items-center justify-center text-xs text-gray-400 font-medium">
                      Chọn Ảnh 2
                    </div>
                  )}
                </motion.div>
              </div>
            </div>
          )}

          <form onSubmit={handleSwap} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-pink-800 mb-1">
                Chọn Ảnh 1 (Vị trí A)
              </label>
              <select
                value={photo1Id}
                onChange={(e) => setPhoto1Id(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
              >
                <option value="">-- Chọn Tấm Ảnh 1 --</option>
                {filteredPhotos.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    Pos #{p.position} - {p.title || `Ảnh #${idx + 1}`} ({p.mediaType || 'PHOTO'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-pink-800 mb-1">
                Chọn Ảnh 2 (Vị trí B)
              </label>
              <select
                value={photo2Id}
                onChange={(e) => setPhoto2Id(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
              >
                <option value="">-- Chọn Tấm Ảnh 2 --</option>
                {filteredPhotos.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    Pos #{p.position} - {p.title || `Ảnh #${idx + 1}`} ({p.mediaType || 'PHOTO'})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading || !photo1Id || !photo2Id}
              className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold rounded-xl shadow-lg hover:from-pink-600 hover:to-rose-600 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang hoán đổi vị trí...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Hoán Đổi Vị Trí Ngay 🔄
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
