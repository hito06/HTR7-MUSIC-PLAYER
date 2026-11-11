'client'
import { useState, useRef } from 'react'

export default function MusicPlayerForm({ song }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef(null)

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex flex-col justify-between shadow-xl hover:border-emerald-500/50 transition-all">
      <div>
        <div className="w-full h-40 bg-neutral-800 rounded-xl mb-4 flex items-center justify-center overflow-hidden">
          {song.cover_url ? (
            <img src={song.cover_url} alt={song.title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">🎵</span>
          )}
        </div>
        <h3 className="text-lg font-bold text-white truncate">{song.title}</h3>
        <p className="text-sm text-neutral-400 truncate mt-1">{song.artist || 'Unknown Artist'}</p>
      </div>

      <div className="mt-6">
        <audio ref={audioRef} src={song.audio_url} onEnded={() => setIsPlaying(false)} />
        <button
          onClick={togglePlay}
          className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          {isPlaying ? (
            <>
              <span>⏸️</span> Jeda
            </>
          ) : (
            <>
              <span>▶️</span> Putar Lagu
            </>
          )}
        </button>
      </div>
    </div>
  )
}
