// Konfigurasi Supabase
const SUPABASE_URL = "https://rzjpxkwgurosixzqoeeo.supabase.co";
const SUPABASE_ANON = "sb_publishable_xsnn2UAor9EujPp2jYAOIg_Fz3jVsTb";
const BUCKET_NAME = "audio-files";

let playlist = [
    {
        id: 1,
        title: "HTR7 Anthem",
        artist: "Master Hitorikko",
        url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
        lyrics: "[00:00.00] HTR7 Anthem - Intro\n[00:10.00] Selamat datang di HTR7 Music\n[00:25.00] Pemutar musik modern masa kini",
        likes: 12,
        commentsCount: 3,
        createdAt: new Date().toISOString()
    }
];

let currentIndex = 0;
let isPlaying = false;
let isShuffle = false;
let repeatMode = 0; // 0: Mati, 1: Repeat All, 2: Repeat One

const audio = new Audio();
let audioCtx, sourceNode, gainNode, bassFilter, midFilter, trebleFilter;

// Inisialisasi Audio Context
function initAudioContext() {
    if (audioCtx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    sourceNode = audioCtx.createMediaElementSource(audio);

    gainNode = audioCtx.createGain();
    bassFilter = audioCtx.createBiquadFilter();
    midFilter = audioCtx.createBiquadFilter();
    trebleFilter = audioCtx.createBiquadFilter();

    bassFilter.type = "lowshelf";
    bassFilter.frequency.value = 250;
    midFilter.type = "peaking";
    midFilter.frequency.value = 1500;
    trebleFilter.type = "highshelf";
    trebleFilter.frequency.value = 3000;

    sourceNode.connect(bassFilter);
    bassFilter.connect(midFilter);
    midFilter.connect(trebleFilter);
    trebleFilter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
}

// DOM Elements
const playBtn = document.getElementById("playBtn");
const playIcon = document.getElementById("playIcon");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const shuffleTooltip = document.getElementById("shuffleTooltip");
const repeatBtn = document.getElementById("repeatBtn");
const repeatTooltip = document.getElementById("repeatTooltip");
const progressBar = document.getElementById("progressBar");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");
const currentTitle = document.getElementById("currentTitle");
const currentArtist = document.getElementById("currentArtist");
const vinylRecord = document.getElementById("vinylRecord");
const vinylCover = document.getElementById("vinylCover");
const playlistContainer = document.getElementById("playlistContainer");
const playlistCount = document.getElementById("playlistCount");
const tabPlaylist = document.getElementById("tabPlaylist");
const tabLyrics = document.getElementById("tabLyrics");
const panelPlaylist = document.getElementById("panelPlaylist");
const panelLyrics = document.getElementById("panelLyrics");
const lyricsContainer = document.getElementById("lyricsContainer");
const likeBtn = document.getElementById("likeBtn");
const likeIcon = document.getElementById("likeIcon");
const likeCountText = document.getElementById("likeCountText");
const commentBtn = document.getElementById("commentBtn");
const commentCountText = document.getElementById("commentCountText");
const eqBtn = document.getElementById("eqBtn");
const eqPopover = document.getElementById("eqPopover");
const closeEqBtn = document.getElementById("closeEqBtn");
const volumeSlider = document.getElementById("volumeSlider");
const volumeVal = document.getElementById("volumeVal");
const bassSlider = document.getElementById("bassSlider");
const bassVal = document.getElementById("bassVal");
const midSlider = document.getElementById("midSlider");
const midVal = document.getElementById("midVal");
const trebleSlider = document.getElementById("trebleSlider");
const trebleVal = document.getElementById("trebleVal");
const resetEq = document.getElementById("resetEq");
const commentModal = document.getElementById("commentModal");
const closeCommentBtn = document.getElementById("closeCommentBtn");
const commentInput = document.getElementById("commentInput");
const sendCommentBtn = document.getElementById("sendCommentBtn");
const commentList = document.getElementById("commentList");
const adminBtn = document.getElementById("adminBtn");
const adminModal = document.getElementById("adminModal");
const closeAdminBtn = document.getElementById("closeAdminBtn");
const profileInput = document.getElementById("profileInput");
const profileAvatarContainer = document.getElementById("profileAvatarContainer");
const profileAvatarImg = document.getElementById("profileAvatarImg");
const profileAvatarPlaceholder = document.getElementById("profileAvatarPlaceholder");

// Load Profil Permanen
const savedProfile = localStorage.getItem("htr7_profile");
if (savedProfile) {
    profileAvatarImg.src = savedProfile;
    profileAvatarImg.classList.remove("hidden");
    profileAvatarPlaceholder.classList.add("hidden");
}

profileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target.result;
            localStorage.setItem("htr7_profile", base64);
            profileAvatarImg.src = base64;
            profileAvatarImg.classList.remove("hidden");
            profileAvatarPlaceholder.classList.add("hidden");
        };
        reader.readAsDataURL(file);
    }
});

