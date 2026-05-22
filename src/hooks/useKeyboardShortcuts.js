import { useEffect } from 'react';

/**
 * useKeyboardShortcuts
 * Registers global keydown listeners for application shortcuts.
 *
 * @param {Object} shortcuts
 * @param {Function} shortcuts.onSummarize    - Ctrl+Enter
 * @param {Function} shortcuts.onClear        - Ctrl+Shift+K
 * @param {Function} shortcuts.onToggleHistory - Ctrl+Shift+H
 */
export default function useKeyboardShortcuts({
  onSummarize,
  onClear,
  onToggleHistory,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+Enter → Summarize
      if (e.ctrlKey && !e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        onSummarize?.();
        return;
      }

      // Ctrl+Shift+K → Clear
      if (e.ctrlKey && e.shiftKey && e.key === 'K') {
        e.preventDefault();
        onClear?.();
        return;
      }

      // Ctrl+Shift+H → Toggle History
      if (e.ctrlKey && e.shiftKey && e.key === 'H') {
        e.preventDefault();
        onToggleHistory?.();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onSummarize, onClear, onToggleHistory]);
}
