// ==========================================
// KONFIGURASI SUPABASE (GANTI DENGAN PUNYAMU)
// ==========================================
const SUPABASE_URL = 'https://rzjpxkwgurosixzqoeeo.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_xsnn2UAor9EujPp2jYAOIg_Fz3jVsTb';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Elemen DOM
const toggleUploadBtn = document.getElementById('toggleUploadBtn');
const uploadSection = document.getElementById('uploadSection');
const uploadForm = document.getElementById('uploadForm');
const uploadStatus = document.getElementById('uploadStatus');
const submitBtn = document.getElementById('submitBtn');

const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const songList = document.getElementById('songList');

const playerBar = document.getElementById('playerBar');
const playerCover = document.getElementById('playerCover');
const playerTitle = document.getElementById('playerTitle');
const playerArtist = document.getElementById('playerArtist');
const mainAudio = document.getElementById('mainAudio');

let currentPlayingId = null;

// Toggle Form Upload
toggleUploadBtn.addEventListener('click', () => {
  uploadSection.classList.toggle('hidden');
});

// Load Daftar Lagu dari Supabase
async function fetchSongs() {
  loadingState.classList.remove('hidden');
  emptyState.classList.add('hidden');
  songList.innerHTML = '';

  const { data: songs, error } = await supabaseClient
    .from('songs')
    .select('*')
    .order('created_at', { ascending: false });

  loadingState.classList.add('hidden');

  if (error) {
    songList.innerHTML = `<div class="state-box">Gagal memuat lagu: ${error.message}</div>`;
    return;
  }

  if (!songs || songs.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  songs.forEach((song) => {
    const card = document.createElement('div');
    card.className = 'song-card';

    const coverHtml = song.cover_url
      ? `<img src="${song.cover_url}" alt="${song.title}">`
      : `<span>🎵</span>`;

    card.innerHTML = `
      <div>
        <div class="song-cover">${coverHtml}</div>
        <div class="song-title" title="${song.title}">${song.title}</div>
        <div class="song-artist">${song.artist || 'Unknown Artist'}</div>
      </div>
      <button class="play-btn" data-id="${song.id}">▶ Putar</button>
    `;

    const playBtn = card.querySelector('.play-btn');
    playBtn.addEventListener('click', () => playSong(song, playBtn));

    songList.appendChild(card);
  });
}

// Fungsi Putar Lagu
function playSong(song, btnElement) {
  document.querySelectorAll('.play-btn').forEach((b) => {
    b.classList.remove('active');
    b.textContent = '▶ Putar';
  });

  if (currentPlayingId === song.id && !mainAudio.paused) {
    mainAudio.pause();
    return;
  }

  currentPlayingId = song.id;
  btnElement.classList.add('active');
  btnElement.textContent = '🔊 Diputar';

  playerBar.classList.remove('hidden');
  playerTitle.textContent = song.title;
  playerArtist.textContent = song.artist || 'Unknown Artist';
  playerCover.innerHTML = song.cover_url
    ? `<img src="${song.cover_url}" alt="${song.title}">`
    : '🎵';

  mainAudio.src = song.audio_url;
  mainAudio.play();
}

// Upload Lagu ke Storage & Database
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const title = document.getElementById('title').value.trim();
  const artist = document.getElementById('artist').value.trim();
  const audioFile = document.getElementById('audioFile').files[0];
  const coverFile = document.getElementById('coverFile').files[0];

  if (!title || !audioFile) return;

  submitBtn.disabled = true;
  uploadStatus.classList.remove('hidden');
  uploadStatus.textContent = 'Mengunggah file audio...';

  try {
    // 1. Upload Audio
    const audioFileName = `${Date.now()}-${audioFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const { error: audioErr } = await supabaseClient.storage
      .from('audio-files')
      .upload(audioFileName, audioFile);

    if (audioErr) throw audioErr;

    const { data: audioUrlData } = supabaseClient.storage
      .from('audio-files')
      .getPublicUrl(audioFileName);

    let coverUrl = null;

    // 2. Upload Cover jika ada
    if (coverFile) {
      uploadStatus.textContent = 'Mengunggah gambar cover...';
      const coverFileName = `cover-${Date.now()}-${coverFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const { error: coverErr } = await supabaseClient.storage
        .from('audio-files')
        .upload(coverFileName, coverFile);

      if (!coverErr) {
        const { data: coverUrlData } = supabaseClient.storage
          .from('audio-files')
          .getPublicUrl(coverFileName);
        coverUrl = coverUrlData.publicUrl;
      }
    }

    // 3. Simpan ke tabel 'songs'
    uploadStatus.textContent = 'Menyimpan data ke database...';
    const { error: dbErr } = await supabaseClient
      .from('songs')
      .insert([{ title, artist, audio_url: audioUrlData.publicUrl, cover_url: coverUrl }]);

    if (dbErr) throw dbErr;

    uploadStatus.textContent = 'Berhasil di-upload!';
    uploadForm.reset();
    fetchSongs();

    setTimeout(() => {
      uploadStatus.classList.add('hidden');
      uploadSection.classList.add('hidden');
    }, 1500);
  } catch (err) {
    uploadStatus.textContent = 'Gagal: ' + err.message;
  } finally {
    submitBtn.disabled = false;
  }
});

// Jalankan saat halaman dibuka
fetchSongs();
