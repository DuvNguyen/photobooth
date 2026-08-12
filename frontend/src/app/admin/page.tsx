'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, useTranslation } from '../../context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '../../lib/api';

interface PhotoItem {
  id: string;
  title?: string;
  url: string;
  mediaType: string;
  position: number;
  createdAt: string;
}

interface BackgroundItem {
  id: string;
  name?: string;
  url: string;
  position: number;
}

interface UploadProgressItem {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

type TabType = 'photos' | 'backgrounds' | 'reorder' | 'settings';

function AdminDashboardContent() {
  const { user, isAdmin, login, logout } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  // react-grep dev tool: hold Ctrl/Cmd to see component names + file:line
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    let cleanup: (() => void) | undefined;
    (async () => {
      const mod = await import('react-grep');
      mod.init();
      cleanup = mod.destroy;
    })();
    return () => cleanup?.();
  }, []);

  // Handle ESC Key to Close Lightbox Preview Modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewPhotoIndex(null);
        setShowUploadModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Active Tab synchronized with URL search params ?tab=...
  const tabFromUrl = (searchParams.get('tab') as TabType) || 'photos';
  const [activeTab, setActiveTab] = useState<TabType>(tabFromUrl);

  // Sync tab changes with URL
  const changeTab = (tab: TabType) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    router.replace(`/admin?${params.toString()}`);
  };

  // Mobile sidebar drawer state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Content Data states
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [backgrounds, setBackgrounds] = useState<BackgroundItem[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMediaType, setSelectedMediaType] = useState<'ALL' | 'PHOTO' | 'BIG_PHOTO' | 'LANDSCAPE' | 'VIDEO'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Selection & Bulk Actions
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());

  // Lightbox Preview Modal
  const [previewPhotoIndex, setPreviewPhotoIndex] = useState<number | null>(null);

  // Drag and Drop Swap & Motion Gap state
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [dragOverPhotoId, setDragOverPhotoId] = useState<string | null>(null);
  const [invalidDragOverId, setInvalidDragOverId] = useState<string | null>(null); // Invalid target feedback (different mediaType)
  const [activeDragId, setActiveDragId] = useState<string | null>(null); // Lifted card ID
  const [insertionGapIndex, setInsertionGapIndex] = useState<number | null>(null); // 800ms hold motion gap index
  const cancelZoneRef = useRef<HTMLDivElement | null>(null);
  const insertionGapIndexRef = useRef<number | null>(null);
  const gapTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hoverGapIdxRef = useRef<number | null>(null);
  const [pressingCardId, setPressingCardId] = useState<string | null>(null); // Pre-activation visual cue during hold
  const [tapReorderMode, setTapReorderMode] = useState<boolean>(false); // Accessible Tap-to-Swap Mode toggle
  const [tapSelectedId, setTapSelectedId] = useState<string | null>(null); // Selected photo in Tap Mode
  const [touchPos, setTouchPos] = useState<{ x: number; y: number } | null>(null); // Floating card position
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const autoScrollFrameRef = useRef<number | null>(null);
  const autoScrollSpeedRef = useRef<number>(0);
  const mainContentRef = useRef<HTMLElement | null>(null);

  // Performance-optimized DOM refs for 60fps touch drag & zero-rerender target highlight
  const floatingCardRef = useRef<HTMLDivElement | null>(null);
  const dragFrameRef = useRef<number | null>(null);
  const touchPosRef = useRef<{ x: number; y: number } | null>(null);
  const photosRef = useRef<PhotoItem[]>(photos);
  const draggedPhotoIdRef = useRef<string | null>(null);
  const dragOverCardElRef = useRef<HTMLElement | null>(null);
  const dragOverTargetIdRef = useRef<string | null>(null);

  const clearTargetHighlight = () => {
    if (dragOverCardElRef.current) {
      dragOverCardElRef.current.classList.remove('is-drag-over-target', 'is-invalid-drag-target');
      const overlay = dragOverCardElRef.current.querySelector('.invalid-target-overlay');
      if (overlay) overlay.classList.add('hidden');
      dragOverCardElRef.current = null;
    }
    dragOverTargetIdRef.current = null;
  };

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    draggedPhotoIdRef.current = draggedPhotoId;
  }, [draggedPhotoId]);

  // Manual Dropdown Swap state (in Reorder mode)
  const [swapId1, setSwapId1] = useState('');
  const [swapId2, setSwapId2] = useState('');
  const [swapping, setSwapping] = useState(false);

  // Unsaved Reorder Draft state
  const [hasUnsavedReorder, setHasUnsavedReorder] = useState(false);
  const [savingPositions, setSavingPositions] = useState(false);

  // Warn before unload if unsaved reorder changes exist (Part C7)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedReorder) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedReorder]);


  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMediaType, setUploadMediaType] = useState<'PHOTO' | 'BIG_PHOTO' | 'LANDSCAPE' | 'VIDEO'>('PHOTO');
  const [uploadQueue, setUploadQueue] = useState<UploadProgressItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // Background Upload state
  const [bgName, setBgName] = useState('');
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [uploadingBg, setUploadingBg] = useState(false);

  // Delete Safety Dialog state
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    isBulk?: boolean;
    item?: PhotoItem | BackgroundItem;
    targetType?: 'photo' | 'background';
  }>({ isOpen: false });
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

