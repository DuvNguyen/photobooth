'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AdminToolbar } from '../components/AdminToolbar';
import { BackgroundSwitcher, BackgroundItem } from '../components/BackgroundSwitcher';
import { motion, AnimatePresence } from 'framer-motion';

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  import('react-grep');
}

interface PhotoItem {
  id: string;
  url: string;
  title?: string;
  mediaType: 'PHOTO' | 'BIG_PHOTO' | 'LANDSCAPE' | 'VIDEO';
  position: number;
}

// Initial photobooth photos from static assets
const defaultGridPhotos: PhotoItem[] = [
  { id: '1', url: '/png/photobooth1.JPG', mediaType: 'PHOTO', position: 1 },
  { id: '2', url: '/png/photobooth2.JPG', mediaType: 'PHOTO', position: 2 },
  { id: '3', url: '/png/photobooth3.png', mediaType: 'PHOTO', position: 3 },
  { id: '4', url: '/png/photobooth4.png', mediaType: 'PHOTO', position: 4 },
  { id: '5', url: '/png/photobooth8.JPG', mediaType: 'PHOTO', position: 5 },
  { id: '6', url: '/png/photobooth9.JPG', mediaType: 'PHOTO', position: 6 },
  { id: '7', url: '/png/photobooth10.JPG', mediaType: 'PHOTO', position: 7 },
  { id: '8', url: '/png/photobooth5.JPG', mediaType: 'PHOTO', position: 8 },
  { id: '9', url: '/png/photobooth15.JPG', mediaType: 'PHOTO', position: 9 },
  { id: '10', url: '/png/photobooth16.JPG', mediaType: 'PHOTO', position: 10 },
  { id: '11', url: '/png/photobooth18.JPG', mediaType: 'PHOTO', position: 11 },
  { id: '12', url: '/png/photobooth19.JPG', mediaType: 'PHOTO', position: 12 },
  { id: '13', url: '/png/photobooth22.JPG', mediaType: 'PHOTO', position: 13 },
  { id: '14', url: '/png/photobooth23.JPG', mediaType: 'PHOTO', position: 14 },
  { id: '15', url: '/png/photobooth24.JPG', mediaType: 'PHOTO', position: 15 },
  { id: '16', url: '/png/photobooth25.JPG', mediaType: 'PHOTO', position: 16 },
  { id: '17', url: '/png/photoboothSingle1.JPG', mediaType: 'PHOTO', position: 17 },
  { id: '18', url: '/png/photoboothSingle2.JPG', mediaType: 'PHOTO', position: 18 },
  { id: '19', url: '/png/photobooth27.JPG', mediaType: 'PHOTO', position: 19 },
  { id: '20', url: '/png/photobooth28.JPG', mediaType: 'PHOTO', position: 20 },
  { id: '21', url: '/png/photobooth30.JPG', mediaType: 'PHOTO', position: 21 },

  // Big spotlight photos
  { id: '22', url: '/png/photobooth6.JPG', mediaType: 'BIG_PHOTO', position: 22 },
  { id: '23', url: '/png/photobooth7.JPG', mediaType: 'BIG_PHOTO', position: 23 },
  { id: '24', url: '/png/photobooth11.JPG', mediaType: 'BIG_PHOTO', position: 24 },
  { id: '25', url: '/png/photobooth12.JPG', mediaType: 'BIG_PHOTO', position: 25 },
  { id: '26', url: '/png/photobooth13.JPG', mediaType: 'BIG_PHOTO', position: 26 },
  { id: '27', url: '/png/photobooth17.JPG', mediaType: 'BIG_PHOTO', position: 27 },
  { id: '28', url: '/png/photobooth20.JPG', mediaType: 'BIG_PHOTO', position: 28 },
  { id: '29', url: '/png/photobooth14.JPG', mediaType: 'LANDSCAPE', position: 29 },
  { id: '30', url: '/png/photobooth21.mp4', mediaType: 'VIDEO', position: 30 },
  { id: '31', url: '/png/photobooth26.JPG', mediaType: 'BIG_PHOTO', position: 31 },
  { id: '32', url: '/png/photobooth29.JPG', mediaType: 'BIG_PHOTO', position: 32 },
  { id: '33', url: '/png/photobooth31.JPG', mediaType: 'BIG_PHOTO', position: 33 },
];

