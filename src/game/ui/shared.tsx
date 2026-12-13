'use client';
// Shared UI pieces
import React from 'react';
import { useStore } from '../store';

export function Toasts() {
  const toast = useStore(s => s.toast);
  if (!toast) return null;
  return (
    <div key={toast.key} className="toast" role="status">
      <span>{toast.icon}</span>
      <span>{toast.text}</span>
    </div>
  );
}

export function AchievementPopup() {
  const popup = useStore(s => s.achievementPopup);
  const [visible, setVisible] = React.useState<{ name: string; desc: string; icon: string; key: number } | null>(null);
  React.useEffect(() => {
    if (!popup) return;
    setVisible(popup);
    const t = setTimeout(() => setVisible(null), 3200);
    return () => clearTimeout(t);
  }, [popup]);
  if (!visible) return null;
  return (
    <div key={visible.key} className="ach-popup" role="alert">
      <span className="ap-icon">{visible.icon}</span>
      <div>
        <div style={{ fontSize: 12, opacity: 0.75, letterSpacing: 1 }}>ACHIEVEMENT UNLOCKED</div>
        <div style={{ fontSize: 17 }}>{visible.name}</div>
        <div style={{ fontSize: 12, fontWeight: 500 }}>{visible.desc}</div>
      </div>
    </div>
  );
}

export function LoadingScreen({ progress, tip }: { progress: number; tip: string }) {
  return (
    <div className="loading-screen">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/ui/frames/logo_sishna.webp" alt="SISHNA WORLD" className="loading-logo" />
      <div className="loading-bar"><div className="fill" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      <div className="loading-tip">{tip}</div>
      <div className="credit-line">Created with care by Aswin.</div>
    </div>
  );
}

export function BackButton({ onClick, label = 'BACK' }: { onClick: () => void; label?: string }) {
  return (
    <button className="gbtn gbtn-secondary back-btn" style={{ minWidth: 110 }} onClick={onClick} aria-label={label}>
      ◀ {label}
    </button>
  );
}
