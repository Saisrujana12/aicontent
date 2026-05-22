import { useState, useEffect, useCallback } from 'react';
import './StatsBar.css';

const STORAGE_KEY = 'summarizerStats';

function getStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { totalSummaries: 0, wordsSaved: 0, timeSavedMinutes: 0 };
    const parsed = JSON.parse(raw);
    return {
      totalSummaries: parsed.totalSummaries || 0,
      wordsSaved: parsed.wordsSaved || 0,
      timeSavedMinutes: parsed.timeSavedMinutes || 0,
    };
  } catch {
    return { totalSummaries: 0, wordsSaved: 0, timeSavedMinutes: 0 };
  }
}

export function updateStats(originalWords, summaryWords) {
  const current = getStats();
  const saved = Math.max(0, originalWords - summaryWords);
  // Estimate ~200 words/min reading speed for time saved
  const timeSaved = Math.round(saved / 200);
  const updated = {
    totalSummaries: current.totalSummaries + 1,
    wordsSaved: current.wordsSaved + saved,
    timeSavedMinutes: current.timeSavedMinutes + timeSaved,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('statsUpdated'));
  return updated;
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function useCountUp(target, duration = 1500) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return;
    }

    let startTime = null;
    let rafId;

    function animate(timestamp) {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOut(progress);

      setValue(Math.round(easedProgress * target));

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      }
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return value;
}

function StatCard({ icon, value, label }) {
  const animatedValue = useCountUp(value);

  return (
    <div className="stats-bar__card">
      <div className="stats-bar__icon">{icon}</div>
      <div className="stats-bar__number">
        {label === 'Time Saved' ? `${animatedValue} min` : animatedValue.toLocaleString()}
      </div>
      <div className="stats-bar__label">{label}</div>
    </div>
  );
}

export default function StatsBar() {
  const [stats, setStats] = useState(getStats);

  useEffect(() => {
    // Re-read stats when the component mounts or storage changes from another tab
    function handleStorage(e) {
      if (e.key === STORAGE_KEY) {
        setStats(getStats());
      }
    }
    function handleUpdate() {
      setStats(getStats());
    }
    window.addEventListener('storage', handleStorage);
    window.addEventListener('statsUpdated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('statsUpdated', handleUpdate);
    };
  }, []);

  const isEmpty =
    stats.totalSummaries === 0 &&
    stats.wordsSaved === 0 &&
    stats.timeSavedMinutes === 0;

  if (isEmpty) {
    return (
      <div className="stats-bar">
        <div className="stats-bar__empty">
          ✦ Start summarizing to see your stats!
        </div>
      </div>
    );
  }

  return (
    <div className="stats-bar">
      <StatCard icon="✦" value={stats.totalSummaries} label="Summaries Generated" />
      <StatCard icon="📝" value={stats.wordsSaved} label="Words Saved" />
      <StatCard icon="⏱️" value={stats.timeSavedMinutes} label="Time Saved" />
    </div>
  );
}
