'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

export interface BackgroundItem {
  id: string;
  name?: string;
  url: string;
  position: number;
}

const defaultBackgrounds: BackgroundItem[] = [
  { id: 'def-1', name: 'Wallpaper 1', url: '/png/fullSreenBackGround2.jpg', position: 1 },
  { id: 'def-2', name: 'Wallpaper 2', url: '/png/fullSreenBackGround1.jpg', position: 2 },
  { id: 'def-3', name: 'Pink Grid', url: '/png/PinkGridBackGround.jpg', position: 3 },
];

interface BackgroundSwitcherProps {
  currentBackground?: string;
  onSelectBackground: (bgUrl: string) => void;
  onBackgroundsLoaded?: (bgs: BackgroundItem[]) => void;
}

export const BackgroundSwitcher: React.FC<BackgroundSwitcherProps> = ({
  currentBackground,
  onSelectBackground,
  onBackgroundsLoaded,
}) => {
  const [backgrounds, setBackgrounds] = useState<BackgroundItem[]>(defaultBackgrounds);

  const fetchBackgrounds = useCallback(async () => {
    try {
      const { data } = await api.get('/backgrounds');
      if (Array.isArray(data) && data.length > 0) {
        setBackgrounds(data);
        if (onBackgroundsLoaded) {
          onBackgroundsLoaded(data);
        }
      }
    } catch {
      // Use defaults if backend offline
    }
  }, [onBackgroundsLoaded]);

  useEffect(() => {
    fetchBackgrounds();
  }, [fetchBackgrounds]);

  return (
    <div className="flex flex-col items-center my-3 w-full">
      <div className="flex flex-nowrap justify-center items-center gap-2 w-full">
        {backgrounds.map((bg) => {
          const isActive = currentBackground === bg.url;
          return (
            <button
              key={bg.id}
              type="button"
              onClick={() => onSelectBackground(bg.url)}
              className={`changeBackgroundButton flex-shrink-0 ${isActive ? 'active' : ''}`}
              style={{ backgroundImage: `url('${bg.url}')` }}
              title={bg.name || 'Change Background'}
              aria-label={bg.name || 'Change Background'}
              aria-pressed={isActive}
            />
          );
        })}
      </div>
      <span className="titleChangingBackground">Chọn hình nền</span>
    </div>
  );
};
