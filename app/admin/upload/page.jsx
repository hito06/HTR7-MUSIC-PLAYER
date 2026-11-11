'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

export default function AdminUploadPage() {
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [audioFile, setAudioFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!audioFile || !title) {
      setMessage('Judul dan file audio wajib diisi ya, bro!')
      return
    }

    try {
      setLoading(true)
      setMessage('Sedang mengunggah lagu...')

      // 1. Upload file audio ke Supabase Storage bucket 'audio-files'
      const fileName = `${Date.now()}-${audioFile.name}`
      const { data: storageData, error: storageError } = await supabase.storage
        .from('audio-files')
        .upload(fileName, audioFile)

      if (storageError) throw storageError

      // 2. Ambil Public URL dari file yang di-upload
      const { data: publicUrlData } = supabase.storage
        .from('audio-files')
        .getPublicUrl(fileName)

      const audioUrl = publicUrlData.publicUrl

      // 3. Simpan data lagu ke tabel database 'songs'
      const { error: dbError } = await supabase
        .from('songs')
        .insert([{ title, artist, audio_url: audioUrl }])

      if (dbError) throw dbError

      setMessage('Mantap! Lagu berhasil di-upload dan disimpan.')
      setTitle('')
      setArtist('')
      setAudioFile(null)
    } catch (error) {
      console.error(error)
      setMessage('Gagal upload: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6 md:p-12 flex items-center justify-center">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-emerald-400 mb-6">Upload Lagu Baru</h1>

        {message && (
          <div className="mb-4 p-3 bg-neutral-800 text-sm rounded-xl border border-neutral-700">
            {message}
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm text-neutral-400 mb-1">Judul Lagu</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              placeholder="Contoh: Lagu Semangat"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-400 mb-1">Nama Artist / Penyanyi</label>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              placeholder="Contoh: Hito"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-400 mb-1">File Audio (MP3)</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files[0])}
              className="w-full text-sm text-neutral-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-neutral-950 hover:file:bg-emerald-400"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 mt-4"
          >
            {loading ? 'Sedang Proses...' : 'Upload Sekarang'}
          </button>
        </form>
      </div>
    </main>
  )
}
