'use client';

import React from 'react';
import { X } from 'lucide-react';

interface PhotoModalProps {
  url: string | null;
  onClose: () => void;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({ url, onClose }) => {
  if (!url) return null;

  const isVideo = url.endsWith('.mp4') || url.includes('/video/upload/');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:text-pink-300 bg-white/10 hover:bg-white/20 rounded-full p-2 transition"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {isVideo ? (
          <video src={url} controls autoPlay className="max-h-[85vh] w-auto rounded-2xl" />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={url} alt="Photobooth Modal" className="max-h-[85vh] w-auto object-contain rounded-2xl" />
        )}
      </div>
    </div>
  );
};
