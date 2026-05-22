import { useState, useEffect } from 'react';
import './VoicePlayer.css';

export default function VoicePlayer({ text }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [utterance, setUtterance] = useState(null);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    setUtterance(u);

    u.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    return () => {
      synth.cancel();
    };
  }, [text]);

  const handlePlay = () => {
    const synth = window.speechSynthesis;
    if (isPaused) {
      synth.resume();
      setIsPaused(false);
    } else {
      synth.cancel(); // Stop any previous
      synth.speak(utterance);
    }
    setIsPlaying(true);
  };

  const handlePause = () => {
    const synth = window.speechSynthesis;
    synth.pause();
    setIsPaused(true);
  };

  const handleStop = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  return (
    <div className="voice-player">
      <button onClick={handlePlay} disabled={isPlaying && !isPaused} title="Play">▶️</button>
      <button onClick={handlePause} disabled={!isPlaying || isPaused} title="Pause">⏸️</button>
      <button onClick={handleStop} disabled={!isPlaying && !isPaused} title="Stop">⏹️</button>
    </div>
  );
}
