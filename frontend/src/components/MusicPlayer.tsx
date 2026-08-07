'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat } from 'lucide-react';

export const MusicPlayer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration || 0);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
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
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white/80 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-pink-200 my-6">
      <audio ref={audioRef} src="/music.mp3" preload="metadata" />

      {/* Track Info */}
      <div className="flex items-center gap-3 mb-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/png/cover.png"
          alt="Album Art"
          className="w-14 h-14 rounded-xl shadow-md object-cover border border-pink-200"
        />
        <div className="overflow-hidden flex-1">
          <div className="font-semibold text-pink-900 truncate text-sm">
            Và Thế Giới Đã Mất Đi Một Người Cô Đơn
          </div>
          <div className="text-xs text-pink-600 truncate font-medium">Marzuz, Changg</div>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex items-center gap-2 mb-3 text-xs font-mono text-pink-700">
        <span>{formatTime(currentTime)}</span>
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1.5 bg-pink-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
        />
        <span>{formatTime(duration)}</span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 text-pink-600">
        <button className="hover:text-pink-800 transition"><Shuffle className="w-4 h-4" /></button>
        <button className="hover:text-pink-800 transition"><SkipBack className="w-4 h-4" /></button>
        
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform"
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
        </button>

        <button className="hover:text-pink-800 transition"><SkipForward className="w-4 h-4" /></button>
        <button className="hover:text-pink-800 transition"><Repeat className="w-4 h-4" /></button>
      </div>
    </div>
  );
};
