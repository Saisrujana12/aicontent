import React, { useState, useEffect } from 'react';

/**
 * ShortcutHint
 * A small floating badge in the bottom-right corner that displays
 * "Ctrl+Enter to summarize". Shows once per session, fades in after
 * 2 seconds and fades out after 8 seconds before removing itself.
 */
export default function ShortcutHint() {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState('hidden'); // 'hidden' | 'fadeIn' | 'fadeOut'

  useEffect(() => {
    // Only show once per session
    if (sessionStorage.getItem('shortcutHintShown')) return;
    sessionStorage.setItem('shortcutHintShown', 'true');

    // Fade in after 2 seconds
    const fadeInTimer = setTimeout(() => {
      setVisible(true);
      setPhase('fadeIn');
    }, 2000);

    // Fade out after 8 seconds (6s after fade-in)
    const fadeOutTimer = setTimeout(() => {
      setPhase('fadeOut');
    }, 8000);

    // Remove entirely after fade-out animation completes (~0.6s)
    const removeTimer = setTimeout(() => {
      setVisible(false);
      setPhase('hidden');
    }, 8600);

    return () => {
      clearTimeout(fadeInTimer);
      clearTimeout(fadeOutTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <style>{`
        @keyframes shortcutHintFadeIn {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes shortcutHintFadeOut {
          from {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateY(8px) scale(0.95);
          }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 50,
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          padding: '8px 16px',
          borderRadius: '20px',
          border: '1px solid var(--glass-border)',
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          pointerEvents: 'none',
          fontFamily: 'Inter, sans-serif',
          letterSpacing: '0.01em',
          animation:
            phase === 'fadeIn'
              ? 'shortcutHintFadeIn 0.5s ease-out forwards'
              : 'shortcutHintFadeOut 0.5s ease-in forwards',
        }}
      >
        ⌨️ <strong style={{ color: 'var(--text-secondary)' }}>Ctrl+Enter</strong>{' '}
        to summarize
      </div>
    </>
  );
}