// Render Playlist
function renderPlaylist() {
    playlistContainer.innerHTML = "";
    playlistCount.textContent = `${playlist.length} Lagu`;

    playlist.forEach((song, index) => {
        const isCurrent = index === currentIndex;
        const isNew = (new Date() - new Date(song.createdAt)) < 48 * 60 * 60 * 1000;

        const item = document.createElement("div");
        item.className = `flex items-center justify-between p-2.5 rounded-xl transition cursor-pointer border ${isCurrent ? 'bg-rose-950/40 border-rose-500/50' : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-800/50'}`;
        
        item.innerHTML = `
            <div class="flex items-center space-x-3 truncate flex-1 mr-2" onclick="loadSong(${index}); playSong();">
                <img src="${song.cover}" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700">
                <div class="truncate">
                    <div class="flex items-center space-x-2">
                        <span class="text-xs font-bold text-white truncate">${song.title} - ${song.artist}</span>
                        ${isNew ? '<span class="bg-rose-600 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse">NEW</span>' : ''}
                    </div>
                    <div class="text-[10px] text-slate-400">Klik untuk memutar</div>
                </div>
            </div>
            <div class="flex items-center space-x-3 text-[11px] text-slate-400 shrink-0">
                <div class="flex items-center space-x-1" title="Suka">
                    <span>❤️</span><span>${song.likes || 0}</span>
                </div>
                <div class="flex items-center space-x-1" title="Komentar">
                    <span>💬</span><span>${song.commentsCount || 0}</span>
                </div>
            </div>
        `;
        playlistContainer.appendChild(item);
    });
}

function loadSong(index) {
    currentIndex = index;
    const song = playlist[currentIndex];
    audio.src = song.url;
    currentTitle.textContent = song.title;
    currentArtist.textContent = song.artist;
    vinylCover.src = song.cover;
    parseLyrics(song.lyrics);
    renderPlaylist();
}

function playSong() {
    initAudioContext();
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    audio.play();
    isPlaying = true;
    playIcon.setAttribute("d", "M6 19h4V5H6v14zm8-14v14h4V5h-4z");
    vinylRecord.classList.remove("vinyl-paused");
    vinylRecord.classList.add("vinyl-spinning");
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    playIcon.setAttribute("d", "M8 5v14l11-7z");
    vinylRecord.classList.remove("vinyl-spinning");
    vinylRecord.classList.add("vinyl-paused");
}

playBtn.addEventListener("click", () => {
    if (isPlaying) {
        pauseSong();
    } else {
        playSong();
    }
});

nextBtn.addEventListener("click", () => {
    if (isShuffle) {
        currentIndex = Math.floor(Math.random() * playlist.length);
    } else {
        currentIndex = (currentIndex + 1) % playlist.length;
    }
    loadSong(currentIndex);
    playSong();
});

prevBtn.addEventListener("click", () => {
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    loadSong(currentIndex);
    playSong();
});

// Shuffle Toggle
shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    if (isShuffle) {
        shuffleBtn.classList.add("text-rose-500");
        shuffleTooltip.textContent = "Acak Aktif";
    } else {
        shuffleBtn.classList.remove("text-rose-500");
        shuffleTooltip.textContent = "Acak Mati";
    }
    shuffleTooltip.classList.remove("opacity-0");
    setTimeout(() => shuffleTooltip.classList.add("opacity-0"), 1500);
});

// Repeat Toggle (3 Mode: Off -> All -> One)
repeatBtn.addEventListener("click", () => {
    repeatMode = (repeatMode + 1) % 3;
    if (repeatMode === 0) {
        repeatBtn.classList.remove("text-rose-500");
        repeatTooltip.textContent = "Ulangi Mati";
    } else if (repeatMode === 1) {
        repeatBtn.classList.add("text-rose-500");
        repeatBtn.innerHTML = '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg><span class="absolute -top-3 right-0 text-[9px] font-bold bg-rose-600 text-white rounded-full px-1">All</span>';
        repeatTooltip.textContent = "Ulangi Semua";
    } else {
        repeatBtn.classList.add("text-rose-500");
        repeatBtn.innerHTML = '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg><span class="absolute -top-3 right-0 text-[9px] font-bold bg-rose-600 text-white rounded-full px-1">1</span>';
        repeatTooltip.textContent = "Ulangi 1 Lagu";
    }
    repeatTooltip.classList.remove("opacity-0");
    setTimeout(() => repeatTooltip.classList.add("opacity-0"), 1500);
});

