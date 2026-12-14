'use client';

import React from 'react';
import Image from 'next/image';

interface SpotlyLogoProps {
  variant?: 'light' | 'dark' | 'mono-white' | 'mark';
  height?: number;
  className?: string;
}

export default function SpotlyLogo({
  variant = 'light',
  height = 34,
  className = '',
}: SpotlyLogoProps) {
  if (variant === 'mark') {
    return (
      <Image
        src="/images/spotly-mark.png"
        alt="spotly"
        width={height}
        height={height}
        priority
        style={{ width: height, height }}
        className={`shrink-0 object-contain ${className}`}
      />
    );
  }

  const width = Math.round(height * (737 / 266));
  const src =
    variant === 'mono-white'
      ? '/images/spotly-logo-mono-white.png'
      : variant === 'dark'
        ? '/images/spotly-logo-dark.png'
        : '/images/spotly-logo.png';

  const hasHeightClass = /\bh-/.test(className);

  return (
    <Image
      src={src}
      alt="spotly"
      width={width}
      height={height}
      priority
      style={hasHeightClass ? { width: 'auto' } : { height, width: 'auto' }}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
