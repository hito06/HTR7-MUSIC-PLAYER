// app/page.jsx
import { supabase } from '@/lib/supabaseClient'
import MusicPlayerForm from '@/components/MusicPlayerForm' // Nanti kita bikin ini

export const revalidate = 0 // Biar data selalu fresh, gak di-cache

async function getSongs() {
  const { data: songs, error } = await supabase
    .from('songs') // Kita ambil data dari tabel 'songs'
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Gagal ambil data lagu:', error.message)
    return []
  }

  return songs
}

export default async function Home() {
  const songs = await getSongs()

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center justify-between pb-8 border-b border-neutral-800 mb-10">
          <h1 className="text-4xl font-bold tracking-tighter text-emerald-400">
            H7 Music Player
          </h1>
          {/* Nanti kita taruh tombol upload di sini */}
        </header>

        {songs.length === 0 ? (
          <div className="text-center py-20 bg-neutral-900 rounded-2xl border border-neutral-800">
            <p className="text-neutral-400 text-xl">Belum ada lagu nih, bro.</p>
            <p className="text-neutral-500 mt-2">Coba upload lagu pertama lu lewat halaman admin!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {songs.map((song) => (
              <MusicPlayerForm key={song.id} song={song} />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
  
