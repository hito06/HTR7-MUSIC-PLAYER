import { supabase } from '@/lib/supabaseClient'

export const revalidate = 0 // Supaya data selalu ter-update otomatis

export default async function Home() {
  // Ambil data lagu dari tabel Supabase, diurutkan dari yang terbaru
  const { data: songs, error } = await supabase
    .from('songs')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching songs:', error)
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white p-4 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">Web Music Player</h1>

      {/* Jika lagu kosong */}
      {(!songs || songs.length === 0) && (
        <p className="text-center text-gray-400">Belum ada lagu yang di-upload.</p>
      )}

      {/* List Lagu */}
      <div className="space-y-4">
        {songs?.map((song) => (
          <div key={song.id} className="bg-gray-800 p-4 rounded-xl shadow flex flex-col space-y-3">
            <div className="flex items-center space-x-4">
              <img
                src={song.cover_url}
                alt={song.title}
                className="w-16 h-16 object-cover rounded-lg bg-gray-700"
              />
              <div className="overflow-hidden">
                <h2 className="font-semibold text-lg truncate">{song.title}</h2>
                <p className="text-sm text-gray-400 truncate">{song.artist}</p>
              </div>
            </div>

            {/* Audio Player HTML5 standar anti-ribet */}
            <audio controls className="w-full h-10">
              <source src={song.audio_url} type="audio/mpeg" />
              Browser lu tidak mendukung pemutar audio.
            </audio>
          </div>
        ))}
      </div>
    </main>
  )
      }