const PHOTO_CACHE_KEY = 'photobooth_photos_cache';
const BG_CACHE_KEY = 'photobooth_backgrounds_cache';

  // Fetch photos with PHOTO category grouping
  const fetchPhotos = useCallback(async () => {
    try {
      const { data } = await api.get('/photos');
      if (Array.isArray(data)) {
        const photoGroup = data.filter((p: any) => !p.mediaType || p.mediaType === 'PHOTO').sort((a: any, b: any) => a.position - b.position);
        const otherGroup = data.filter((p: any) => p.mediaType && p.mediaType !== 'PHOTO').sort((a: any, b: any) => a.position - b.position);
        const fullList = [...photoGroup, ...otherGroup];
        setPhotos(fullList);
        if (typeof window !== 'undefined') {
          localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(data));
        }
      }
    } catch (err) {
      console.error('Fetch photos failed', err);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  // Fetch backgrounds
  const fetchBackgrounds = useCallback(async () => {
    try {
      const { data } = await api.get('/backgrounds');
      if (Array.isArray(data)) {
        setBackgrounds(data);
        if (typeof window !== 'undefined') {
          localStorage.setItem(BG_CACHE_KEY, JSON.stringify(data));
        }
      }
    } catch (err) {
      console.error('Fetch backgrounds failed', err);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchPhotos();
      fetchBackgrounds();
    }
  }, [isAdmin, fetchPhotos, fetchBackgrounds]);

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setLoginError('Please enter username and password.');
      return;
    }
    setLoginLoading(true);
    setLoginError('');
    try {
      await login(username, password);
      showToast('Welcome back, Admin!');
    } catch (err: any) {
      setLoginError(err.response?.data?.message || 'Invalid credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Filtered Photos List
  const filteredPhotos = useMemo(() => {
    return photos.filter((item) => {
      const matchesType = selectedMediaType === 'ALL' || item.mediaType === selectedMediaType;
      const titleOrUrl = (item.title || item.url).toLowerCase();
      const matchesSearch = titleOrUrl.includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [photos, selectedMediaType, searchQuery]);

  // Counts per media type
  const typeCounts = useMemo(() => {
    const counts = { ALL: photos.length, PHOTO: 0, BIG_PHOTO: 0, LANDSCAPE: 0, VIDEO: 0 };
    photos.forEach((p) => {
      if (p.mediaType in counts) {
        counts[p.mediaType as keyof typeof counts]++;
      }
    });
    return counts;
  }, [photos]);

  // Bulk Selection Toggles
  const toggleSelectPhoto = (id: string) => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedPhotoIds.size === filteredPhotos.length) {
      setSelectedPhotoIds(new Set());
    } else {
      setSelectedPhotoIds(new Set(filteredPhotos.map((p) => p.id)));
    }
  };

  // Auto-scroll loop when dragging near top/bottom screen edges with quadratic curve (Part C4)
  const stopAutoScroll = () => {
    if (autoScrollFrameRef.current !== null) {
      cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }
    autoScrollSpeedRef.current = 0;
  };

  const startAutoScrollIfNeeded = (clientY: number) => {
    const mainEl = mainContentRef.current;
    let topBoundary = 110;
    let bottomBoundary = window.innerHeight - 110;

    if (mainEl) {
      const rect = mainEl.getBoundingClientRect();
      topBoundary = rect.top + 100;
      bottomBoundary = rect.bottom - 100;
    }

    const maxSpeed = 20;

    let speed = 0;
    if (clientY < topBoundary) {
      // Near top edge -> scroll up with quadratic easing curve
      const intensity = Math.min(1, Math.max(0, (topBoundary - clientY) / 100));
      const eased = Math.pow(intensity, 2);
      speed = -Math.ceil(eased * maxSpeed);
    } else if (clientY > bottomBoundary) {
      // Near bottom edge -> scroll down with quadratic easing curve
      const intensity = Math.min(1, Math.max(0, (clientY - bottomBoundary) / 100));
      const eased = Math.pow(intensity, 2);
      speed = Math.ceil(eased * maxSpeed);
    }

    autoScrollSpeedRef.current = speed;

    if (speed !== 0 && autoScrollFrameRef.current === null) {
      const scrollLoop = () => {
        if (autoScrollSpeedRef.current !== 0) {
          if (mainContentRef.current) {
            mainContentRef.current.scrollTop += autoScrollSpeedRef.current;
          }
          window.scrollBy(0, autoScrollSpeedRef.current);
          autoScrollFrameRef.current = requestAnimationFrame(scrollLoop);
        } else {
          stopAutoScroll();
        }
      };
      autoScrollFrameRef.current = requestAnimationFrame(scrollLoop);
    } else if (speed === 0) {
      stopAutoScroll();
    }
  };

  const resetDragState = useCallback(() => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
    touchTimerRef.current = null;
    gapTimerRef.current = null;
    hoverGapIdxRef.current = null;
    insertionGapIndexRef.current = null;
    if (cancelZoneRef.current) cancelZoneRef.current.classList.remove('is-cancel-hover');

    setDraggedPhotoId(null);
    setActiveDragId(null);
    setDragOverPhotoId(null);
    setInvalidDragOverId(null);
    setInsertionGapIndex(null);
    setPressingCardId(null);
    setTouchPos(null);
    touchPosRef.current = null;
    touchStartPosRef.current = null;
    clearTargetHighlight();
    stopAutoScroll();
  }, []);

  // Window non-passive touchmove event listener during active drag mode (Part A1 & B1/B2/B4)
  useEffect(() => {
    if (!activeDragId) return;

    const handleWindowTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;

      touchPosRef.current = { x: touch.clientX, y: touch.clientY };

      if (dragFrameRef.current === null) {
        dragFrameRef.current = requestAnimationFrame(() => {
          dragFrameRef.current = null;
          const pos = touchPosRef.current;
          if (!pos) return;

          // Direct DOM transform update on floating card (GPU accelerated & zero React re-renders)
          if (floatingCardRef.current) {
            floatingCardRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) scale(0.85) rotate(-3deg)`;
          }

          // Eased auto scroll
          startAutoScrollIfNeeded(pos.y);

          // Target detection via elementFromPoint with direct DOM class highlight (zero React re-renders)
          const element = document.elementFromPoint(pos.x, pos.y);
          const isCancel = Boolean(element?.closest('[data-cancel-zone="true"]') || pos.y < 80);

          if (isCancel) {
            if (cancelZoneRef.current) cancelZoneRef.current.classList.add('is-cancel-hover');
            clearTargetHighlight();
            if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
            if (insertionGapIndexRef.current !== null) {
              insertionGapIndexRef.current = null;
              setInsertionGapIndex(null);
            }
            return;
          } else {
            if (cancelZoneRef.current) cancelZoneRef.current.classList.remove('is-cancel-hover');
          }

          const cardEl = element?.closest('[data-photo-id]') as HTMLElement;
          if (cardEl) {
            const targetId = cardEl.getAttribute('data-photo-id');
            const sourceItem = photosRef.current.find((p) => p.id === draggedPhotoIdRef.current);
            const targetItem = photosRef.current.find((p) => p.id === targetId);

            if (targetId && targetId !== draggedPhotoIdRef.current && sourceItem && targetItem) {
              if (targetId !== dragOverTargetIdRef.current) {
                clearTargetHighlight();
                dragOverCardElRef.current = cardEl;
                dragOverTargetIdRef.current = targetId;

                const isPhotoCategory = (type?: string) => !type || type === 'PHOTO';
                const isSameSwapCategory = (type1?: string, type2?: string) => isPhotoCategory(type1) === isPhotoCategory(type2);

                if (isSameSwapCategory(sourceItem.mediaType, targetItem.mediaType)) {
                  cardEl.classList.add('is-drag-over-target');

                  // Detect 800ms Hold Gap Motion Trigger
                  const targetIdx = photosRef.current.findIndex((p) => p.id === targetId);
                  if (hoverGapIdxRef.current !== targetIdx) {
                    hoverGapIdxRef.current = targetIdx;
                    if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
                    gapTimerRef.current = setTimeout(() => {
                      insertionGapIndexRef.current = targetIdx;
                      setInsertionGapIndex(targetIdx);
                      if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
                    }, 800);
                  }
                } else {
                  cardEl.classList.add('is-invalid-drag-target');
                  const overlay = cardEl.querySelector('.invalid-target-overlay');
                  if (overlay) overlay.classList.remove('hidden');
                }
              }
            } else {
              clearTargetHighlight();
            }
          } else {
            clearTargetHighlight();
          }
        });
      }
    };

    window.addEventListener('touchmove', handleWindowTouchMove, { passive: false });
    return () => {
      window.removeEventListener('touchmove', handleWindowTouchMove);
      clearTargetHighlight();
      if (dragFrameRef.current !== null) {
        cancelAnimationFrame(dragFrameRef.current);
        dragFrameRef.current = null;
      }
    };
  }, [activeDragId]);

  // Drag and Drop Staging Swap
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedPhotoId(id);
    setActiveDragId(id);
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    const sourceItem = photos.find((p) => p.id === draggedPhotoId);
    const targetItem = photos.find((p) => p.id === id);

    if (id !== draggedPhotoId && sourceItem && targetItem) {
      const isPhotoCategory = (type?: string) => !type || type === 'PHOTO';
      const isSameSwapCategory = (type1?: string, type2?: string) => isPhotoCategory(type1) === isPhotoCategory(type2);

      if (isSameSwapCategory(sourceItem.mediaType, targetItem.mediaType)) {
        setDragOverPhotoId(id);
        setInvalidDragOverId(null);

        // Detect 800ms Hold Gap Motion Trigger
        const targetIdx = photos.findIndex((p) => p.id === id);
        if (hoverGapIdxRef.current !== targetIdx) {
          hoverGapIdxRef.current = targetIdx;
          if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
          gapTimerRef.current = setTimeout(() => {
            setInsertionGapIndex(targetIdx);
            if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
          }, 800);
        }
      } else {
        setDragOverPhotoId(null);
        setInvalidDragOverId(id);
        if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
        setInsertionGapIndex(null);
        hoverGapIdxRef.current = null;
      }
    } else {
      setDragOverPhotoId(null);
      setInvalidDragOverId(null);
    }
    startAutoScrollIfNeeded(e.clientY);
  };

  const executeGapInsert = (sourceId: string, insertIdx: number) => {
    setPhotos((prev) => {
      const sourceIdx = prev.findIndex((p) => p.id === sourceId);
      if (sourceIdx === -1) return prev;
      const updated = [...prev];
      const [removed] = updated.splice(sourceIdx, 1);
      const targetIdx = sourceIdx < insertIdx ? insertIdx - 1 : insertIdx;
      updated.splice(targetIdx, 0, removed);
      return updated.map((item, index) => ({
        ...item,
        position: index + 1,
      }));
    });

    setHasUnsavedReorder(true);
    showToast('✨ Opened gap & inserted photo into position! Click "Save Positions" to apply.');
  };

  const executeSwap = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;

    const sourceItem = photos.find((p) => p.id === sourceId);
    const targetItem = photos.find((p) => p.id === targetId);

    if (!sourceItem || !targetItem) return;

    const isPhotoCategory = (type?: string) => !type || type === 'PHOTO';
    const isSameSwapCategory = (type1?: string, type2?: string) => isPhotoCategory(type1) === isPhotoCategory(type2);

    if (!isSameSwapCategory(sourceItem.mediaType, targetItem.mediaType)) {
      const categoryLabel = isPhotoCategory(sourceItem.mediaType) ? 'Grid Photo' : 'Others (Big/Landscape/Video)';
      showToast(`⚠️ Cannot swap: ${categoryLabel} items can only swap with items of the same category.`);
      return;
    }

    setPhotos((prev) => {
      const idx1 = prev.findIndex((p) => p.id === sourceId);
      const idx2 = prev.findIndex((p) => p.id === targetId);
      if (idx1 === -1 || idx2 === -1) return prev;
      const updated = [...prev];
      const tempPos = updated[idx1].position;
      updated[idx1] = { ...updated[idx1], position: updated[idx2].position };
      updated[idx2] = { ...updated[idx2], position: tempPos };
      return updated.sort((a, b) => a.position - b.position);
    });

    // Debounce unsaved-changes toast (Part C6)
    if (!hasUnsavedReorder) {
      setHasUnsavedReorder(true);
      showToast('Positions changed locally. Click "Save Positions" to apply!');
    } else {
      setHasUnsavedReorder(true);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();

    const isCancel = Boolean(cancelZoneRef.current?.classList.contains('is-cancel-hover'));
    if (isCancel) {
      resetDragState();
      showToast('❌ Cancelled drag operation');
      return;
    }

    const sourceId = draggedPhotoId || e.dataTransfer.getData('text/plain');

    if (insertionGapIndex !== null && sourceId) {
      executeGapInsert(sourceId, insertionGapIndex);
    } else if (sourceId && targetId) {
      executeSwap(sourceId, targetId);
    }

    resetDragState();

    if (navigator.vibrate) {
      navigator.vibrate(20);
    }
  };

  // Touch Event Handlers for Mobile Press-and-Hold Drag & Drop
  const handleTouchStart = (e: React.TouchEvent, id: string) => {
    if (tapReorderMode) return; // Handled via card click in Tap Mode

    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    const touch = e.touches[0];
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    setPressingCardId(id); // Pre-activation visual cue (Part C2)

    // Wait 180ms press-and-hold before activating drag mode (Part C1)
    touchTimerRef.current = setTimeout(() => {
      setPressingCardId(null);
      setDraggedPhotoId(id);
      setActiveDragId(id);
      touchPosRef.current = { x: touch.clientX, y: touch.clientY };

      if (floatingCardRef.current) {
        floatingCardRef.current.style.transform = `translate3d(${touch.clientX}px, ${touch.clientY}px, 0) scale(0.85) rotate(-3deg)`;
      }

      if (navigator.vibrate) {
        navigator.vibrate(40);
      }
    }, 180);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];

    // If drag mode hasn't been activated yet, check if user scrolled
    if (!activeDragId) {
      if (touchStartPosRef.current) {
        const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
        const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
        // If moved more than 8px before timer fires, cancel long press (let page scroll naturally) (Part A5)
        if (dx > 8 || dy > 8) {
          if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
          setPressingCardId(null);
        }
      }
      return;
    }

    if (e.cancelable) e.preventDefault();
  };

  const handleTouchEnd = () => {
    const isCancel = Boolean(cancelZoneRef.current?.classList.contains('is-cancel-hover'));
    if (isCancel) {
      resetDragState();
      showToast('❌ Cancelled drag operation');
      return;
    }

    const sourceId = draggedPhotoId;
    const targetId = dragOverTargetIdRef.current;

    if (insertionGapIndex !== null && sourceId) {
      executeGapInsert(sourceId, insertionGapIndex);
      if (navigator.vibrate) navigator.vibrate(30);
    } else if (sourceId && targetId) {
      executeSwap(sourceId, targetId);
      if (navigator.vibrate) navigator.vibrate(20);
    }

    resetDragState();
  };

  // Card click handler for Accessible Tap-to-Swap Mode (Part C5)
  const handleCardClickInTapMode = (id: string) => {
    if (!tapReorderMode) return;

    if (!tapSelectedId) {
      setTapSelectedId(id);
    } else if (tapSelectedId === id) {
      setTapSelectedId(null); // Deselect on second tap of same photo
    } else {
      executeSwap(tapSelectedId, id);
      if (navigator.vibrate) {
        navigator.vibrate(20);
      }
      setTapSelectedId(null);
    }
  };

  // Manual Dropdown Swap Handler (Staging)
  const handleManualSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!swapId1 || !swapId2 || swapId1 === swapId2) {
      showToast('Please select two distinct items to swap.');
      return;
    }

    setPhotos((prev) => {
      const idx1 = prev.findIndex((p) => p.id === swapId1);
      const idx2 = prev.findIndex((p) => p.id === swapId2);
      if (idx1 === -1 || idx2 === -1) return prev;
      const updated = [...prev];
      const tempPos = updated[idx1].position;
      updated[idx1] = { ...updated[idx1], position: updated[idx2].position };
      updated[idx2] = { ...updated[idx2], position: tempPos };
      return updated.sort((a, b) => a.position - b.position);
    });

    setSwapId1('');
    setSwapId2('');
    setHasUnsavedReorder(true);
    showToast('Swapped locally. Click "Save Positions" to apply!');
  };

  // Save Positions permanently to Backend DB
  const handleSavePositions = async () => {
    setSavingPositions(true);
    try {
      const items = photos.map((p, idx) => ({
        id: p.id,
        position: idx + 1,
      }));
      await api.patch('/photos/reorder', { items });
      showToast('Saved new positions to database!');
      setHasUnsavedReorder(false);
      fetchPhotos();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save positions.');
    } finally {
      setSavingPositions(false);
    }
  };

  // Cancel / Reset Reorder
  const handleCancelReorder = () => {
    fetchPhotos();
    setHasUnsavedReorder(false);
    showToast('Reverted positions to saved state.');
  };

  // Download Action
  const handleDownloadMedia = async (url: string, filename?: string) => {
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
      showToast('Download started!');
    } catch {
      window.open(url, '_blank');
    }
  };

  // Delete Action Confirm Trigger
  const triggerDelete = (item: PhotoItem | BackgroundItem, targetType: 'photo' | 'background') => {
    setDeleteConfirmInput('');
    setDeleteDialog({ isOpen: true, isBulk: false, item, targetType });
  };

  const triggerBulkDelete = () => {
    setDeleteConfirmInput('');
    setDeleteDialog({ isOpen: true, isBulk: true, targetType: 'photo' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog.isOpen) return;
    if (deleteConfirmInput.trim() !== 'I will delete this picture') return;

    if (deleteDialog.isBulk) {
      const idsToDelete = Array.from(selectedPhotoIds);
      let successCount = 0;
      for (const id of idsToDelete) {
        try {
          await api.delete(`/photos/${id}`);
          successCount++;
        } catch (err) {
          console.error(`Failed deleting ${id}`, err);
        }
      }
      setSelectedPhotoIds(new Set());
      showToast(`Deleted ${successCount} media items.`);
      fetchPhotos();
    } else if (deleteDialog.item) {
      if (deleteDialog.targetType === 'background') {
        try {
          await api.delete(`/backgrounds/${deleteDialog.item.id}`);
          showToast('Background wallpaper deleted.');
          fetchBackgrounds();
        } catch {
          showToast('Failed to delete background.');
        }
      } else {
        try {
          await api.delete(`/photos/${deleteDialog.item.id}`);
          showToast('Media item deleted.');
          fetchPhotos();
        } catch {
          showToast('Failed to delete media item.');
        }
      }
    }

    setDeleteDialog({ isOpen: false });
    setDeleteConfirmInput('');
    if (previewPhotoIndex !== null) setPreviewPhotoIndex(null);
  };

  // File Dropzone & Upload Queue Execution
  const handleFilesAdded = (filesList: FileList | File[]) => {
    const newFiles = Array.from(filesList);
    const queueItems: UploadProgressItem[] = newFiles.map((file) => ({
      file,
      progress: 0,
      status: 'pending',
    }));
    setUploadQueue((prev) => [...prev, ...queueItems]);
  };

  const processUploadQueue = async () => {
    if (uploadQueue.length === 0 || isUploading) return;
    setIsUploading(true);

    let successCount = 0;

    for (let i = 0; i < uploadQueue.length; i++) {
      const item = uploadQueue[i];
      if (item.status === 'success') continue;

      setUploadQueue((prev) =>
        prev.map((q, idx) => (idx === i ? { ...q, status: 'uploading', progress: 15 } : q))
      );

      const formData = new FormData();
      formData.append('file', item.file);
      formData.append('title', item.file.name.replace(/\.[^/.]+$/, ''));
      formData.append('mediaType', uploadMediaType);

      try {
        await api.post('/photos/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setUploadQueue((prev) =>
              prev.map((q, idx) => (idx === i ? { ...q, progress: percent } : q))
            );
          },
        });
        setUploadQueue((prev) =>
          prev.map((q, idx) => (idx === i ? { ...q, status: 'success', progress: 100 } : q))
        );
        successCount++;
      } catch (err: any) {
        setUploadQueue((prev) =>
          prev.map((q, idx) =>
            idx === i
              ? {
                  ...q,
                  status: 'error',
                  progress: 0,
                  error: err.response?.data?.message || 'Upload failed',
                }
              : q
          )
        );
      }
    }

    setIsUploading(false);
    if (successCount > 0) {
      showToast(`Uploaded ${successCount} file(s) to Cloudinary photobooth-online!`);
      fetchPhotos();
    }
  };

  // Background Upload
  const handleUploadBgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bgFile) return;

    setUploadingBg(true);
    const formData = new FormData();
    formData.append('file', bgFile);
    if (bgName) formData.append('name', bgName);

    try {
      await api.post('/backgrounds/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Background wallpaper uploaded successfully!');
      setBgName('');
      setBgFile(null);
      fetchBackgrounds();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to upload background.');
    } finally {
      setUploadingBg(false);
    }
  };



  // Badge Color Mapper
  const getBadgeStyle = (type: string) => {
    switch (type) {
      case 'PHOTO':
        return 'bg-sky-100 text-sky-700 border-sky-300';
      case 'BIG_PHOTO':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      case 'LANDSCAPE':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300';
      case 'VIDEO':
        return 'bg-amber-100 text-amber-700 border-amber-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  // 1. LOGIN SCREEN (If not authenticated)
  if (!isAdmin) {
    return (
      <div className="fixed inset-0 w-full h-full bg-[#f0f0f1] font-sans flex items-center justify-center p-4 z-[99999] overflow-auto">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="inline-block bg-gradient-to-r from-pink-500 via-rose-400 to-pink-600 p-3 rounded-2xl shadow-lg mb-3">
              <span className="text-2xl">📸</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#1d2327] tracking-tight">
              Photobooth Admin
            </h1>
            <p className="text-xs text-[#50575e] mt-1 font-mono">
              Content Management System
            </p>
          </div>

          <div className="bg-white border border-[#c3c4c7] rounded-xl shadow-md p-6">
            {loginError && (
              <div className="bg-[#fcf0f2] border-l-4 border-[#d63638] text-[#d63638] text-xs p-3 rounded-r mb-4">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1d2327] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#8c8f94] rounded-lg focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1] bg-white text-[#2c3338]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1d2327] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#8c8f94] rounded-lg focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1] bg-white text-[#2c3338]"
                  required
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-semibold text-sm rounded-lg shadow transition disabled:opacity-50 cursor-pointer"
                >
                  {loginLoading ? 'Logging in...' : 'Log In'}
                </button>
              </div>
            </form>
          </div>

          <div className="mt-4 text-center">
            <button
              onClick={() => router.push('/')}
              className="text-xs text-[#2271b1] hover:underline cursor-pointer"
            >
              ← Back to Main Photobooth
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Navigation Link Item helper
  const renderNavItem = (tabKey: TabType, label: string, icon: string, count?: number) => {
    const isActive = activeTab === tabKey;
    return (
      <button
        onClick={() => changeTab(tabKey)}
        className={`w-full text-left px-5 py-3.5 text-sm md:text-xs font-semibold cursor-pointer border-l-4 transition flex items-center justify-between group touch-manipulation ${
          isActive
            ? 'bg-[#2271b1] text-white border-white'
            : 'hover:bg-gray-800 text-gray-300 border-transparent hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3">
          <span className="text-lg md:text-base group-hover:scale-110 transition duration-150">{icon}</span>
          <span>{label}</span>
        </span>
        {count !== undefined && (
          <span
            className={`px-2.5 py-1 rounded-full text-xs md:text-[10px] font-mono ${
              isActive ? 'bg-white/20 text-white font-bold' : 'bg-gray-800 text-gray-400 group-hover:bg-gray-700'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  // 2. DASHBOARD MAIN PAGE (LOGGED IN)
  return (
    <div className="fixed inset-0 w-full h-full bg-[#f6f7f7] font-sans text-[#2c3338] flex flex-col z-[99999] overflow-hidden">
      {/* Toast Notification Popup */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[100000] bg-slate-900 text-white text-xs px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center gap-2 animate-bounce">
          <span>✨ {toastMessage}</span>
        </div>
      )}

      {/* MOBILE BURGER NAVBAR (< 768px) */}
      <div className="md:hidden bg-[#1d2327] text-white px-4 py-3 border-b border-gray-800 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="p-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 active:bg-gray-900 text-white cursor-pointer flex items-center justify-center text-xl border border-gray-700 touch-manipulation"
            aria-label="Open Navigation Menu"
          >
            ☰
          </button>
          <span className="font-bold text-sm flex items-center gap-2">
            <span>⚙️</span> Dashboard
          </span>
        </div>
        <span className="text-[11px] font-mono text-pink-400 bg-pink-950/60 border border-pink-800/60 px-2 py-0.5 rounded-full font-bold uppercase">
          {activeTab}
        </span>
      </div>

      {/* Main Admin Body Container */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* DESKTOP SIDEBAR NAVIGATION (FIXED 240px WIDTH) */}
        <aside className="w-60 bg-[#1d2327] text-gray-300 text-sm flex-col shrink-0 border-r border-gray-800 hidden md:flex min-h-[calc(100vh-3rem)]">
          <div className="p-3 text-[10px] uppercase tracking-wider text-gray-400 font-bold border-b border-gray-800">
            {t('contentManagement')}
          </div>
          <nav className="py-2 space-y-0.5">
            {renderNavItem('photos', t('mediaLibrary'), '📸', photos.length)}
            {renderNavItem('backgrounds', t('backgroundWallpapers'), '🖼️', backgrounds.length)}
            {renderNavItem('reorder', t('reorderSwapMode'), '🔄', photos.length)}
          </nav>

          <div className="p-3 text-[10px] uppercase tracking-wider text-gray-400 font-bold border-b border-t border-gray-800 mt-2">
            {t('systemUtilities')}
          </div>
          <nav className="py-2 space-y-0.5">
            {renderNavItem('settings', t('settingsSession'), '⚙️')}
          </nav>

          {/* BOTTOM: Visit Site + Log Out section */}
          <div className="mt-auto border-t border-gray-800">
            <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-gray-400 font-bold">
              {t('siteSession')}
            </div>
            <nav className="py-1 space-y-0.5">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer"
              >
                <span className="text-base">🏠</span>
                <span>{t('visitSite')}</span>
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer"
              >
                <span className="text-base">↪</span>
                <span>{t('logOut')}</span>
              </a>
            </nav>
          </div>
        </aside>

        {/* MOBILE SIDEBAR DRAWER OVERLAY (< 768px) */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            {/* Backdrop Overlay */}
            <div
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            ></div>

            {/* Slide-out Drawer */}
            <div className="relative w-64 bg-[#1d2327] text-gray-300 flex flex-col h-full z-50 shadow-2xl animate-slideRight">
              <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                <span className="font-bold text-white text-sm">Navigation Menu</span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-2 text-gray-400 hover:text-white text-base rounded-lg hover:bg-gray-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 text-[10px] uppercase tracking-wider text-gray-400 font-bold border-b border-gray-800">
                {t('contentManagement')}
              </div>
              <nav className="py-2 space-y-1">
                {renderNavItem('photos', t('mediaLibrary'), '📸', photos.length)}
                {renderNavItem('backgrounds', t('backgroundWallpapers'), '🖼️', backgrounds.length)}
                {renderNavItem('reorder', t('reorderSwapMode'), '🔄', photos.length)}
              </nav>

              <div className="p-3 text-[10px] uppercase tracking-wider text-gray-400 font-bold border-b border-t border-gray-800 mt-2">
                {t('systemUtilities')}
              </div>
              <nav className="py-2 space-y-1">
                {renderNavItem('settings', t('settingsSession'), '⚙️')}
              </nav>

              <div className="mt-auto border-t border-gray-800">
                <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                  Site & Session
                </div>
                <nav className="py-1 space-y-1">
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center gap-3 px-5 py-3 text-sm font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer touch-manipulation"
                  >
                    <span className="text-lg">🏠</span>
                    <span>{t('visitSite')}</span>
                  </a>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      logout();
                    }}
                    className="w-full flex items-center gap-3 px-5 py-3 text-sm font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer touch-manipulation"
                  >
                    <span className="text-lg">↪</span>
                    <span>{t('logOut')}</span>
                  </a>
                </nav>
              </div>
            </div>
          </div>
        )}

        {/* RIGHT WORKSPACE DISPLAY AREA */}
        <main ref={mainContentRef} className="flex-1 p-6 overflow-y-auto max-h-[calc(100vh-3rem)]">
          {/* TAB 1: MEDIA LIBRARY */}
          {activeTab === 'photos' && (
            <div className="space-y-4">
              {/* Subpage Breadcrumb Indicator */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                <span>Dashboard</span>
                <span>/</span>
                <span className="text-[#2271b1] font-bold">{t('mediaLibraryTitle')}</span>
              </div>

              {/* Header Bar & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#c3c4c7]">
                <div>
                  <h1 className="text-xl font-bold text-[#1d2327]">{t('mediaLibraryTitle')}</h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t('mediaLibrarySub')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>⬆️</span> {t('uploadMedia')}
                  </button>
                </div>
              </div>
              {/* Unsaved Reorder Action Bar */}
              {hasUnsavedReorder && (
                <div className="bg-[#fff8e5] border-2 border-amber-400 p-3 rounded-xl shadow-md flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <span className="text-base">⚠️</span>
                    <span>{t('unsavedReorderWarning')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCancelReorder}
                      disabled={savingPositions}
                      className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-lg transition cursor-pointer"
                    >
                      ↺ {t('reset')}
                    </button>
                    <button
                      onClick={handleSavePositions}
                      disabled={savingPositions}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <span>💾</span>
                      <span>{savingPositions ? 'Saving...' : t('savePositions')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Filter Chips & Search & View Toggle Toolbar */}
              <div className="bg-white border border-[#c3c4c7] p-3 rounded-lg shadow-sm flex flex-wrap items-center justify-between gap-3">
                {/* Type Filter Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['ALL', 'PHOTO', 'BIG_PHOTO', 'LANDSCAPE', 'VIDEO'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedMediaType(type)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer border transition flex items-center gap-1 ${
                        selectedMediaType === type
                          ? 'bg-[#2271b1] text-white border-[#2271b1] shadow-sm'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <span>
                        {type === 'ALL' && '🌐'}
                        {type === 'PHOTO' && '📷'}
                        {type === 'BIG_PHOTO' && '🌟'}
                        {type === 'LANDSCAPE' && '🏞️'}
                        {type === 'VIDEO' && '🎬'}
                      </span>
                      <span>{type === 'ALL' ? t('allMediaTypes') : type.replace('_', ' ')}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          selectedMediaType === type ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {typeCounts[type]}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Search Box & Grid/List View Switcher */}
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-64">
                    <input
                      type="text"
                      placeholder={t('searchPlaceholder')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#8c8f94] rounded-md focus:outline-none focus:border-[#2271b1] bg-white"
                    />
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                      🔍
                    </span>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="flex items-center border border-[#8c8f94] rounded-md overflow-hidden bg-white">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`px-2.5 py-1.5 text-xs cursor-pointer ${
                        viewMode === 'grid' ? 'bg-[#2271b1] text-white font-bold' : 'text-gray-600 hover:bg-gray-100'
                      }`}
                      title="Grid View (Default)"
                    >
                      ▦ Grid
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`px-2.5 py-1.5 text-xs cursor-pointer ${
                        viewMode === 'list' ? 'bg-[#2271b1] text-white font-bold' : 'text-gray-600 hover:bg-gray-100'
                      }`}
                      title="Compact List View"
                    >
                      ☰ List
                    </button>
                  </div>
                </div>
              </div>

              {/* Bulk Selection Bar */}
              {selectedPhotoIds.size > 0 && (
                <div className="bg-pink-50 border border-pink-200 px-4 py-2.5 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs animate-fadeIn">
                  <span className="font-semibold text-pink-900">
                    {t('itemsSelected').replace('mục', selectedPhotoIds.size.toString()).replace('item(s)', selectedPhotoIds.size.toString())} (<strong>{selectedPhotoIds.size}</strong>)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleSelectAll}
                      className="text-gray-600 hover:underline cursor-pointer"
                    >
                      {selectedPhotoIds.size === filteredPhotos.length ? t('deselectAll') : t('selectAll')}
                    </button>
                    <button
                      onClick={triggerBulkDelete}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded shadow-sm cursor-pointer"
                    >
                      🗑️ {t('deleteSelected')} ({selectedPhotoIds.size})
                    </button>
                  </div>
                </div>
              )}

              {/* Loading Skeleton */}
              {initialLoading && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-white border border-gray-200 rounded-lg p-2 space-y-2 animate-pulse"
                    >
                      <div className="w-full h-36 bg-gray-200 rounded-md"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty State */}
              {!initialLoading && filteredPhotos.length === 0 && (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-12 text-center space-y-3">
                  <div className="text-4xl">📂</div>
                  <div className="text-sm font-semibold text-gray-700">No media items found</div>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto">
                    No files match your current category filter or search query. Upload files or clear filters to view item library.
                  </p>
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Upload New Media
                  </button>
                </div>
              )}

              {/* 1. VISUAL THUMBNAIL GRID VIEW (DEFAULT) */}
              {!initialLoading && viewMode === 'grid' && filteredPhotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {filteredPhotos.map((item, idx) => {
                    const isSelected = selectedPhotoIds.has(item.id);
                    const isVideo = item.mediaType === 'VIDEO' || item.url.endsWith('.mp4');

                    return (
                      <motion.div
                        key={item.id}
                        layout="position"
                        transition={{
                          layout: { duration: 0.45, ease: [0.4, 0, 0.2, 1] },
                        }}
                        draggable
                        onDragStart={(e: any) => handleDragStart(e, item.id)}
                        onDragOver={(e: any) => handleDragOver(e, item.id)}
                        onDrop={(e: any) => handleDrop(e, item.id)}
                        className={`group relative bg-white border rounded-lg overflow-hidden shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing ${
                          isSelected ? 'ring-2 ring-[#2271b1] border-[#2271b1]' : 'border-gray-200'
                        } ${dragOverPhotoId === item.id ? 'border-2 border-dashed border-pink-500 scale-95' : ''}`}
                      >
                        {/* Checkbox Overlay (Top Left) */}
                        <div className="absolute top-2 left-2 z-20">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectPhoto(item.id)}
                            className="w-6 h-6 md:w-4 md:h-4 rounded text-[#2271b1] focus:ring-[#2271b1] cursor-pointer shadow-sm touch-manipulation"
                          />
                        </div>

                        {/* Position Badge (Top Right) */}
                        <div className="absolute top-2 right-2 z-20 bg-black/60 backdrop-blur-sm text-white text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                          #{item.position || idx + 1}
                        </div>

                        {/* Drag Handle Hint Icon */}
                        <div className="absolute top-2 left-8 z-20 text-white/70 group-hover:opacity-100 opacity-0 transition text-xs">
                          ⋮⋮
                        </div>

                        {/* Media Thumbnail Container */}
                        <div
                          onClick={() => setPreviewPhotoIndex(idx)}
                          className="relative w-full h-40 bg-slate-900 cursor-pointer overflow-hidden flex items-center justify-center"
                        >
                          {isVideo ? (
                            <div className="relative w-full h-full flex items-center justify-center bg-black">
                              <video
                                src={item.url}
                                className="w-full h-full object-cover opacity-80"
                                muted
                                preload="metadata"
                              />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center text-lg pl-0.5 border border-white/40 group-hover:scale-110 transition">
                                  ▶
                                </div>
                              </div>
                            </div>
                          ) : (
                            <img
                              src={item.url}
                              alt={item.title || 'Media thumbnail'}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              loading="lazy"
                            />
                          )}

                          {/* Hover Action Overlay */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewPhotoIndex(idx);
                              }}
                              className="p-2 bg-white/90 hover:bg-white text-gray-900 rounded-full text-xs shadow cursor-pointer"
                              title="Quick Preview"
                            >
                              👁️
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadMedia(item.url, `${item.title || 'photo'}.jpg`);
                              }}
                              className="p-2 bg-white/90 hover:bg-white text-blue-600 rounded-full text-xs shadow cursor-pointer"
                              title="Download"
                            >
                              ⬇️
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerDelete(item, 'photo');
                              }}
                              className="p-2 bg-white/90 hover:bg-white text-rose-600 rounded-full text-xs shadow cursor-pointer"
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>

                        {/* Card Info Footer */}
                        <div className="p-2.5 bg-white border-t border-gray-100 space-y-1">
                          <div className="text-xs font-semibold text-gray-800 truncate" title={item.title || item.url}>
                            {item.title || item.url.split('/').pop()}
                          </div>

                          <div className="flex items-center justify-between text-[10px]">
                            <span
                              className={`px-1.5 py-0.5 rounded border font-mono font-bold ${getBadgeStyle(
                                item.mediaType
                              )}`}
                            >
                              {item.mediaType || 'PHOTO'}
                            </span>
                            <span className="text-gray-400">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* 2. COMPACT LIST VIEW TOGGLE */}
              {!initialLoading && viewMode === 'list' && filteredPhotos.length > 0 && (
                <div className="bg-white border border-[#c3c4c7] rounded-lg overflow-hidden shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#f6f7f7] border-b border-[#c3c4c7] text-[#1d2327] font-semibold">
                        <th className="py-2.5 px-3 w-10">
                          <input
                            type="checkbox"
                            checked={selectedPhotoIds.size === filteredPhotos.length}
                            onChange={toggleSelectAll}
                          />
                        </th>
                        <th className="py-2.5 px-3 w-16">Pos</th>
                        <th className="py-2.5 px-3 w-16">Preview</th>
                        <th className="py-2.5 px-3">Title / Filename</th>
                        <th className="py-2.5 px-3 w-32">Type</th>
                        <th className="py-2.5 px-3 w-36">Created At</th>
                        <th className="py-2.5 px-3 w-36 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredPhotos.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3">
                            <input
                              type="checkbox"
                              checked={selectedPhotoIds.has(item.id)}
                              onChange={() => toggleSelectPhoto(item.id)}
                              className="w-6 h-6 md:w-4 md:h-4 rounded text-[#2271b1] focus:ring-[#2271b1] cursor-pointer shadow-sm touch-manipulation"
                            />
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-gray-500">
                            #{item.position || idx + 1}
                          </td>
                          <td className="py-2 px-3">
                            <div
                              onClick={() => setPreviewPhotoIndex(idx)}
                              className="w-10 h-10 rounded bg-black overflow-hidden cursor-pointer flex items-center justify-center"
                            >
                              <img src={item.url} alt="" className="w-full h-full object-cover" />
                            </div>
                          </td>
                          <td className="py-2 px-3 font-medium text-gray-800 max-w-xs truncate">
                            {item.title || item.url.split('/').pop()}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${getBadgeStyle(
                                item.mediaType
                              )}`}
                            >
                              {item.mediaType || 'PHOTO'}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-2 px-3 text-right space-x-2 font-semibold">
                            <button
                              onClick={() => setPreviewPhotoIndex(idx)}
                              className="text-gray-600 hover:underline cursor-pointer"
                            >
                              {t('previewBtn')}
                            </button>
                            <button
                              onClick={() => handleDownloadMedia(item.url, `${item.title || 'photo'}.jpg`)}
                              className="text-[#2271b1] hover:underline cursor-pointer"
                            >
                              {t('downloadBtn')}
                            </button>
                            <button
                              onClick={() => triggerDelete(item, 'photo')}
                              className="text-rose-600 hover:underline cursor-pointer"
                            >
                              {t('deleteBtn')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BACKGROUND WALLPAPERS */}
          {activeTab === 'backgrounds' && (
            <div className="space-y-4">
              {/* Subpage Breadcrumb Indicator */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                <span>Dashboard</span>
                <span>/</span>
                <span className="text-[#2271b1] font-bold">{t('backgroundWallpapersTitle')}</span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-[#c3c4c7]">
                <div>
                  <h1 className="text-xl font-bold text-[#1d2327]">{t('backgroundWallpapersTitle')}</h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t('backgroundWallpapersSub')}
                  </p>
                </div>
              </div>

              {/* Background Upload Card Form */}
              <div className="bg-white border border-[#c3c4c7] p-4 rounded-lg shadow-sm">
                <h2 className="text-sm font-bold text-[#1d2327] mb-3 pb-1 border-b border-gray-100 flex items-center gap-1.5">
                  <span>🎨</span> {t('uploadNewWallpaper')}
                </h2>
                <form onSubmit={handleUploadBgSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      {t('wallpaperName')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pink Grid Wallpaper"
                      value={bgName}
                      onChange={(e) => setBgName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-[#8c8f94] rounded-md bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      {t('selectImageFile')}
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setBgFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-gray-600"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={uploadingBg}
                      className="w-full py-2 px-3 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-md shadow transition cursor-pointer disabled:opacity-50"
                    >
                      {uploadingBg ? 'Uploading...' : t('uploadWallpaperBtn')}
                    </button>
                  </div>
                </form>
              </div>

              {/* Backgrounds Visual Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {backgrounds.map((bg, idx) => (
                  <div
                    key={bg.id}
                    className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition space-y-2 p-2"
                  >
                    <div className="relative w-full h-36 bg-slate-900 rounded overflow-hidden">
                      <img src={bg.url} alt={bg.name} className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                        #{bg.position || idx + 1}
                      </div>
                    </div>
                    <div className="px-1 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-gray-800">
                          {bg.name || `Background #${idx + 1}`}
                        </div>
                        <div className="text-[10px] text-gray-400 truncate max-w-[150px]">
                          {bg.url}
                        </div>
                      </div>
                      <button
                        onClick={() => triggerDelete(bg, 'background')}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded cursor-pointer"
                      >
                        {t('deleteBtn')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: REORDER & SWAP MODE */}
          {activeTab === 'reorder' && (
            <div className="space-y-4">
              {/* Subpage Breadcrumb Indicator */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                <span>Dashboard</span>
                <span>/</span>
                <span className="text-[#2271b1] font-bold">{t('reorderSwapTitle')}</span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-[#c3c4c7]">
                <div>
                  <h1 className="text-xl font-bold text-[#1d2327]">{t('reorderSwapTitle')}</h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t('reorderSwapSub')}
                  </p>
                </div>
              </div>

              {/* Unsaved Reorder Action Bar */}
              {hasUnsavedReorder && (
                <div className="bg-[#fff8e5] border-2 border-amber-400 p-3 rounded-xl shadow-md flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <span className="text-base">⚠️</span>
                    <span>{t('unsavedReorderWarning')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCancelReorder}
                      disabled={savingPositions}
                      className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-lg transition cursor-pointer"
                    >
                      ↺ {t('reset')}
                    </button>
                    <button
                      onClick={handleSavePositions}
                      disabled={savingPositions}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <span>💾</span>
                      <span>{savingPositions ? 'Saving...' : t('savePositions')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Filter Chips Toolbar for Reorder Mode & Tap Mode Toggle */}
              <div className="bg-white border border-[#c3c4c7] p-3 rounded-lg shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['ALL', 'PHOTO', 'BIG_PHOTO', 'LANDSCAPE', 'VIDEO'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedMediaType(type)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer border transition flex items-center gap-1 ${
                        selectedMediaType === type
                          ? 'bg-[#2271b1] text-white border-[#2271b1] shadow-sm'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <span>
                        {type === 'ALL' && '🌐'}
                        {type === 'PHOTO' && '📷'}
                        {type === 'BIG_PHOTO' && '🌟'}
                        {type === 'LANDSCAPE' && '🏞️'}
                        {type === 'VIDEO' && '🎬'}
                      </span>
                      <span>{type === 'ALL' ? t('allMediaTypes') : type.replace('_', ' ')}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          selectedMediaType === type ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {typeCounts[type]}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Accessible Tap-to-Swap Mode Toggle (Part C5) */}
                <button
                  onClick={() => {
                    setTapReorderMode(!tapReorderMode);
                    setTapSelectedId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
                    tapReorderMode
                      ? 'bg-purple-600 text-white border-purple-700 shadow-md ring-2 ring-purple-300'
                      : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                  }`}
                >
                  <span>🎯</span>
                  <span>{tapReorderMode ? 'Tap-to-Swap Mode ACTIVE' : 'Enable Tap-to-Swap Mode'}</span>
                </button>
              </div>

              {/* Accessible Tap Mode Instruction Banner */}
              {tapReorderMode && (
                <div className="bg-purple-50 border-2 border-purple-300 p-3 rounded-lg text-xs text-purple-900 font-medium flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🎯</span>
                    <span>
                      {tapSelectedId
                        ? 'Step 2: Tap any other photo of the SAME type to swap positions with the selected photo.'
                        : 'Step 1: Tap any photo below to select it for swapping.'}
                    </span>
                  </div>
                  {tapSelectedId && (
                    <button
                      onClick={() => setTapSelectedId(null)}
                      className="px-2 py-0.5 bg-purple-200 hover:bg-purple-300 text-purple-800 text-[11px] font-bold rounded"
                    >
                      Cancel Selection
                    </button>
                  )}
                </div>
              )}

              {/* Manual Swap Control Box */}
              <div className="bg-white border border-[#c3c4c7] p-4 rounded-lg shadow-sm">
                <h2 className="text-sm font-bold text-[#1d2327] mb-3 pb-1 border-b border-gray-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span>🔄</span> {t('instantDropdownSwap')}
                  </span>
                </h2>
                <form onSubmit={handleManualSwap} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Photo 1 (#1)
                    </label>
                    <select
                      value={swapId1}
                      onChange={(e) => setSwapId1(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-[#8c8f94] rounded-md bg-white text-gray-800"
                    >
                      <option value="">-- Select Photo 1 --</option>
                      {filteredPhotos.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.position} - {p.title || p.url.split('/').pop()} ({p.mediaType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Photo 2 (#2)
                    </label>
                    <select
                      value={swapId2}
                      onChange={(e) => setSwapId2(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-[#8c8f94] rounded-md bg-white text-gray-800"
                    >
                      <option value="">-- Select Photo 2 --</option>
                      {filteredPhotos.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.position} - {p.title || p.url.split('/').pop()} ({p.mediaType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={!swapId1 || !swapId2}
                      className="w-full py-2 px-3 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-md shadow transition cursor-pointer disabled:opacity-50"
                    >
                      {t('swapLocallyBtn')}
                    </button>
                  </div>
                </form>
              </div>

              {/* Interactive Visual Reorder Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                <AnimatePresence mode="popLayout">
                  {photos.map((item, idx) => {
                    const isBeingDragged = activeDragId === item.id;
                    const isHoverTarget = dragOverPhotoId === item.id;
                    const isInvalidTarget = invalidDragOverId === item.id; // Part C3: Invalid swap feedback
                    const isPressing = pressingCardId === item.id; // Part C2: Pre-activation cue
                    const isTapSelected = tapSelectedId === item.id; // Part C5: Tap mode selected
                    const isInsertionGapHere = insertionGapIndex === idx;

                    return (
                      <React.Fragment key={item.id}>
                        {/* Animated Gap Placeholder when 800ms Hold activates */}
                        {isInsertionGapHere && (
                          <motion.div
                            key="insertion-placeholder"
                            layout
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 350, damping: 28 }}
                            className="col-span-1 border-2 border-dashed border-pink-500 bg-pink-100/90 rounded-xl p-3 flex flex-col items-center justify-center text-center text-pink-700 font-bold text-xs shadow-md space-y-1 min-h-[140px]"
                          >
                            <span className="text-2xl">✨ 📥</span>
                            <span className="font-bold">Thả vào đây để chèn</span>
                            <span className="text-[10px] text-pink-500 font-normal">Các ảnh bên phải đã dạt sang 1 vị trí</span>
                          </motion.div>
                        )}

                        <motion.div
                        key={item.id}
                        layout="position"
                        transition={{
                          layout: { type: "spring", stiffness: 350, damping: 28 },
                        }}
                      data-photo-id={item.id}
                      draggable={!tapReorderMode}
                      onClick={() => handleCardClickInTapMode(item.id)}
                      onDragStart={(e: any) => handleDragStart(e, item.id)}
                      onDragOver={(e: any) => handleDragOver(e, item.id)}
                      onDrop={(e: any) => handleDrop(e, item.id)}
                      onTouchStart={(e: any) => handleTouchStart(e, item.id)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      onTouchCancel={handleTouchEnd}
                      className={`relative bg-white border-2 rounded-lg p-2 space-y-1 shadow-sm select-none cursor-grab active:cursor-grabbing hover:border-[#2271b1] transition-all duration-150 ${
                        isBeingDragged
                          ? 'border-dashed border-pink-400 bg-pink-50/40 opacity-40 shadow-inner scale-100'
                          : isHoverTarget
                          ? 'border-emerald-500 bg-emerald-50 scale-95 ring-2 ring-emerald-300'
                          : isInvalidTarget
                          ? 'border-rose-500 bg-rose-50/80 ring-2 ring-rose-400 scale-100'
                          : isPressing
                          ? 'border-pink-500 bg-pink-50/60 ring-2 ring-pink-400 scale-[1.03] animate-pulse'
                          : isTapSelected
                          ? 'border-purple-600 bg-purple-50 ring-4 ring-purple-400/80 scale-[1.03]'
                          : 'border-gray-200 scale-100'
                      }`}
                      style={{
                        touchAction: activeDragId ? 'none' : 'pan-y',
                        willChange: activeDragId ? 'auto' : 'transform',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono font-bold text-gray-600">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] text-white ${
                            isTapSelected ? 'bg-purple-600' : 'bg-[#2271b1]'
                          }`}
                        >
                          #{item.position || idx + 1}
                        </span>
                        <span className={isBeingDragged ? 'text-pink-500 italic' : isTapSelected ? 'text-purple-700 font-bold' : ''}>
                          {isBeingDragged
                            ? 'Empty Slot'
                            : isTapSelected
                            ? '✓ Selected'
                            : tapReorderMode
                            ? '🎯 Tap to Swap'
                            : '⋮⋮ Press & Drag'}
                        </span>
                      </div>

                      <div className="relative w-full h-28 bg-black/5 rounded border border-gray-100 overflow-hidden flex items-center justify-center pointer-events-none">
                        <img
                          src={item.url}
                          alt=""
                          className={`w-full h-full object-cover pointer-events-none transition-opacity ${
                            isBeingDragged ? 'opacity-30 blur-[1px]' : 'opacity-100'
                          }`}
                        />
                        {/* Media Type Badge Tag (Lightweight semi-transparent background without heavy backdrop filter) */}
                        <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-md shadow-xs flex items-center gap-1 border border-white/20">
                          <span>
                            {item.mediaType === 'PHOTO' && '📷'}
                            {item.mediaType === 'BIG_PHOTO' && '🌟'}
                            {item.mediaType === 'LANDSCAPE' && '🏞️'}
                            {item.mediaType === 'VIDEO' && '🎬'}
                          </span>
                          <span>{item.mediaType.replace('_', ' ')}</span>
                        </div>

                        {/* Part C3: Invalid Swap Target Overlay (Direct DOM Toggled) */}
                        <div className={`invalid-target-overlay absolute inset-0 bg-rose-950/85 flex flex-col items-center justify-center p-1 text-center text-white z-10 ${isInvalidTarget ? '' : 'hidden'}`}>
                          <span className="text-xl leading-none">✕</span>
                          <span className="text-[9px] font-bold text-rose-200 mt-1">
                            Cannot swap different media types
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] font-medium text-gray-800 truncate pointer-events-none" title={item.title || item.url}>
                        {item.title || item.url.split('/').pop()}
                      </div>
                    </motion.div>
                  </React.Fragment>
                  );
                })}
                </AnimatePresence>
              </div>

              {/* Top Drag-to-Cancel Zone Bar (Part C: Direct DOM Class Hover - 0ms Hitch Zero Re-render) */}
              {activeDragId && (
                <div
                  ref={cancelZoneRef}
                  id="drag-cancel-zone"
                  data-cancel-zone="true"
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (cancelZoneRef.current) cancelZoneRef.current.classList.add('is-cancel-hover');
                    if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
                    if (insertionGapIndexRef.current !== null) {
                      insertionGapIndexRef.current = null;
                      setInsertionGapIndex(null);
                    }
                  }}
                  onDragLeave={() => {
                    if (cancelZoneRef.current) cancelZoneRef.current.classList.remove('is-cancel-hover');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    resetDragState();
                    showToast('❌ Cancelled drag operation');
                  }}
                  className="fixed top-14 left-1/2 -translate-x-1/2 z-[999999] w-[310px] h-11 rounded-full font-bold text-xs shadow-2xl transition-all duration-150 flex items-center justify-center gap-2 border-2 select-none pointer-events-auto bg-rose-100 text-rose-900 border-rose-300 opacity-95 [&.is-cancel-hover]:bg-rose-600 [&.is-cancel-hover]:text-white [&.is-cancel-hover]:border-white [&.is-cancel-hover]:ring-4 [&.is-cancel-hover]:ring-rose-400/60"
                >
                  <span className="text-base font-black">✕</span>
                  <span>Kéo vào đây để HỦY (Drop to Cancel)</span>
                </div>
              )}

              {/* Floating Dragged Image Portal under Finger (Mobile Touch - GPU Accelerated Direct DOM Ref Part B1/B3) */}
              {activeDragId && (() => {
                const draggedItem = photos.find((p) => p.id === activeDragId);
                if (!draggedItem) return null;

                return (
                  <div
                    ref={floatingCardRef}
                    className="fixed pointer-events-none z-[99999] top-0 left-0"
                    style={{
                      willChange: 'transform',
                      transform: touchPosRef.current
                        ? `translate3d(${touchPosRef.current.x}px, ${touchPosRef.current.y}px, 0) scale(0.85) rotate(-3deg)`
                        : 'translate3d(-9999px, -9999px, 0)',
                      margin: 0,
                      padding: 0,
                    }}
                  >
                    <div className="-translate-x-1/2 -translate-y-1/2 bg-white p-2 rounded-xl border-2 border-pink-500 shadow-2xl ring-4 ring-pink-300/80 w-36 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-pink-600">
                        <span className="bg-pink-500 text-white px-1.5 py-0.2 rounded-full">
                          #{draggedItem.position}
                        </span>
                        <span>✨ Dragging</span>
                      </div>
                      <div className="relative w-full h-24 bg-black rounded overflow-hidden">
                        <img src={draggedItem.url} alt="" className="w-full h-full object-cover" />
                        <div className="absolute bottom-1 right-1 bg-pink-900/80 text-white text-[8px] font-bold px-1 py-0.2 rounded shadow">
                          {draggedItem.mediaType}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 4: SETTINGS & SESSION */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              {/* Subpage Breadcrumb Indicator */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                <span>Dashboard</span>
                <span>/</span>
                <span className="text-[#2271b1] font-bold">{t('settingsTitle')}</span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-[#c3c4c7]">
                <div>
                  <h1 className="text-xl font-bold text-[#1d2327]">{t('settingsTitle')}</h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t('settingsSub')}
                  </p>
                </div>
              </div>

              {/* Language Selection Card */}
              <div className="bg-white border border-[#c3c4c7] rounded-lg p-5 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span>🌐</span> {t('languagePreference')}
                </h2>
                <p className="text-xs text-gray-600">
                  {t('selectLanguageSub')}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={() => setLanguage('en')}
                    className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between cursor-pointer ${
                      language === 'en'
                        ? 'border-pink-500 bg-pink-50/50 shadow-sm'
                        : 'border-gray-200 hover:border-pink-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🇺🇸</span>
                      <div>
                        <div className="text-xs font-bold text-gray-900">{t('english')}</div>
                        <div className="text-[11px] text-gray-500">English Interface</div>
                      </div>
                    </div>
                    {language === 'en' && <span className="text-pink-600 font-bold text-sm">✓</span>}
                  </button>

                  <button
                    onClick={() => setLanguage('vi')}
                    className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between cursor-pointer ${
                      language === 'vi'
                        ? 'border-pink-500 bg-pink-50/50 shadow-sm'
                        : 'border-gray-200 hover:border-pink-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🇻🇳</span>
                      <div>
                        <div className="text-xs font-bold text-gray-900">{t('vietnamese')}</div>
                        <div className="text-[11px] text-gray-500">Giao diện Tiếng Việt</div>
                      </div>
                    </div>
                    {language === 'vi' && <span className="text-pink-600 font-bold text-sm">✓</span>}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Session Card */}
                <div className="bg-white border border-[#c3c4c7] rounded-lg p-5 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
                    <span>🔐</span> {t('activeAuthSession')}
                  </h2>
                  <div className="space-y-2 text-xs font-mono">
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('loggedUser')}:</span>
                      <span className="font-bold text-gray-900">{user?.username || 'admin'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('userRole')}:</span>
                      <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
                        ADMIN
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('sessionStatus')}:</span>
                      <span className="font-bold text-emerald-600">Active (Continuous)</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={logout}
                      className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-md shadow transition cursor-pointer"
                    >
                      {t('logOutDashboard')}
                    </button>
                  </div>
                </div>

                {/* System Card */}
                <div className="bg-white border border-[#c3c4c7] rounded-lg p-5 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
                    <span>⚡</span> {t('systemInfrastructure')}
                  </h2>
                  <div className="space-y-2 text-xs font-mono">
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('backendServer')}:</span>
                      <span className="text-gray-800 font-bold">NestJS (Port 3000)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('databaseSystem')}:</span>
                      <span className="text-emerald-700 font-bold">Neon PostgreSQL Cloud</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('mediaCdnStorage')}:</span>
                      <span className="text-sky-700 font-bold">Cloudinary</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-500">{t('cloudinaryFolder')}:</span>
                      <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-800">
                        photobooth-online
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 3. CLICK-TO-PREVIEW LIGHTBOX MODAL WITH ARROW NAVIGATION */}
      {previewPhotoIndex !== null && filteredPhotos[previewPhotoIndex] && (
        <div
          onClick={() => setPreviewPhotoIndex(null)}
          className="fixed inset-0 z-[100000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh] cursor-default"
          >
            {/* Close Button */}
            <button
              onClick={() => setPreviewPhotoIndex(null)}
              className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-white/20 text-white hover:bg-white/40 flex items-center justify-center text-sm cursor-pointer"
            >
              ✕
            </button>

            {/* Left Prev Navigation Button */}
            <button
              onClick={() =>
                setPreviewPhotoIndex((prev) =>
                  prev !== null && prev > 0 ? prev - 1 : filteredPhotos.length - 1
                )
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/50 text-white hover:bg-black/80 flex items-center justify-center text-lg border border-white/20 cursor-pointer"
            >
              ❮
            </button>

            {/* Right Next Navigation Button */}
            <button
              onClick={() =>
                setPreviewPhotoIndex((prev) =>
                  prev !== null && prev < filteredPhotos.length - 1 ? prev + 1 : 0
                )
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/50 text-white hover:bg-black/80 flex items-center justify-center text-lg border border-white/20 cursor-pointer"
            >
              ❯
            </button>

            {/* Main Media Preview Display Area */}
            <div className="flex-1 bg-black flex items-center justify-center p-6 min-h-[300px] md:min-h-[450px]">
              {filteredPhotos[previewPhotoIndex].mediaType === 'VIDEO' ||
              filteredPhotos[previewPhotoIndex].url.endsWith('.mp4') ? (
                <video
                  src={filteredPhotos[previewPhotoIndex].url}
                  controls
                  autoPlay
                  className="max-h-[70vh] max-w-full rounded shadow"
                />
              ) : (
                <img
                  src={filteredPhotos[previewPhotoIndex].url}
                  alt={filteredPhotos[previewPhotoIndex].title || 'Preview'}
                  className="max-h-[70vh] max-w-full object-contain rounded shadow"
                />
              )}
            </div>

            {/* Sidebar Metadata & Actions Panel */}
            <div className="w-full md:w-80 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-6 flex flex-col justify-between text-white">
              <div className="space-y-4">
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-mono font-bold mb-2 ${getBadgeStyle(
                      filteredPhotos[previewPhotoIndex].mediaType
                    )}`}
                  >
                    {filteredPhotos[previewPhotoIndex].mediaType}
                  </span>
                  <h2 className="text-base font-bold text-white break-all">
                    {filteredPhotos[previewPhotoIndex].title || 'Untitled Media'}
                  </h2>
                </div>

                <div className="space-y-2 text-xs text-slate-300 font-mono">
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-500">Position Index:</span>
                    <span>#{filteredPhotos[previewPhotoIndex].position}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-500">Created Date:</span>
                    <span>
                      {new Date(
                        filteredPhotos[previewPhotoIndex].createdAt
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-500">Cloudinary CDN:</span>
                    <span className="truncate max-w-[140px] text-pink-400">
                      {filteredPhotos[previewPhotoIndex].url}
                    </span>
                  </div>
                </div>
              </div>

              {/* Download & Delete Buttons inside Lightbox */}
              <div className="pt-6 space-y-2 border-t border-slate-800">
                <button
                  onClick={() =>
                    handleDownloadMedia(
                      filteredPhotos[previewPhotoIndex].url,
                      `${filteredPhotos[previewPhotoIndex].title || 'photo'}.jpg`
                    )
                  }
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>⬇️</span> Download Media File
                </button>

                <button
                  onClick={() => triggerDelete(filteredPhotos[previewPhotoIndex], 'photo')}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>🗑️</span> Delete Item
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. DRAG & DROP MULTI-FILE UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
            <div className="p-4 bg-gradient-to-r from-pink-500 to-rose-500 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <span>⬆️</span> Upload Media to Cloudinary
              </h3>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadQueue([]);
                }}
                className="text-white/80 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Media Type Target
                </label>
                <select
                  value={uploadMediaType}
                  onChange={(e) => setUploadMediaType(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white font-medium"
                >
                  <option value="PHOTO">Grid Photo (Standard)</option>
                  <option value="BIG_PHOTO">Spotlight Photo (Big)</option>
                  <option value="LANDSCAPE">Landscape Photo</option>
                  <option value="VIDEO">Video (.mp4)</option>
                </select>
              </div>

              {/* Drag & Drop Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files) handleFilesAdded(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-pink-300 hover:border-pink-500 rounded-xl p-6 text-center bg-pink-50/50 hover:bg-pink-50 transition cursor-pointer"
              >
                <div className="text-3xl mb-1">📁</div>
                <p className="text-xs font-bold text-gray-800">
                  Drag and drop photo/video files here
                </p>
                <p className="text-[11px] text-gray-500 mt-1">or browse files from your computer</p>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={(e) => e.target.files && handleFilesAdded(e.target.files)}
                  className="hidden"
                  id="multi-file-input"
                />
                <label
                  htmlFor="multi-file-input"
                  className="inline-block mt-3 px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Browse Files
                </label>
              </div>

              {/* Queued Files & Upload Progress Bars */}
              {uploadQueue.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  <div className="text-xs font-bold text-gray-700">
                    Upload Queue ({uploadQueue.length} files)
                  </div>
                  {uploadQueue.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-800 truncate max-w-[200px]">
                          {item.file.name}
                        </span>
                        <span className="font-mono text-[10px] font-bold">
                          {item.status === 'uploading' && `${item.progress}%`}
                          {item.status === 'success' && '✅ Uploaded'}
                          {item.status === 'error' && '❌ Failed'}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            item.status === 'success'
                              ? 'bg-emerald-500'
                              : item.status === 'error'
                              ? 'bg-rose-500'
                              : 'bg-pink-500'
                          }`}
                          style={{ width: `${item.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadQueue([]);
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={processUploadQueue}
                  disabled={uploadQueue.length === 0 || isUploading}
                  className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg shadow disabled:opacity-50 cursor-pointer"
                >
                  {isUploading ? 'Uploading...' : 'Start Upload'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. DELETE SAFETY CONFIRMATION DIALOG */}
      {deleteDialog.isOpen && (
        <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-gray-200 text-center space-y-4 animate-scaleUp">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xl mx-auto">
              ⚠️
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Confirm Deletion</h3>
              <p className="text-xs text-gray-600 mt-1">
                {deleteDialog.isBulk
                  ? `Are you sure you want to delete ${selectedPhotoIds.size} selected items?`
                  : `Are you sure you want to delete "${(deleteDialog.item as any)?.title || (deleteDialog.item as any)?.name || deleteDialog.item?.url}"?`}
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
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-mono"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setDeleteDialog({ isOpen: false });
                  setDeleteConfirmInput('');
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleteConfirmInput.trim() !== 'I will delete this picture'}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow cursor-pointer transition duration-150"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. FLOATING FIXED 2-PHOTO SWAP ACTION BUTTON (SIMPLE STATIC DESIGN) */}
      {selectedPhotoIds.size === 2 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100000]">
          <button
            onClick={() => {
              const [id1, id2] = Array.from(selectedPhotoIds);
              setPhotos((prev) => {
                const idx1 = prev.findIndex((p) => p.id === id1);
                const idx2 = prev.findIndex((p) => p.id === id2);
                if (idx1 === -1 || idx2 === -1) return prev;
                const updated = [...prev];
                const tempPos = updated[idx1].position;
                updated[idx1] = { ...updated[idx1], position: updated[idx2].position };
                updated[idx2] = { ...updated[idx2], position: tempPos };
                return updated.sort((a, b) => a.position - b.position);
              });
              setHasUnsavedReorder(true);
            }}
            className="px-5 py-2.5 bg-[#1d2327] hover:bg-black text-white font-semibold text-xs rounded-lg shadow-xl border border-gray-700 cursor-pointer flex items-center gap-2 transition"
          >
            <span>⇄</span>
            <span>{t('swapSelected2Photos')}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading Dashboard...</div>}>
      <AdminDashboardContent />
    </Suspense>
  );
}
