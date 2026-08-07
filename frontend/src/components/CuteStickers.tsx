'use client';

import React from 'react';

const stickerFiles = [
  '/png/shin1.png',
  '/png/shin2.png',
  '/png/shin3.png',
  '/png/shin4.png',
  '/png/shin5.png',
  '/png/shin6.png',
  '/png/shin7.png',
  '/png/shin8.png',
  '/png/shin9.png',
];

export const CuteStickers: React.FC = () => {
  return (
    <div className="flex flex-wrap justify-center gap-3 my-6 px-4 max-w-4xl mx-auto opacity-90 hover:opacity-100 transition-opacity">
      {stickerFiles.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={src}
          alt={`sticker-${i}`}
          className="w-12 h-12 md:w-16 md:h-16 object-contain hover:scale-125 hover:rotate-6 transition-transform cursor-pointer drop-shadow-md"
        />
      ))}
    </div>
  );
};
