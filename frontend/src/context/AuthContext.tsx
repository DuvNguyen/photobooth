'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

export type Language = 'en' | 'vi';

interface User {
  id: string;
  username: string;
  role: string;
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Admin Sidebar & Header
    contentManagement: 'Content Management',
    mediaLibrary: 'Media Library',
    backgroundWallpapers: 'Background Wallpapers',
    reorderSwapMode: 'Reorder & Swap Mode',
    systemUtilities: 'System & Utilities',
    settingsSession: 'Settings & Session',
    siteSession: 'Site & Session',
    visitSite: 'Visit Site',
    logOut: 'Log Out',
    navigationMenu: 'Navigation Menu',

    // Media Library Tab
    mediaLibraryTitle: 'Media Library',
    mediaLibrarySub: 'Drag thumbnails to reorder, view full previews, or upload new files to Cloudinary.',
    uploadMedia: 'Upload Media',
    unsavedReorderWarning: 'Unsaved Position Changes! Click "Save Positions" to apply new ordering to live website.',
    reset: 'Reset',
    savePositions: 'Save Positions',
    searchPlaceholder: 'Search title or filename...',
    allMediaTypes: 'All Items',
    gridPhotoStandard: 'Grid Photo (Standard)',
    spotlightPhotoBig: 'Spotlight Photo (Big)',
    landscapePhoto: 'Landscape Photo',
    videoMp4: 'Video (.mp4)',
    itemsSelected: 'item(s) selected',
    deleteSelected: 'Delete Selected',
    clearSelection: 'Clear Selection',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',

    // Background Wallpapers Tab
    backgroundWallpapersTitle: 'Background Wallpapers',
    backgroundWallpapersSub: 'Manage full-screen background images stored in Cloudinary photobooth-online/backgrounds.',
    uploadNewWallpaper: 'Upload New Wallpaper',
    wallpaperName: 'Wallpaper Name',
    selectImageFile: 'Select Image File',
    uploadWallpaperBtn: 'Upload Wallpaper',
    deleteBtn: 'Delete',
    previewBtn: 'Preview',
    downloadBtn: 'Download',

    // Reorder & Swap Tab
    reorderSwapTitle: 'Reorder & Swap Mode',
    reorderSwapSub: 'Drag and drop thumbnails onto each other to swap display positions, or use quick swap dropdown below.',
    instantDropdownSwap: 'Instant Dropdown Position Swap',
    swapLocallyBtn: '⇄ Swap Positions Locally',
    swapSelected2Photos: '⇄ Swap 2 Selected Photos',
    dragHint: '⋮⋮ Drag',

    // Settings Tab
    settingsTitle: 'Settings & System Preferences',
    settingsSub: 'Configure application preferences, language settings, and view active session details.',
    languagePreference: 'Language Preference',
    selectLanguageSub: 'Choose your preferred display language for Admin Dashboard & Site interface.',
    english: 'English (Default)',
    vietnamese: 'Tiếng Việt',
    activeAuthSession: 'Active Authentication Session',
    loggedUser: 'Logged User',
    userRole: 'User Role',
    sessionStatus: 'Session Status',
    logOutDashboard: 'Log Out of Admin Dashboard',
    systemInfrastructure: 'System Infrastructure',
    backendServer: 'Backend Server',
    databaseSystem: 'Database System',
    mediaCdnStorage: 'Media CDN Storage',
    cloudinaryFolder: 'Cloudinary Folder',

    // Delete Modal
    confirmDeletion: 'Confirm Deletion',
    deleteWarningText: 'This action is permanent and purges files from Cloudinary CDN and Database.',
    typeToConfirm: 'Type I will delete this picture to confirm:',
    cancel: 'Cancel',
    deletePermanently: 'Delete Permanently',

