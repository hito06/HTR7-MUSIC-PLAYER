const audio = document.getElementById('main-audio');
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const title = document.getElementById('song-title');
const cover = document.getElementById('cover-img');
const lyricsBox = document.getElementById('lyrics-box');
const progressBar = document.getElementById('progress-bar');
const progressArea = document.getElementById('progress-area');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const songListEl = document.getElementById('song-list');

let songs = [];
let currentSongIndex = 0;
let isPlaying = false;

// 1. Ambil data playlist dari API backend Vercel
async function fetchPlaylist() {
    try {
        const response = await fetch('/api/playlist');
        const data = await response.json();
        
        songs = Array.isArray(data) ? data : (data.songs || []);

        if (songs.length > 0) {
            renderPlaylist();
            loadSong(currentSongIndex);
        } else {
            title.innerText = "Belum Ada Lagu";
            lyricsBox.innerText = "Silakan tambah lagu via halaman admin.";
        }
    } catch (err) {
        title.innerText = "Gagal Memuat Playlist";
        console.error(err);
    }
}

// 2. Load detail lagu ke player
function loadSong(index) {
    const song = songs[index];
    title.innerText = song.title || "Tanpa Judul";
    cover.src = song.cover || "https://via.placeholder.com/200?text=No+Cover";
    audio.src = song.src;
    lyricsBox.innerText = song.lyrics || "Lirik tidak tersedia.";

    updateActivePlaylistItem();
}

// 3. Play / Pause Toggle
function togglePlay() {
    if (isPlaying) {
        audio.pause();
        playBtn.innerText = '▶';
        isPlaying = false;
    } else {
        audio.play();
        playBtn.innerText = '⏸';
        isPlaying = true;
    }
}

playBtn.addEventListener('click', togglePlay);

// 4. Prev & Next Song
prevBtn.addEventListener('click', () => {
    currentSongIndex = (currentSongIndex - 1 + songs.length) % songs.length;
    loadSong(currentSongIndex);
    if (isPlaying) audio.play();
});

nextBtn.addEventListener('click', () => {
    currentSongIndex = (currentSongIndex + 1) % songs.length;
    loadSong(currentSongIndex);
    if (isPlaying) audio.play();
});

// Autoplay lagu berikutnya kalau lagu habis
audio.addEventListener('ended', () => {
    nextBtn.click();
});

// 5. Update Progress Bar & Waktu
audio.addEventListener('timeupdate', (e) => {
    const { currentTime, duration } = e.srcElement;
    if (duration) {
        const progressPercent = (currentTime / duration) * 100;
        progressBar.style.width = `${progressPercent}%`;

        currentTimeEl.innerText = formatTime(currentTime);
        durationEl.innerText = formatTime(duration);
    }
});

// Seeking (Klik di progress bar)
progressArea.addEventListener('click', (e) => {
    const width = progressArea.clientWidth;
    const clickX = e.offsetX;
    const duration = audio.duration;
    audio.currentTime = (clickX / width) * duration;
});

function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

// 6. Tampilkan Daftar Playlist di Komponen UI
function renderPlaylist() {
    songListEl.innerHTML = '';
    songs.forEach((song, index) => {
        const li = document.createElement('li');
        li.classList.add('song-item');
        li.innerText = `${index + 1}. ${song.title}`;
        li.addEventListener('click', () => {
            currentSongIndex = index;
            loadSong(currentSongIndex);
            audio.play();
            playBtn.innerText = '⏸';
            isPlaying = true;
        });
        songListEl.appendChild(li);
    });
    updateActivePlaylistItem();
}

function updateActivePlaylistItem() {
    const items = songListEl.querySelectorAll('.song-item');
    items.forEach((item, index) => {
        if (index === currentSongIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Jalankan saat pertama kali dibuka
fetchPlaylist();
