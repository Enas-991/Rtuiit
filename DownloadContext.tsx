import React, { createContext, useContext } from 'react';
import { useDownloadManager } from '@/hooks/useDownloadManager';

type DownloadManagerReturn = ReturnType<typeof useDownloadManager>;

const DownloadContext = createContext<DownloadManagerReturn | null>(null);

export function DownloadProvider({ children }: { children: React.ReactNode }) {
  const manager = useDownloadManager();
  return (
    <DownloadContext.Provider value={manager}>
      {children}
    </DownloadContext.Provider>
  );
}

export function useDownloads() {
  const ctx = useContext(DownloadContext);
  if (!ctx) throw new Error('useDownloads must be used inside DownloadProvider');
  return ctx;
}