audio.addEventListener("ended", () => {
    if (repeatMode === 2) {
        audio.currentTime = 0;
        playSong();
    } else if (repeatMode === 1 || currentIndex < playlist.length - 1) {
        nextBtn.click();
    } else {
        pauseSong();
    }
});

// Progress Bar & Timer
audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        progressBar.value = (audio.currentTime / audio.duration) * 100;
        currentTimeEl.textContent = formatTime(audio.currentTime);
        durationTimeEl.textContent = formatTime(audio.duration);
    }
});

progressBar.addEventListener("input", () => {
    if (audio.duration) {
        audio.currentTime = (progressBar.value / 100) * audio.duration;
    }
});

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Tabs
tabPlaylist.addEventListener("click", () => {
    tabPlaylist.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-rose-600 text-white transition shadow-sm";
    tabLyrics.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400 hover:text-white transition";
    panelPlaylist.classList.remove("hidden");
    panelLyrics.classList.add("hidden");
});

tabLyrics.addEventListener("click", () => {
    tabLyrics.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-rose-600 text-white transition shadow-sm";
    tabPlaylist.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400 hover:text-white transition";
    panelLyrics.classList.remove("hidden");
    panelPlaylist.classList.add("hidden");
});

function parseLyrics(lrcString) {
    lyricsContainer.innerHTML = "";
    if (!lrcString) {
        lyricsContainer.innerHTML = '<p class="text-slate-500 italic">Tidak ada lirik.</p>';
        return;
    }
    const lines = lrcString.split("\n");
    lines.forEach(line => {
        const p = document.createElement("p");
        p.className = "text-sm text-slate-300 transition-all duration-200";
        p.textContent = line.replace(/\[\d{2}:\d{2}.\d{2}\]/g, "").trim();
        if (p.textContent) lyricsContainer.appendChild(p);
    });
}

// Like / Unlike Toggle
likeBtn.addEventListener("click", () => {
    const song = playlist[currentIndex];
    song.isLiked = !song.isLiked;
    song.likes = song.isLiked ? (song.likes + 1) : Math.max(0, song.likes - 1);
    likeCountText.textContent = `${song.likes} Suka`;
    if (song.isLiked) {
        likeBtn.classList.add("text-rose-500");
    } else {
        likeBtn.classList.remove("text-rose-500");
    }
    renderPlaylist();
});

// Komentar & Auto-close modal
commentBtn.addEventListener("click", () => commentModal.classList.remove("hidden"));
closeCommentBtn.addEventListener("click", () => commentModal.classList.add("hidden"));

sendCommentBtn.addEventListener("click", () => {
    const text = commentInput.value.trim();
    if (!text) return;
    playlist[currentIndex].commentsCount = (playlist[currentIndex].commentsCount || 0) + 1;
    commentCountText.textContent = `${playlist[currentIndex].commentsCount} Komentar`;
    
    const div = document.createElement("div");
    div.className = "bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-slate-200";
    div.textContent = text;
    commentList.prepend(div);
    commentInput.value = "";
    renderPlaylist();
    
    // Auto-close setelah kirim komentar
    commentModal.classList.add("hidden");
});

// EQ & Volume Popover
eqBtn.addEventListener("click", () => eqPopover.classList.remove("hidden"));
closeEqBtn.addEventListener("click", () => eqPopover.classList.add("hidden"));

volumeSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    volumeVal.textContent = val + "%";
    if (gainNode) gainNode.gain.value = val / 100;
});

bassSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    bassVal.textContent = val + " dB";
    if (bassFilter) bassFilter.gain.value = val;
});

midSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    midVal.textContent = val + " dB";
    if (midFilter) midFilter.gain.value = val;
});

trebleSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    trebleVal.textContent = val + " dB";
    if (trebleFilter) trebleFilter.gain.value = val;
});

resetEq.addEventListener("click", () => {
    volumeSlider.value = 100; volumeVal.textContent = "100%";
    bassSlider.value = 0; bassVal.textContent = "0 dB";
    midSlider.value = 0; midVal.textContent = "0 dB";
    trebleSlider.value = 0; trebleVal.textContent = "0 dB";
    if (gainNode) gainNode.gain.value = 1;
    if (bassFilter) bassFilter.gain.value = 0;
    if (midFilter) midFilter.gain.value = 0;
    if (trebleFilter) trebleFilter.gain.value = 0;
});

// Admin Modal
adminBtn.addEventListener("click", () => adminModal.classList.remove("hidden"));
closeAdminBtn.addEventListener("click", () => adminModal.classList.add("hidden"));

document.getElementById("uploadSongBtn").addEventListener("click", () => {
    alert("Simulasi: Lagu berhasil di-upload ke Supabase!");
    adminModal.classList.add("hidden");
});

// Load lagu awal
loadSong(0);
