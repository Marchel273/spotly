'use client';

import React from 'react';

export function PlaceCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      <div className="skeleton-shimmer relative aspect-[16/10] w-full">
        <div className="absolute left-3.5 top-3.5 h-6 w-24 rounded-full bg-white/80" />
        <div className="absolute right-3.5 top-3.5 h-9 w-9 rounded-full bg-white/80" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="skeleton-shimmer h-3.5 w-32 rounded-full" />
          <div className="skeleton-shimmer h-3.5 w-16 rounded-full" />
        </div>
        <div className="skeleton-shimmer mt-3 h-5 w-3/4 rounded-lg" />
        <div className="skeleton-shimmer mt-2 h-3 w-full rounded-full" />
        <div className="skeleton-shimmer mt-1.5 h-3 w-5/6 rounded-full" />
        <div className="mt-4 flex gap-2">
          <div className="skeleton-shimmer h-6 w-20 rounded-full" />
          <div className="skeleton-shimmer h-6 w-24 rounded-full" />
          <div className="skeleton-shimmer h-6 w-16 rounded-full" />
        </div>
        <div className="mt-5 border-t border-[#E2E8F0] pt-4">
          <div className="skeleton-shimmer h-5 w-36 rounded-lg" />
          <div className="mt-3 flex gap-2">
            <div className="skeleton-shimmer h-9 flex-1 rounded-full" />
            <div className="skeleton-shimmer h-9 flex-1 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlaceGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <PlaceCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function TraiRecommendationSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-2.5"
        >
          <div className="skeleton-shimmer h-12 w-12 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-1.5">
            <div className="skeleton-shimmer h-3.5 w-24 rounded-full" />
            <div className="skeleton-shimmer h-3.5 w-36 rounded-full" />
            <div className="skeleton-shimmer h-3 w-28 rounded-full" />
          </div>
          <div className="skeleton-shimmer h-7 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12">
      {/* Top Bar Skeleton */}
      <div className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="skeleton-shimmer h-8 w-20 rounded-full" />
            <div className="skeleton-shimmer h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <div className="skeleton-shimmer h-5 w-44 rounded-lg" />
              <div className="skeleton-shimmer h-3.5 w-36 rounded-full" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="skeleton-shimmer h-9 w-28 rounded-full" />
            <div className="skeleton-shimmer h-9 w-24 rounded-full" />
            <div className="skeleton-shimmer h-9 w-28 rounded-full" />
            <div className="skeleton-shimmer h-11 w-44 rounded-2xl" />
          </div>
        </div>
      </div>

      {/* 3-Column Workspace Skeleton */}
      <div className="mx-auto mt-6 max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Wishlist Skeleton */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <div className="space-y-1.5">
                <div className="skeleton-shimmer h-4 w-36 rounded-lg" />
                <div className="skeleton-shimmer h-3 w-48 rounded-full" />
              </div>
              <div className="skeleton-shimmer h-8 w-24 rounded-full" />
            </div>
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-[#E2E8F0] p-3.5">
                  <div className="flex gap-3">
                    <div className="skeleton-shimmer h-14 w-14 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton-shimmer h-3.5 w-28 rounded-full" />
                      <div className="skeleton-shimmer h-4 w-3/4 rounded-lg" />
                      <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
                    </div>
                    <div className="skeleton-shimmer h-12 w-10 rounded-xl" />
                  </div>
                  <div className="skeleton-shimmer mt-3 h-7 w-full rounded-xl" />
                </div>
              ))}
            </div>
          </div>

          {/* Center Itinerary Skeleton */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 lg:col-span-4">
            <div className="border-b border-[#E2E8F0] pb-3.5">
              <div className="skeleton-shimmer h-4 w-32 rounded-lg" />
              <div className="mt-3 flex gap-2">
                <div className="skeleton-shimmer h-8 w-20 rounded-full" />
                <div className="skeleton-shimmer h-8 w-20 rounded-full" />
                <div className="skeleton-shimmer h-8 w-20 rounded-full" />
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <div className="skeleton-shimmer h-9 w-full rounded-xl" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-[#E2E8F0] p-4">
                  <div className="flex items-start gap-3">
                    <div className="skeleton-shimmer h-6 w-6 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton-shimmer h-4 w-2/3 rounded-lg" />
                      <div className="skeleton-shimmer h-3 w-1/3 rounded-full" />
                      <div className="mt-2 flex gap-2">
                        <div className="skeleton-shimmer h-6 w-24 rounded-full" />
                        <div className="skeleton-shimmer h-6 w-24 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Map Skeleton */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
              <div className="skeleton-shimmer h-4 w-40 rounded-lg" />
              <div className="flex gap-1.5">
                <div className="skeleton-shimmer h-6 w-16 rounded-full" />
                <div className="skeleton-shimmer h-6 w-16 rounded-full" />
              </div>
            </div>
            <div className="skeleton-shimmer h-[420px] w-full" />
            <div className="space-y-2 border-t border-[#E2E8F0] p-3.5">
              <div className="skeleton-shimmer h-8 w-full rounded-xl" />
              <div className="skeleton-shimmer h-8 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
