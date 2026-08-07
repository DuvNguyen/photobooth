'use client';

import React, { useState } from 'react';
import { X, Image, UploadCloud, Trash2, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { BackgroundItem } from './BackgroundSwitcher';

interface BackgroundManagerModalProps {
  isOpen: boolean;
  backgrounds: BackgroundItem[];
  onClose: () => void;
  onSuccess: () => void;
}

export const BackgroundManagerModal: React.FC<BackgroundManagerModalProps> = ({
  isOpen,
  backgrounds,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please choose a background image file');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', name);

      await api.post('/backgrounds/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setFile(null);
      setName('');
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload background image');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this background option?')) return;
    try {
      await api.delete(`/backgrounds/${id}`);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete background option');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border-2 border-pink-200 relative text-left">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-pink-400 hover:text-pink-600 p-1"
        >
          <X className="w-6 h-6" />
        </button>

        <h3 className="text-xl font-bold text-pink-900 mb-4 flex items-center gap-2">
          <Image className="w-6 h-6 text-pink-500" />
          Manage Background Options 🖼️
        </h3>

        {error && (
          <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4 border border-red-200">
            {error}
          </div>
        )}

        {/* Existing Background Options */}
        <div className="mb-6">
          <h4 className="text-xs font-bold text-pink-800 mb-2 uppercase tracking-wide">
            Current Background Options ({backgrounds.length})
          </h4>
          <div className="grid grid-cols-3 gap-3 max-h-48 overflow-y-auto p-1">
            {backgrounds.map((bg) => (
              <div
                key={bg.id}
                className="relative group rounded-xl overflow-hidden border border-pink-200 aspect-square shadow-sm bg-cover bg-center"
                style={{ backgroundImage: `url('${bg.url}')` }}
              >
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => handleDelete(bg.id)}
                    className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition"
                    title="Delete background"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] p-1 truncate text-center">
                  {bg.name || 'Wallpaper'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleUpload} className="space-y-3 pt-3 border-t border-pink-100">
          <h4 className="text-xs font-bold text-pink-800 uppercase tracking-wide flex items-center gap-1">
            <UploadCloud className="w-4 h-4 text-pink-500" />
            Upload New Custom Background
          </h4>

          <div>
            <label className="block text-xs font-semibold text-pink-900 mb-1">
              Select Background Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-pink-900 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-pink-100 file:text-pink-700 hover:file:bg-pink-200 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-pink-900 mb-1">
              Background Name / Label
            </label>
            <input
              type="text"
              placeholder="e.g. Cute Hearts Grid 💖"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-r from-pink-500 to-rose-400 text-white font-semibold rounded-xl shadow hover:from-pink-600 hover:to-rose-500 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2 text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading Background...
              </>
            ) : (
              'Upload Background to Cloudinary 🖼️'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
