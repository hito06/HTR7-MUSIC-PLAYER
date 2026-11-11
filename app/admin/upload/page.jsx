'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

export default function AdminUploadPage() {
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [audioFile, setAudioFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!audioFile || !coverFile || !title || !artist) {
      setMessage('Semua field dan file wajib diisi!')
      return
    }

    try {
      setUploading(true)
      setMessage('Sedang mengunggah file...')

      // 1. Upload File Audio ke Supabase Storage (bucket: audio-files)
      const audioFileName = `${Date.now()}-${audioFile.name}`
      const { error: audioError } = await supabase.storage
        .from('audio-files')
        .upload(`audio/${audioFileName}`, audioFile)

      if (audioError) throw audioError

      const { data: audioPublicUrl } = supabase.storage
        .from('audio-files')
        .getPublicUrl(`audio/${audioFileName}`)

      // 2. Upload File Cover ke Supabase Storage
      const coverFileName = `${Date.now()}-${coverFile.name}`
      const { error: coverError } = await supabase.storage
        .from('audio-files')
        .upload(`covers/${coverFileName}`, coverFile)

      if (coverError) throw coverError

      const { data: coverPublicUrl } = supabase.storage
        .from('audio-files')
        .getPublicUrl(`covers/${coverFileName}`)

      // 3. Simpan metadata ke Tabel Database 'songs'
      const { error: dbError } = await supabase.from('songs').insert([
        {
          title,
          artist,
          audio_url: audioPublicUrl.publicUrl,
          cover_url: coverPublicUrl.publicUrl,
        },
      ])

      if (dbError) throw dbError

      setMessage('Berhasil! Lagu baru sukses di-upload.')
      setTitle('')
      setArtist('')
      setAudioFile(null)
      setCoverFile(null)
    } catch (error) {
      console.error(error)
      setMessage('Gagal mengunggah: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex justify-center items-center p-4">
      <form onSubmit={handleUpload} className="bg-gray-800 p-6 rounded-xl w-full max-w-md space-y-4 shadow-lg">
        <h1 className="text-xl font-bold text-center">Admin Upload Lagu</h1>

        {message && <p className="text-sm text-center p-2 bg-gray-700 rounded">{message}</p>}

        <div>
          <label className="block text-sm mb-1">Judul Lagu</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none"
            placeholder="Contoh: Lagu Baruku"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">Nama Artis</label>
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none"
            placeholder="Contoh: Hitorikko"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">File Audio (.mp3)</label>
          <input
            type="file"
            accept="audio/mp3,audio/*"
            onChange={(e) => setAudioFile(e.target.files[0])}
            className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">File Cover (Gambar)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setCoverFile(e.target.files[0])}
            className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white"
            required
          />
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="w-full py-2 bg-green-600 hover:bg-green-700 font-semibold rounded transition disabled:opacity-50"
        >
          {uploading ? 'Mengunggah...' : 'Upload Lagu'}
        </button>
      </form>
    </div>
  )
}
