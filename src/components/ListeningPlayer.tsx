import { useEffect, useRef, useState } from 'react';
import { Headphones, Square } from 'lucide-react';
import { ListeningAudio } from '../types/topik';

interface ListeningPlayerProps {
  audio: ListeningAudio;
}

function resolveSrc(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`;
}

/**
 * 依序播放聽力題的真人音檔（一段或多段）。
 * 音檔缺少時顯示提示，請使用者先執行下載腳本。
 */
export function ListeningPlayer({ audio }: ListeningPlayerProps) {
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [error, setError] = useState(false);

  const stop = () => {
    const player = playerRef.current;
    if (player) {
      player.onended = null;
      player.onerror = null;
      player.pause();
    }
    playerRef.current = null;
    setIsPlaying(false);
  };

  useEffect(() => stop, []);

  const playFrom = (index: number) => {
    if (index >= audio.src.length) {
      playerRef.current = null;
      setIsPlaying(false);
      return;
    }
    const player = new Audio(resolveSrc(audio.src[index]));
    playerRef.current = player;
    player.onended = () => playFrom(index + 1);
    player.onerror = () => {
      setError(true);
      stop();
    };
    player.play().catch(() => {
      setError(true);
      stop();
    });
  };

  const handleClick = () => {
    if (isPlaying) {
      stop();
      return;
    }
    setError(false);
    setIsPlaying(true);
    setPlayCount((c) => c + 1);
    playFrom(0);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200/90">
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
          isPlaying
            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
            : 'bg-white text-slate-900 border-slate-300 hover:border-slate-400'
        }`}
      >
        {isPlaying ? (
          <>
            <Square className="w-4 h-4" />
            <span>停止</span>
          </>
        ) : (
          <>
            <Headphones className="w-4 h-4" />
            <span>{playCount === 0 ? '播放音檔' : '再聽一次'}</span>
          </>
        )}
      </button>
      <span className="text-xs text-slate-500">
        {audio.src.length > 1 ? `共 ${audio.src.length} 段，會連續播放` : '真人錄音'}
        {playCount > 0 ? ` · 已播放 ${playCount} 次` : ''}
      </span>
      {error && (
        <p className="w-full text-xs text-rose-700">
          找不到音檔。請先在專案資料夾執行 node scripts/fetch-listening-audio.mjs 下載音檔。
        </p>
      )}
    </div>
  );
}