    // Public Site
    photoboothHeader: 'Photobooth',
    selectBackgroundTitle: 'Select Background Wallpaper',
    changeBg: 'Change Wallpaper',
    backToTop: 'Back To Top 🚀',
  },
  vi: {
    // Admin Sidebar & Header
    contentManagement: 'Quản Lý Nội Dung',
    mediaLibrary: 'Thư Viện Media',
    backgroundWallpapers: 'Hình Nền Wallpaper',
    reorderSwapMode: 'Sắp Xếp & Đổi Vị Trí',
    systemUtilities: 'Hệ Thống & Tiện Ích',
    settingsSession: 'Cài Đặt & Phiên Đăng Nhập',
    siteSession: 'Trang Web & Phiên Làm Việc',
    visitSite: 'Xem Trang Chủ',
    logOut: 'Đăng Xuất',
    navigationMenu: 'Menu Điều Hướng',

    // Media Library Tab
    mediaLibraryTitle: 'Thư Viện Media',
    mediaLibrarySub: 'Kéo thả ảnh để thay đổi thứ tự, xem ảnh full size hoặc tải tệp mới lên Cloudinary.',
    uploadMedia: 'Tải Media Lên',
    unsavedReorderWarning: 'Thứ tự vị trí thay đổi chưa được lưu! Nhấn "Lưu Vị Trí" để áp dụng lên trang web chính.',
    reset: 'Khôi phục',
    savePositions: 'Lưu Vị Trí',
    searchPlaceholder: 'Tìm kiếm tiêu đề hoặc tên tệp...',
    allMediaTypes: 'Tất Cả Mục',
    gridPhotoStandard: 'Ảnh Nhỏ Grid (Tiêu chuẩn)',
    spotlightPhotoBig: 'Ảnh Lớn Spotlight (Big)',
    landscapePhoto: 'Ảnh Nằm Ngang (Landscape)',
    videoMp4: 'Video (.mp4)',
    itemsSelected: 'mục được chọn',
    deleteSelected: 'Xóa Mục Đã Chọn',
    clearSelection: 'Bỏ Chọn Tất Cả',
    selectAll: 'Chọn Tất Cả',
    deselectAll: 'Bỏ Chọn Tất Cả',

    // Background Wallpapers Tab
    backgroundWallpapersTitle: 'Hình Nền Wallpaper Trang Web',
    backgroundWallpapersSub: 'Quản lý toàn bộ ảnh nền hiển thị lưu trữ trên Cloudinary photobooth-online/backgrounds.',
    uploadNewWallpaper: 'Tải Lên Hình Nền Mới',
    wallpaperName: 'Tên Hình Nền',
    selectImageFile: 'Chọn Tệp Ảnh',
    uploadWallpaperBtn: 'Tải Lên Hình Nền',
    deleteBtn: 'Xóa',
    previewBtn: 'Xem Thử',
    downloadBtn: 'Tải Về',

    // Reorder & Swap Tab
    reorderSwapTitle: 'Sắp Xếp & Đổi Vị Trí Media',
    reorderSwapSub: 'Kéo thả các hình nhỏ đè lên nhau để hoán đổi vị trí hiển thị, hoặc dùng công cụ chọn dropdown bên dưới.',
    instantDropdownSwap: 'Hoán Đổi Vị Trí Nhanh Bằng Dropdown',
    swapLocallyBtn: '⇄ Hoán Đổi Vị Trí Tạm Thời',
    swapSelected2Photos: '⇄ Hoán Đổi Vị Trí 2 Ảnh Đã Chọn',
    dragHint: '⋮⋮ Kéo',

    // Settings Tab
    settingsTitle: 'Cài Đặt & Cấu Hình Hệ Thống',
    settingsSub: 'Cấu hình tùy chỉnh ứng dụng, ngôn ngữ hiển thị và thông tin phiên làm việc.',
    languagePreference: 'Tùy Chọn Ngôn Ngữ',
    selectLanguageSub: 'Lựa chọn ngôn ngữ hiển thị cho Trang Admin & Giao diện trang chủ.',
    english: 'Tiếng Anh (Mặc định)',
    vietnamese: 'Tiếng Việt',
    activeAuthSession: 'Phiên Đăng Nhập Đang Hoạt Động',
    loggedUser: 'Tài Khoản',
    userRole: 'Quyền Hạn',
    sessionStatus: 'Trạng Thái',
    logOutDashboard: 'Đăng Xuất Bảng Điều Khiển Admin',
    systemInfrastructure: 'Cơ Sở Hạ Tầng Hệ Thống',
    backendServer: 'Máy Chủ Backend',
    databaseSystem: 'Cơ Sở Dữ Liệu',
    mediaCdnStorage: 'Bộ Nhớ CDN Media',
    cloudinaryFolder: 'Thư Mục Cloudinary',

    // Delete Modal
    confirmDeletion: 'Xác Nhận Xóa Tệp',
    deleteWarningText: 'Hành động này không thể hoàn tác và sẽ xóa vĩnh viễn tệp khỏi Cloudinary CDN & Database.',
    typeToConfirm: 'Gõ cụm từ I will delete this picture để xác nhận:',
    cancel: 'Hủy Bỏ',
    deletePermanently: 'Xóa Vĩnh Viễn',

    // Public Site
    photoboothHeader: 'Photobooth',
    selectBackgroundTitle: 'Chọn Hình Nền Trang Trí',
    changeBg: 'Đổi Hình Nền',
    backToTop: 'Trở lại đầu trang 🚀',
  },
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  loading: true,
  login: async () => {},
  logout: async () => {},
  language: 'en',
  setLanguage: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const savedLang = localStorage.getItem('appLanguage') as Language;
    if (savedLang === 'en' || savedLang === 'vi') {
      setLanguageState(savedLang);
    }
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('appLanguage', lang);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (username: string, password: string) => {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    setUser(data.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === 'ADMIN',
        loading,
        login,
        logout,
        language,
        setLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export const useTranslation = () => {
  const { language, setLanguage } = useAuth();

  const t = useCallback(
    (key: string): string => {
      return translations[language]?.[key] || translations['en']?.[key] || key;
    },
    [language]
  );

  return { language, setLanguage, t };
};