const PHOTO_CACHE_KEY = 'photobooth_photos_cache';
const BG_CACHE_KEY = 'photobooth_backgrounds_cache';

// Delicate Light Pink Spinner Image Loader
function ImageWithSpinner({
  src,
  alt,
  className,
  onClick,
  style,
  loading = 'lazy',
}: {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setHasError(false);
    if (imgRef.current?.complete && imgRef.current?.naturalWidth !== 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {!loaded && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-pink-50/50 backdrop-blur-[2px] z-10 rounded-lg">
          <div className="pink-spinner" />
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        ref={imgRef}
        src={hasError ? '/png/photobooth6.JPG' : src}
        alt={alt}
        className={`${className || ''} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} select-none pointer-events-auto`}
        style={{ ...style, WebkitTouchCallout: 'none', userSelect: 'none' }}
        onClick={onClick}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setHasError(true);
          setLoaded(true);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        loading={loading}
      />
    </div>
  );
}

export default function PhotoboothPage() {
  const { isAdmin } = useAuth();

  const [photos, setPhotos] = useState<PhotoItem[]>(defaultGridPhotos);
  const [backgrounds, setBackgrounds] = useState<BackgroundItem[]>([]);
  const [bgUrl, setBgUrl] = useState('/png/fullSreenBackGround1.jpg');
  const [prevBgUrl, setPrevBgUrl] = useState('');
  const [bgOpacity, setBgOpacity] = useState(1);

  const changeBackground = useCallback((newUrl: string) => {
    if (!newUrl || newUrl === bgUrl) return;
    setPrevBgUrl(bgUrl);
    setBgUrl(newUrl);
    setBgOpacity(0);
    setTimeout(() => {
      setBgOpacity(1);
    }, 30);
  }, [bgUrl]);
  const [selectedModalUrl, setSelectedModalUrl] = useState<string | null>(null);
  const [photoToDeleteId, setPhotoToDeleteId] = useState<string | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');

  // Pagination states
  const [gridPage, setGridPage] = useState(1);
  const photosPerPage = 4; // 2 photos per row x 2 rows = 4 photos per page

  const [bigPage, setBigPage] = useState(1);
  const bigPerPage = 1;

  // Audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const fetchPhotos = useCallback(async () => {
    try {
      const { data } = await api.get('/photos');
      if (Array.isArray(data) && data.length > 0) {
        setPhotos(data);
        if (typeof window !== 'undefined') {
          localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(data));
        }
      }
    } catch {
      // Use cached/fallback photos if server not connected
    }
  }, []);

  const fetchBackgrounds = useCallback(async () => {
    try {
      const { data } = await api.get('/backgrounds');
      if (Array.isArray(data) && data.length > 0) {
        setBackgrounds(data);
        if (typeof window !== 'undefined') {
          localStorage.setItem(BG_CACHE_KEY, JSON.stringify(data));
        }
      }
    } catch {
      // Ignore background fetch error
    }
  }, []);

  // Hydrate from localStorage on client mount & fetch latest
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const cachedPhotos = localStorage.getItem(PHOTO_CACHE_KEY);
        if (cachedPhotos) {
          const parsed = JSON.parse(cachedPhotos);
          if (Array.isArray(parsed) && parsed.length > 0) setPhotos(parsed);
        }
        const cachedBg = localStorage.getItem(BG_CACHE_KEY);
        if (cachedBg) {
          const parsed = JSON.parse(cachedBg);
          if (Array.isArray(parsed) && parsed.length > 0) setBackgrounds(parsed);
        }
      } catch {}
    }
    fetchPhotos();
    fetchBackgrounds();
  }, [fetchPhotos, fetchBackgrounds]);

  useEffect(() => {
    document.body.style.backgroundImage = `url('${bgUrl}')`;
  }, [bgUrl]);

  // Handle ESC Key to Close Preview Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedModalUrl(null);
        setPhotoToDeleteId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Audio setup
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const min = Math.floor(secs / 60);
    const sec = Math.floor(secs % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const scrollToGallery = () => {
    document.getElementById('gallery-title')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePhoto = (id: string) => {
    setDeleteConfirmInput('');
    setPhotoToDeleteId(id);
  };

  const handleConfirmDeletePhoto = async () => {
    if (!photoToDeleteId || deleteConfirmInput.trim() !== 'I will delete this picture') return;
    const id = photoToDeleteId;
    try {
      await api.delete(`/photos/${id}`);
      fetchPhotos();
    } catch {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setPhotoToDeleteId(null);
      setDeleteConfirmInput('');
    }
  };

  const handleDownloadPhoto = async (url: string, filename?: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || `photobooth-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  // Filter photo groups
  const gridPhotos = photos.filter((p) => p.mediaType === 'PHOTO' || !p.mediaType);
  const bigPhotos = photos.filter((p) => p.mediaType === 'BIG_PHOTO' || p.mediaType === 'LANDSCAPE' || p.mediaType === 'VIDEO');

  // Pagination calculation
  const totalGridPages = Math.ceil(gridPhotos.length / photosPerPage) || 1;
  const currentGridPhotos = gridPhotos.slice((gridPage - 1) * photosPerPage, gridPage * photosPerPage);

  const totalBigPages = Math.ceil(bigPhotos.length / bigPerPage) || 1;
  const currentBigPhotos = bigPhotos.slice((bigPage - 1) * bigPerPage, bigPage * bigPerPage);

  // Preload adjacent spotlight images for instantaneous navigation
  useEffect(() => {
    if (bigPhotos.length > 0) {
      const nextIndex = bigPage % bigPhotos.length;
      const prevIndex = (bigPage - 2 + bigPhotos.length) % bigPhotos.length;
      [bigPhotos[nextIndex], bigPhotos[prevIndex]].forEach((photo) => {
        if (photo && photo.url && photo.mediaType !== 'VIDEO' && !photo.url.endsWith('.mp4')) {
          const img = new window.Image();
          img.src = photo.url;
        }
      });
    }
  }, [bigPage, bigPhotos]);

  // Accessible & Responsive Pagination Window Generator
  const getPaginationItems = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const neighbors = 1;
    const leftIndex = Math.max(currentPage - neighbors, 1);
    const rightIndex = Math.min(currentPage + neighbors, totalPages);

    const showLeftDots = leftIndex > 2;
    const showRightDots = rightIndex < totalPages - 1;

    if (!showLeftDots && showRightDots) {
      return [1, 2, 3, '...', totalPages];
    }

    if (showLeftDots && !showRightDots) {
      return [1, '...', totalPages - 2, totalPages - 1, totalPages];
    }

    if (showLeftDots && showRightDots) {
      return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
    }

    return Array.from({ length: totalPages }, (_, i) => i + 1);
  };

  // Pagination Renderer meeting all 6 UX & Accessibility Rules
  const renderPaginationButtons = (
    currentPage: number,
    totalPages: number,
    onPageChange: (page: number) => void,
    sectionId?: string
  ) => {
    if (totalPages <= 1) return null;

    const items = getPaginationItems(currentPage, totalPages);

    const handlePageClick = (page: number) => {
      onPageChange(page);
      if (sectionId) {
        const elem = document.getElementById(sectionId);
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    };

    return (
      <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5 my-2">
        <button
          onClick={() => handlePageClick(Math.max(currentPage - 1, 1))}
          disabled={currentPage === 1}
          className="pagination-btn flex items-center justify-center"
          aria-label="Previous page"
        >
          &lt;
        </button>

        {items.map((item, idx) =>
          typeof item === 'number' ? (
            <button
              key={idx}
              className={`pagination-btn flex items-center justify-center ${currentPage === item ? 'active' : ''}`}
              onClick={() => handlePageClick(item)}
              aria-current={currentPage === item ? 'page' : undefined}
              aria-label={`Page ${item}`}
            >
              {item}
            </button>
          ) : (
            <span key={idx} className="pagination-ellipsis" aria-hidden="true">
              ...
            </span>
          )
        )}

        <button
          onClick={() => handlePageClick(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="pagination-btn flex items-center justify-center"
          aria-label="Next page"
        >
          &gt;
        </button>
      </nav>
    );
  };

  return (
    <>
      {/* Magical Morphing & Dissolve Background Transition */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={bgUrl}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.75, ease: [0.4, 0, 0.2, 1] }}
          className="fixed inset-0 -z-50 pointer-events-none bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('${bgUrl}')` }}
        />
      </AnimatePresence>

      <AdminToolbar
        photos={photos}
        backgrounds={backgrounds}
        onRefreshPhotos={fetchPhotos}
        onRefreshBackgrounds={fetchBackgrounds}
      />

      {/* MOBILE TOP STACK (< 1024px) - EXACT MATCH FOR SCREENSHOT 2 */}
      <div className={`lg:hidden w-full max-w-[414px] mx-auto px-2 mb-6 text-center ${isAdmin ? 'pt-8' : ''}`}>
        <header>
          <h1 className="thank-you">Photobooth</h1>
        </header>

        <BackgroundSwitcher
          onSelectBackground={changeBackground}
          onBackgroundsLoaded={(bgs) => setBackgrounds(bgs)}
        />

        <div className="music-player my-4">
          <div className="track-info">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/png/cover.png" alt="Album Art" className="album-art" />
            <div className="track-details">
              <div className="track-name">Và Thế Giới Đã Mất Đi Một Người Cô Đơn</div>
              <div className="artist-name">Marzuz, Changg</div>
            </div>
          </div>

          <div className="time-control">
            <span id="current-time">{formatTime(currentTime)}</span>
            <input
              type="range"
              id="progress"
              value={currentTime}
              max={duration || 100}
              onChange={handleSeek}
            />
            <span id="duration">{formatTime(duration)}</span>
          </div>

          <div className="controls">
            <div className="ctrl-btn"><i className="fa-solid fa-shuffle"></i></div>
            <div className="ctrl-btn"><i className="fa-solid fa-backward-step"></i></div>
            <div className="play-btn" onClick={togglePlay}>
              <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'}`}></i>
            </div>
            <div className="ctrl-btn"><i className="fa-solid fa-forward-step"></i></div>
            <div className="ctrl-btn"><i className="fa-solid fa-repeat"></i></div>
          </div>
        </div>

        <div className="mb-4">
          <button id="scrollToGallery" className="button" onClick={scrollToGallery}>
            Xem Gallery 📸
          </button>
        </div>

        <section className="cute-images my-4">
          {['shin1', 'shin2', 'shin3', 'shin4', 'shin5', 'shin6', 'shin7', 'shin8', 'shin9', 'shin1', 'shin5', 'shin3', 'shin4', 'shin5', 'shin6', 'shin7', 'shin8', 'shin9'].map((shin, idx) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img key={idx} src={`/png/${shin}.png`} className="cute-image" alt={`shin-${idx}`} />
          ))}
        </section>
      </div>

      <div className={`desktop-layout relative ${isAdmin ? 'pt-8' : ''}`}>
        {/* Floating Random Shin-chan Stickers scattered like stars across the background */}
        <div className="hidden lg:block pointer-events-none">
          {[
            { img: 'shin1', top: '2%', left: '8%', rotate: '-22deg', size: '64px', delay: '0s' },
            { img: 'shin2', top: '6%', right: '14%', rotate: '18deg', size: '72px', delay: '0.6s' },
            { img: 'shin3', top: '14%', left: '22%', rotate: '-9deg', size: '58px', delay: '1.2s' },
            { img: 'shin4', top: '18%', right: '5%', rotate: '25deg', size: '76px', delay: '0.3s' },
            { img: 'shin5', top: '26%', left: '4%', rotate: '-14deg', size: '70px', delay: '1.8s' },
            { img: 'shin6', top: '32%', right: '24%', rotate: '12deg', size: '62px', delay: '0.9s' },
            { img: 'shin7', top: '39%', left: '18%', rotate: '-18deg', size: '80px', delay: '1.5s' },
            { img: 'shin8', top: '45%', right: '8%', rotate: '7deg', size: '66px', delay: '0.4s' },
            { img: 'shin9', top: '51%', left: '6%', rotate: '-25deg', size: '74px', delay: '1.1s' },
            { img: 'shin1', top: '57%', right: '18%', rotate: '16deg', size: '60px', delay: '2.1s' },
            { img: 'shin2', top: '64%', left: '26%', rotate: '-11deg', size: '78px', delay: '0.7s' },
            { img: 'shin3', top: '70%', right: '4%', rotate: '21deg', size: '65px', delay: '1.4s' },
            { img: 'shin4', top: '76%', left: '10%', rotate: '-16deg', size: '72px', delay: '0.2s' },
            { img: 'shin5', top: '82%', right: '12%', rotate: '9deg', size: '68px', delay: '1.7s' },
            { img: 'shin6', top: '88%', left: '20%', rotate: '-20deg', size: '76px', delay: '0.8s' },
            { img: 'shin7', top: '93%', right: '22%', rotate: '14deg', size: '62px', delay: '2.0s' },
            { img: 'shin8', top: '97%', left: '5%', rotate: '-8deg', size: '70px', delay: '1.3s' },
          ].map((item, idx) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={idx}
              src={`/png/${item.img}.png`}
              alt={`shin-float-${idx}`}
              className="floating-shin"
              style={{
                top: item.top,
                left: item.left,
                right: item.right,
                width: item.size,
                height: item.size,
                transform: `rotate(${item.rotate})`,
                animationDelay: item.delay,
              }}
            />
          ))}
        </div>

        {/* Left Sidebar on Desktop: Spotify Music Player (Draggable) */}
        <motion.aside
          drag
          dragMomentum={false}
          whileDrag={{ scale: 1.03, zIndex: 60 }}
          className="hidden lg:block desktop-sidebar active:cursor-grabbing"
        >
          <div className="music-player">
            <div className="track-info">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/png/cover.png" alt="Album Art" className="album-art" />
              <div className="track-details">
                <div className="track-name">Và Thế Giới Đã Mất Đi Một Người Cô Đơn</div>
                <div className="artist-name">Marzuz, Changg</div>
              </div>
            </div>

            <div className="time-control">
              <span id="current-time">{formatTime(currentTime)}</span>
              <input
                type="range"
                id="progress"
                value={currentTime}
                max={duration || 100}
                onChange={handleSeek}
              />
              <span id="duration">{formatTime(duration)}</span>
            </div>

            <div className="controls">
              <div className="ctrl-btn"><i className="fa-solid fa-shuffle"></i></div>
              <div className="ctrl-btn"><i className="fa-solid fa-backward-step"></i></div>
              <div className="play-btn" id="playPauseBtn" onClick={togglePlay}>
                <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'}`} id="playIcon"></i>
              </div>
              <div className="ctrl-btn"><i className="fa-solid fa-forward-step"></i></div>
              <div className="ctrl-btn"><i className="fa-solid fa-repeat"></i></div>
            </div>

            <audio ref={audioRef} id="song" src="/music.mp3" preload="metadata" suppressHydrationWarning />
          </div>

          <div className="lg:hidden">
            <button id="scrollToGallery" className="button" onClick={scrollToGallery}>
              Xem Gallery 📸
            </button>
          </div>
        </motion.aside>

        {/* Center Main Gallery Column on Desktop */}
        <main className="desktop-main">
          <h2 id="gallery-title" className="thank-you2">
            GALLERY
          </h2>

          {/* Auto-fill CSS Grid Photobooth Gallery */}
          <section id="gallery" className="gallery">
            {currentGridPhotos.map((photo) => (
              <div key={photo.id} className="photo show" style={{ position: 'relative' }}>
                <ImageWithSpinner
                  src={photo.url}
                  alt="photobooth"
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setSelectedModalUrl(photo.url)}
                  loading="lazy"
                />
                {isAdmin && (
                  <div style={{ position: 'absolute', top: '5px', right: '5px', display: 'flex', gap: '4px', zIndex: 20 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadPhoto(photo.url, `photobooth-${photo.id}.jpg`);
                      }}
                      style={{
                        background: '#3b82f6',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      }}
                      title="Admin Only: Download Photo"
                    >
                      ⬇️
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo.id);
                      }}
                      style={{
                        background: '#ff4d6d',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      }}
                      title="Delete Photo"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Grid Pagination Grouped */}
          <div className="pagination-container">
            <div id="pagination" style={{ textAlign: 'center' }}>
              {renderPaginationButtons(gridPage, totalGridPages, (page) => {
                setGridPage(page);
                scrollToGallery();
              })}
            </div>
          </div>

          {/* Single Big Spotlight Photos Gallery */}
          <section id="gallery1" className="gallery1">
            {currentBigPhotos.map((photo) => (
              <div key={photo.id} style={{ position: 'relative', width: '100%' }}>
                {photo.mediaType === 'VIDEO' || photo.url.endsWith('.mp4') ? (
                  <video
                    className="bigphoto"
                    autoPlay
                    muted
                    loop
                    playsInline
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <source src={photo.url} type="video/mp4" />
                  </video>
                ) : (
                  <ImageWithSpinner
                    key={photo.id}
                    src={photo.url}
                    className={`bigphoto ${photo.mediaType === 'LANDSCAPE' ? 'landscape' : ''}`}
                    alt="bigphoto"
                    onClick={() => setSelectedModalUrl(photo.url)}
                    loading="eager"
                  />
                )}

                {isAdmin && (
                  <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '6px', zIndex: 20 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadPhoto(photo.url, `spotlight-${photo.id}.jpg`);
                      }}
                      style={{
                        background: '#3b82f6',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      }}
                      title="Admin Only: Download Photo"
                    >
                      ⬇️
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo.id);
                      }}
                      style={{
                        background: '#ff4d6d',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      }}
                      title="Delete Photo"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Big Photo Pagination */}
          <div id="bigphoto-pagination" style={{ textAlign: 'center', marginTop: '20px', marginBottom: '20px' }}>
            {renderPaginationButtons(bigPage, totalBigPages, (page) => setBigPage(page))}
          </div>

          {/* Mobile Scroll To Top Button at Very Bottom of Page */}
          <div className="lg:hidden my-6 text-center">
            <button id="scrollToTop" onClick={scrollToTop}>
              Trở lại🚀
            </button>
          </div>
        </main>

        {/* Far Right Sidebar on Desktop: Banner + Background Switcher (Draggable) */}
        <motion.aside
          drag
          dragMomentum={false}
          whileDrag={{ scale: 1.03, zIndex: 60 }}
          className="hidden lg:flex desktop-right-sidebar active:cursor-grabbing"
        >
          <div className="widget-card">
            <header>
              <h1 className="thank-you">Photobooth</h1>
            </header>

            <BackgroundSwitcher
              onSelectBackground={changeBackground}
              onBackgroundsLoaded={(bgs) => setBackgrounds(bgs)}
            />
          </div>
        </motion.aside>
      </div>

      {/* Modal view with Guest Anti-Save Protection */}
      {selectedModalUrl && (
        <div id="imageModal" className="modal flex flex-col items-center justify-center gap-4" onClick={() => setSelectedModalUrl(null)}>
          <span className="close-modal" onClick={() => setSelectedModalUrl(null)}>&times;</span>
          
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="modal-content select-none pointer-events-auto"
            id="img01"
            src={selectedModalUrl}
            alt="Enlarged photobooth view"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
          />

          {isAdmin && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadPhoto(selectedModalUrl, `photobooth-preview-${Date.now()}.jpg`);
              }}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-xl transition flex items-center gap-2 text-sm z-50"
            >
              ⬇️ Tải Ảnh Gốc (Admin Only)
            </button>
          )}
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL WITH STRICT TEXT INPUT */}
      {photoToDeleteId && (
        <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-gray-200 text-center space-y-4 animate-scaleUp text-gray-900">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xl mx-auto">
              ⚠️
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Confirm Photo Deletion</h3>
              <p className="text-xs text-gray-600 mt-1">
                Are you sure you want to delete this photo from Photobooth?
              </p>
              <p className="text-[11px] text-rose-600 font-semibold mt-2">
                This action is permanent and purges files from Cloudinary CDN and Database.
              </p>

              <div className="mt-3 text-left">
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Type <span className="font-mono text-rose-600 font-bold select-all bg-rose-50 px-1 py-0.5 rounded border border-rose-200">I will delete this picture</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmInput}
                  onChange={(e) => setDeleteConfirmInput(e.target.value)}
                  placeholder="I will delete this picture"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-mono text-gray-900 bg-white"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setPhotoToDeleteId(null);
                  setDeleteConfirmInput('');
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeletePhoto}
                disabled={deleteConfirmInput.trim() !== 'I will delete this picture'}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow cursor-pointer transition duration-150"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="w-full text-center py-6 my-4 relative z-30">
        <p className="copyright"> copyright: <b>duvnguyen</b> © 2026</p>
      </footer>
    </>
  );
}
