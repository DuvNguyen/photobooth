'use client';

import React, { useState } from 'react';
import { useAuth, useTranslation } from '../context/AuthContext';
import { UploadModal } from './UploadModal';
import { PositionSwapModal } from './PositionSwapModal';
import { BackgroundManagerModal } from './BackgroundManagerModal';
import { BackgroundItem } from './BackgroundSwitcher';
import { UploadCloud, ArrowLeftRight, LogOut, Image } from 'lucide-react';

interface AdminToolbarProps {
  photos: any[];
  backgrounds?: BackgroundItem[];
  onRefreshPhotos: () => void;
  onRefreshBackgrounds?: () => void;
}

export const AdminToolbar: React.FC<AdminToolbarProps> = ({
  photos,
  backgrounds = [],
  onRefreshPhotos,
  onRefreshBackgrounds,
}) => {
  const { user, isAdmin, logout } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const [isBgOpen, setIsBgOpen] = useState(false);

  if (!isAdmin) return null;

  return (
    <>
      {/* SIMPLE DARK ADMIN TOOLBAR (MAXIMUM Z-INDEX TO OVERLAY SCROLLBAR) */}
      <div className="fixed inset-x-0 top-0 z-[2147483647] w-full bg-[#1d2327] text-gray-300 shadow-md py-1.5 px-4 border-b border-gray-800 text-xs font-sans select-none">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-white font-semibold flex items-center gap-1.5">
              <span>📸</span> Photobooth
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-gray-400 text-[11px]">
              Howdy, <strong className="text-white font-medium">{user?.username || 'admin'}</strong>
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={() => setIsUploadOpen(true)}
              className="text-gray-300 hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-pink-400" />
              <span>{t('uploadMedia')}</span>
            </button>

            <button
              onClick={() => setIsSwapOpen(true)}
              className="text-gray-300 hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('reorderSwapMode')}</span>
            </button>

            <button
              onClick={() => setIsBgOpen(true)}
              className="text-gray-300 hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <Image className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('backgroundWallpapers')}</span>
            </button>

            {/* Quick Language Toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'vi' : 'en')}
              className="px-2 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-pink-400 font-bold border border-gray-700 transition cursor-pointer flex items-center gap-1 text-[10px]"
              title="Toggle Language"
            >
              <span>🌐</span>
              <span>{language === 'en' ? 'EN' : 'VI'}</span>
            </button>

            <a
              href="/admin"
              className="text-[#72aee6] hover:underline flex items-center gap-1 transition font-medium"
            >
              <span>Dashboard ↗</span>
            </a>

            <button
              onClick={logout}
              className="text-gray-400 hover:text-[#d63638] transition cursor-pointer hover:underline"
              title="Logout session"
            >
              <LogOut className="w-3.5 h-3.5 inline mr-0.5" />
              <span>{t('logOut')}</span>
            </button>
          </div>
        </div>
      </div>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={onRefreshPhotos}
      />

      <PositionSwapModal
        isOpen={isSwapOpen}
        photos={photos}
        onClose={() => setIsSwapOpen(false)}
        onSuccess={onRefreshPhotos}
      />

      <BackgroundManagerModal
        isOpen={isBgOpen}
        backgrounds={backgrounds}
        onClose={() => setIsBgOpen(false)}
        onSuccess={() => {
          if (onRefreshBackgrounds) onRefreshBackgrounds();
        }}
      />
    </>
  );
};
