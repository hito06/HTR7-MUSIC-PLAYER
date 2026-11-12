const SUPABASE_URL = "https://rzjpxkwgurosixzqoeeo.supabase.co";
const SUPABASE_ANON = "sb_publishable_xsnn2UAor9EujPp2jYAOIg_Fz3jVsTb";
const BUCKET_NAME = "audio-files";

const TELEGRAM_BOT_TOKEN = "9003796596:AAEJeijNYKP3ujTkrqRIZve6uoiEUkfCBBs";
const TELEGRAM_CHAT_ID = "7281711738";

async function sendToTelegram(message) {
    try {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message, parse_mode: 'Markdown' })
        });
    } catch (e) {
        console.error("Telegram error:", e);
    }
}

function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("opacity-0");
    setTimeout(() => t.classList.add("opacity-0"), 1500);
}

let playlist = JSON.parse(localStorage.getItem("htr7_playlist")) || [];
let currentIndex = 0, isPlaying = false, isShuffle = false, repeatMode = 0;
const audio = new Audio();
audio.crossOrigin = "anonymous";
let audioCtx, sourceNode, analyser, gainNode, bassFilter, midFilter, trebleFilter;
let animationId;

// Visualizer Bars Generator (24 bar rapat & melebar)
const vizContainer = document.getElementById("visualizer");
if (vizContainer) vizContainer.innerHTML = "";
const numBars = 24;
const bars = [];
for (let i = 0; i < numBars; i++) {
    const bar = document.createElement("div");
    bar.className = "w-1 bg-violet-500 rounded-t h-2 transition-all duration-75";
    if (vizContainer) vizContainer.appendChild(bar);
    bars.push(bar);
}

let clickCount = 0;
const titleArea = document.getElementById("headerTitleArea");
if (titleArea) {
    titleArea.addEventListener("click", () => {
        clickCount++;
        if (clickCount >= 5) {
            document.getElementById("adminBtn").classList.remove("hidden");
            showToast("Mode Admin Diaktifkan!");
            clickCount = 0;
        }
        setTimeout(() => { clickCount = 0; }, 3000);
    });
}

async function fetchSupabaseSongs() {
    try {
        const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET_NAME}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SUPABASE_ANON}`,
                'apikey': SUPABASE_ANON,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prefix: "", limit: 100, offset: 0 })
        });
        if (res.ok) {
            const files = await res.json();
            const cloudSongs = files.filter(f => f.name && (f.name.endsWith('.mp3') || f.name.includes('.'))).map(f => {
                let rawName = f.name.includes('_') ? f.name.split('_').slice(1).join('_').replace(/\.[^/.]+$/, "") : f.name.replace(/\.[^/.]+$/, "");
                let parts = rawName.split("-");
                let title = rawName.replace(/[-_]/g, " ").trim();
                let artist = "HTR7 Artist";
                if (parts.length > 1) {
                    title = parts[0].trim().replace(/[-_]/g, " ");
                    artist = parts.slice(1).join("-").trim().replace(/[-_]/g, " ");
                }
                return {
                    id: f.id || f.name,
                    title: title,
                    artist: artist,
                    url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${f.name}`,
                    cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80",
                    lyrics: "",
                    likes: 0, commentsCount: 0, isLiked: false, comments: []
                };
            });
            if (cloudSongs.length > 0 && playlist.length === 0) {
                playlist = cloudSongs;
                renderPlaylist();
                loadSong(0);
            }
        }
    } catch (err) {
        console.log("Fetch cloud error:", err);
    }
}

function initAudioContext() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;

        sourceNode = audioCtx.createMediaElementSource(audio);
        gainNode = audioCtx.createGain();
        bassFilter = audioCtx.createBiquadFilter();
        midFilter = audioCtx.createBiquadFilter();
        trebleFilter = audioCtx.createBiquadFilter();

        bassFilter.type = "lowshelf"; bassFilter.frequency.value = 250;
        midFilter.type = "peaking"; midFilter.frequency.value = 1500;
        trebleFilter.type = "highshelf"; trebleFilter.frequency.value = 3000;

        sourceNode.connect(bassFilter);
        bassFilter.connect(midFilter);
        midFilter.connect(trebleFilter);
        trebleFilter.connect(analyser);
        analyser.connect(gainNode);
        gainNode.connect(audioCtx.destination);
    } catch(e) {
        console.log("Web Audio Context error", e);
    }
}

function updateVisualizer() {
    if (!isPlaying) {
        bars.forEach(bar => bar.style.height = "8px");
        return;
    }
    if (analyser) {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        for (let i = 0; i < numBars; i++) {
            let val = dataArray[i % dataArray.length];
            let heightPercent = Math.max(10, (val / 255) * 100);
            bars[i].style.height = `${heightPercent}%`;
        }
    } else {
        bars.forEach(bar => {
            let randomHeight = Math.floor(Math.random() * 85) + 15;
            bar.style.height = `${randomHeight}%`;
        });
    }
    animationId = requestAnimationFrame(updateVisualizer);
}

const playBtn = document.getElementById("playBtn");
const playIcon = document.getElementById("playIcon");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");
const progressBar = document.getElementById("progressBar");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");
const currentTitle = document.getElementById("currentTitle");
const currentArtist = document.getElementById("currentArtist");
const vinylRecord = document.getElementById("vinylRecord");
const vinylCover = document.getElementById("vinylCover");
const playlistContainer = document.getElementById("playlistContainer");
const playlistCount = document.getElementById("playlistCount");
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
const profileAvatarImg = document.getElementById("profileAvatarImg");
const profileAvatarPlaceholder = document.getElementById("profileAvatarPlaceholder");

const adminAudioFile = document.getElementById("adminAudioFile");
if (adminAudioFile) {
    adminAudioFile.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            let cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
            let parts = cleanName.split("-");
            if (parts.length > 1) {
                document.getElementById("adminSongTitle").value = parts[0].trim();
                document.getElementById("adminSongArtist").value = parts.slice(1).join("-").trim();
            } else {
                document.getElementById("adminSongTitle").value = cleanName.trim();
                document.getElementById("adminSongArtist").value = "HTR7 Artist";
            }
        }
    });
}

const savedProfile = localStorage.getItem("htr7_profile");
if (savedProfile && profileAvatarImg) {
    profileAvatarImg.src = savedProfile;
    profileAvatarImg.classList.remove("hidden");
    if (profileAvatarPlaceholder) profileAvatarPlaceholder.classList.add("hidden");
}
if (profileInput) {
    profileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                localStorage.setItem("htr7_profile", event.target.result);
                if (profileAvatarImg) {
                    profileAvatarImg.src = event.target.result;
                    profileAvatarImg.classList.remove("hidden");
                }
                if (profileAvatarPlaceholder) profileAvatarPlaceholder.classList.add("hidden");
            };
            reader.readAsDataURL(file);
        }
    });
}

function renderPlaylist() {
    if (!playlistContainer) return;
    playlistContainer.innerHTML = "";
    if (playlistCount) playlistCount.textContent = `${playlist.length} Lagu`;
    
    if (playlist.length === 0) {
        playlistContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">Belum ada lagu. Upload via Panel Admin.</p>';
        return;
    }

    playlist.forEach((song, index) => {
        const isCurrent = index === currentIndex;
        const item = document.createElement("div");
        item.className = `flex items-center justify-between p-2.5 rounded-xl transition cursor-pointer border ${isCurrent ? 'bg-violet-950/40 border-violet-500/50' : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-800/50'}`;
        item.innerHTML = `
            <div class="flex items-center space-x-3 truncate flex-1 mr-2" onclick="loadSong(${index}); playSong();">
                <img src="${song.cover}" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700">
                <div class="truncate">
                    <span class="text-xs font-bold text-white truncate">${song.title} - ${song.artist}</span>
                    <div class="text-[10px] text-slate-400">Klik untuk memutar</div>
                </div>
            </div>
            <div class="flex items-center space-x-3 text-[11px] text-slate-400 shrink-0">
                <div>❤️ ${song.likes || 0}</div>
                <div>💬 ${song.commentsCount || 0}</div>
            </div>
        `;
        playlistContainer.appendChild(item);
    });
    renderAdminSongList();
    localStorage.setItem("htr7_playlist", JSON.stringify(playlist));
}

function renderAdminSongList() {
    const adminList = document.getElementById("adminSongList");
    if (!adminList) return;
    adminList.innerHTML = "";
    playlist.forEach((song, index) => {
        const row = document.createElement("div");
        row.className = "flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800 text-xs";
        row.innerHTML = `
            <span class="truncate mr-2 text-slate-200">${song.title} - ${song.artist}</span>
            <button onclick="deleteSong(${index})" class="bg-rose-600 hover:bg-rose-500 text-white px-2 py-1 rounded text-[10px] font-bold">Hapus</button>
        `;
        adminList.appendChild(row);
    });
}

window.deleteSong = function(index) {
    if (confirm(`Hapus "${playlist[index].title}"?`)) {
        playlist.splice(index, 1);
        if (playlist.length > 0) {
            currentIndex = 0;
            loadSong(currentIndex);
        } else {
            if (currentTitle) currentTitle.textContent = "Tidak Ada Lagu";
            if (currentArtist) currentArtist.textContent = "-";
            audio.src = "";
            pauseSong();
        }
        renderPlaylist();
    }
};

function loadSong(index) {
    if (playlist.length === 0) return;
    currentIndex = index;
    const song = playlist[currentIndex];
    audio.src = song.url;
    audio.load();
    if (currentTitle) currentTitle.textContent = song.title;
    if (currentArtist) currentArtist.textContent = song.artist;
    if (vinylCover) vinylCover.src = song.cover;
    
    if (lyricsContainer) {
        if (song.lyrics && song.lyrics.trim() !== "") {
            lyricsContainer.innerHTML = `<p class="text-xs text-slate-300">${song.lyrics}</p>`;
        } else {
            lyricsContainer.innerHTML = `<p class="text-xs text-slate-400 italic">No lirik</p>`;
        }
    }
    
    if (likeCountText) likeCountText.textContent = `${song.likes || 0} Suka`;
    if (commentCountText) commentCountText.textContent = `${song.commentsCount || 0} Komentar`;
    
    if (likeBtn && likeIcon) {
        if (song.isLiked) {
            likeBtn.classList.add("text-violet-400");
            likeIcon.setAttribute("fill", "currentColor");
        } else {
            likeBtn.classList.remove("text-violet-400");
            likeIcon.setAttribute("fill", "none");
        }
    }
    renderPlaylist();
}

// Kontrol Play & Pause (Menggunakan Toggle Hidden pada Dual SVG)
function playSong() {
    if (playlist.length === 0) return;
    initAudioContext();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    
    audio.play().then(() => {
        isPlaying = true;
        
        const pSvg = document.getElementById("playSvg");
        const pauseSvg = document.getElementById("pauseSvg");
        if (pSvg) pSvg.classList.add("hidden");
        if (pauseSvg) pauseSvg.classList.remove("hidden");

        if (vinylRecord) {
            vinylRecord.classList.remove("vinyl-paused");
            vinylRecord.classList.add("vinyl-spinning");
        }
        updateVisualizer();
    }).catch(e => {
        console.log("Autoplay blocked/error:", e);
    });
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    
    const pSvg = document.getElementById("playSvg");
    const pauseSvg = document.getElementById("pauseSvg");
    if (pSvg) pSvg.classList.remove("hidden");
    if (pauseSvg) pauseSvg.classList.add("hidden");

    if (vinylRecord) {
        vinylRecord.classList.remove("vinyl-spinning");
        vinylRecord.classList.add("vinyl-paused");
    }
    if (animationId) cancelAnimationFrame(animationId);
    bars.forEach(bar => bar.style.height = "8px");
}

if (playBtn) {
    playBtn.addEventListener("click", () => { 
        isPlaying ? pauseSong() : playSong(); 
    });
}

// Logika Tombol Shuffle (Abu-abu ke Putih + Toast)
if (shuffleBtn) {
    shuffleBtn.addEventListener("click", () => {
        isShuffle = !isShuffle;
        if (isShuffle) {
            shuffleBtn.classList.remove("text-slate-400");
            shuffleBtn.classList.add("text-white");
            showToast("Shuffle Aktif");
        } else {
            shuffleBtn.classList.remove("text-white");
            shuffleBtn.classList.add("text-slate-400");
            showToast("Shuffle Mati");
        }
    });
}

// Logika Tombol Repeat (Abu-abu -> Putih Repeat Semua -> Putih Repeat 1 Lagu)
if (repeatBtn) {
    repeatBtn.addEventListener("click", () => {
        repeatMode = (repeatMode + 1) % 3;
        if (repeatMode === 1) {
            repeatBtn.classList.remove("text-slate-400");
            repeatBtn.classList.add("text-white");
            showToast("Repeat Semua");
        } else if (repeatMode === 2) {
            repeatBtn.classList.remove("text-slate-400");
            repeatBtn.classList.add("text-white");
            showToast("Repeat Satu Lagu");
        } else {
            repeatBtn.classList.remove("text-white");
            repeatBtn.classList.add("text-slate-400");
            showToast("Repeat Mati");
        }
    });
}

if (nextBtn) {
    nextBtn.addEventListener("click", () => {
        if (playlist.length === 0) return;
        if (isShuffle) {
            currentIndex = Math.floor(Math.random() * playlist.length);
        } else {
            currentIndex = (currentIndex + 1) % playlist.length;
        }
        loadSong(currentIndex);
        playSong();
    });
}

if (prevBtn) {
    prevBtn.addEventListener("click", () => {
        if (playlist.length === 0) return;
        currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
        loadSong(currentIndex);
        playSong();
    });
}

audio.addEventListener("ended", () => {
    if (repeatMode === 2) {
        audio.currentTime = 0;
        playSong();
    } else if (repeatMode === 1 || isShuffle || currentIndex < playlist.length - 1) {
        if (nextBtn) nextBtn.click();
    } else {
        pauseSong();
    }
});

audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        if (progressBar) progressBar.value = (audio.currentTime / audio.duration) * 100;
        if (currentTimeEl) currentTimeEl.textContent = formatTime(audio.currentTime);
        if (durationTimeEl) durationTimeEl.textContent = formatTime(audio.duration);
    }
});

if (progressBar) {
    progressBar.addEventListener("input", () => {
        if (audio.duration) audio.currentTime = (progressBar.value / 100) * audio.duration;
    });
}

function formatTime(s) {
    const m = Math.floor(s / 60); const sec = Math.floor(s % 60);
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
}

if (likeBtn) {
    likeBtn.addEventListener("click", () => {
        if (playlist.length === 0) return;
        const song = playlist[currentIndex];
        song.isLiked = !song.isLiked;
        song.likes = song.isLiked ? (song.likes + 1) : Math.max(0, song.likes - 1);
        if (likeCountText) likeCountText.textContent = `${song.likes} Suka`;
        
        if (song.isLiked) {
            likeBtn.classList.add("text-violet-400");
            likeIcon.setAttribute("fill", "currentColor");
            sendToTelegram(`❤️ *Suka Baru!*
Lagu: ${song.title} - ${song.artist}
Total: ${song.likes}`);
        } else {
            likeBtn.classList.remove("text-violet-400");
            likeIcon.setAttribute("fill", "none");
        }
        renderPlaylist();
    });
}

if (commentBtn) {
    commentBtn.addEventListener("click", () => {
        if (playlist.length === 0) return;
        const song = playlist[currentIndex];
        if (commentList) commentList.innerHTML = "";
        if (song.comments && song.comments.length > 0) {
            song.comments.forEach(c => {
                const div = document.createElement("div");
                div.className = "bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-slate-200";
                div.textContent = c;
                if (commentList) commentList.appendChild(div);
            });
        } else {
            if (commentList) commentList.innerHTML = '<p class="text-slate-500 italic text-center py-2">Belum ada komentar.</p>';
        }
        if (commentModal) commentModal.classList.remove("hidden");
    });
}

if (closeCommentBtn) {
    closeCommentBtn.addEventListener("click", () => {
        if (commentModal) commentModal.classList.add("hidden");
    });
}

if (sendCommentBtn) {
    sendCommentBtn.addEventListener("click", () => {
        if (playlist.length === 0) return;
        const text = commentInput ? commentInput.value.trim() : "";
        if (!text) return;
        const song = playlist[currentIndex];
        if (!song.comments) song.comments = [];
        song.comments.push(text);
        song.commentsCount = song.comments.length;
        if (commentCountText) commentCountText.textContent = `${song.commentsCount} Komentar`;
        
        if (commentInput) commentInput.value = "";
        sendToTelegram(`💬 *Komentar Baru (${song.title})*
"${text}"`);
        
        renderPlaylist();
        if (commentModal) commentModal.classList.add("hidden");
    });
}

if (eqBtn) eqBtn.addEventListener("click", () => { if (eqPopover) eqPopover.classList.remove("hidden"); });
if (closeEqBtn) closeEqBtn.addEventListener("click", () => { if (eqPopover) eqPopover.classList.add("hidden"); });

if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
        const val = e.target.value;
        if (volumeVal) volumeVal.textContent = val + "%";
        if (gainNode) gainNode.gain.value = val / 100;
    });
}

if (bassSlider) {
    bassSlider.addEventListener("input", (e) => {
        const val = e.target.value;
        if (bassVal) bassVal.textContent = val + " dB";
        if (bassFilter) bassFilter.gain.value = parseFloat(val);
    });
}

if (midSlider) {
    midSlider.addEventListener("input", (e) => {
        const val = e.target.value;
        if (midVal) midVal.textContent = val + " dB";
        if (midFilter) midFilter.gain.value = parseFloat(val);
    });
}

if (trebleSlider) {
    trebleSlider.addEventListener("input", (e) => {
        const val = e.target.value;
        if (trebleVal) trebleVal.textContent = val + " dB";
        if (trebleFilter) trebleFilter.gain.value = parseFloat(val);
    });
}

if (resetEq) {
    resetEq.addEventListener("click", () => {
        if (volumeSlider) volumeSlider.value = 100; if (volumeVal) volumeVal.textContent = "100%";
        if (bassSlider) bassSlider.value = 0; if (bassVal) bassVal.textContent = "0 dB";
        if (midSlider) midSlider.value = 0; if (midVal) midVal.textContent = "0 dB";
        if (trebleSlider) trebleSlider.value = 0; if (trebleVal) trebleVal.textContent = "0 dB";
        if (gainNode) gainNode.gain.value = 1;
        if (bassFilter) bassFilter.gain.value = 0;
        if (midFilter) midFilter.gain.value = 0;
        if (trebleFilter) trebleFilter.gain.value = 0;
    });
}

if (adminBtn) adminBtn.addEventListener("click", () => { if (adminModal) adminModal.classList.remove("hidden"); });
if (closeAdminBtn) closeAdminBtn.addEventListener("click", () => { if (adminModal) adminModal.classList.add("hidden"); });

const uploadSongBtn = document.getElementById("uploadSongBtn");
if (uploadSongBtn) {
    uploadSongBtn.addEventListener("click", async () => {
        const title = document.getElementById("adminSongTitle").value.trim() || "Judul Baru";
        const artist = document.getElementById("adminSongArtist").value.trim() || "Artis";
        const audioFileInput = document.getElementById("adminAudioFile");
        const coverFileInput = document.getElementById("adminCoverFile");
        const lrcFileInput = document.getElementById("adminLrcFile");

        if (audioFileInput.files.length === 0) {
            alert("Pilih file MP3!");
            return;
        }

        const audioFile = audioFileInput.files[0];
        const fileName = `${Date.now()}_${audioFile.name}`;

        try {
            const uploadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${fileName}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${SUPABASE_ANON}`,
                    'apikey': SUPABASE_ANON,
                    'Content-Type': audioFile.type || 'audio/mpeg'
                },
                body: audioFile
            });

            if (!uploadRes.ok) throw new Error("Gagal upload Supabase");

            const audioUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${fileName}`;
            let coverUrl = coverFileInput.files.length > 0 ? URL.createObjectURL(coverFileInput.files[0]) : "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80";
            let lrcText = lrcFileInput.files.length > 0 ? await lrcFileInput.files[0].text() : "";

            playlist.push({
                id: Date.now(), title, artist, url: audioUrl, cover: coverUrl,
                lyrics: lrcText, likes: 0, commentsCount: 0, isLiked: false, comments: []
            });

            renderPlaylist();
            if (playlist.length === 1) loadSong(0);
            if (adminModal) adminModal.classList.add("hidden");
            showToast("Upload Sukses!");
        } catch (err) {
            alert("Error: " + err.message);
        }
    });
}

fetchSupabaseSongs().then(() => {
    if (playlist.length > 0) loadSong(0);
});
// --- LOGIKA SHUFFLE ---
const shuffleBtn = document.getElementById("shuffleBtn");
const shuffleOffSvg = document.getElementById("shuffleOffSvg");
const shuffleOnSvg = document.getElementById("shuffleOnSvg");

if (shuffleBtn) {
    shuffleBtn.addEventListener("click", () => {
        isShuffle = !isShuffle;
        if (isShuffle) {
            shuffleOffSvg.classList.add("hidden");
            shuffleOnSvg.classList.remove("hidden");
            showToast("Shuffle Aktif");
        } else {
            shuffleOffSvg.classList.remove("hidden");
            shuffleOnSvg.classList.add("hidden");
            showToast("Shuffle Mati");
        }
    });
}

// --- LOGIKA REPEAT (3 Siklus sesuai permintaan) ---
const repeatBtn = document.getElementById("repeatBtn");
const repeatOffSvg = document.getElementById("repeatOffSvg");
const repeatOnSvg = document.getElementById("repeatOnSvg");

if (repeatBtn) {
    repeatBtn.addEventListener("click", () => {
        repeatMode = (repeatMode + 1) % 3;
        
        if (repeatMode === 1) {
            // Siklus 1: Ulangi Semua Lagu (Putih Aktif)
            repeatOffSvg.classList.add("hidden");
            repeatOnSvg.classList.remove("hidden");
            showToast("Ulangi Semua Lagu");
        } else if (repeatMode === 2) {
            // Siklus 2: Ulangi 1 Lagu (Putih Aktif)
            repeatOffSvg.classList.add("hidden");
            repeatOnSvg.classList.remove("hidden");
            showToast("Ulangi Satu Lagu Aktif");
        } else {
            // Siklus 0: Repeat Mati (Kembali Abu-abu)
            repeatOffSvg.classList.remove("hidden");
            repeatOnSvg.classList.add("hidden");
            showToast("Repeat Mati");
        }
    });
}

// --- LOGIKA KETIKA LAGU HABIS (BERDASARKAN REPEAT MODE & SHUFFLE) ---
audio.addEventListener("ended", () => {
    if (repeatMode === 2) {
        // Repeat satu lagu: Putar ulang lagu yang sama terus
        audio.currentTime = 0;
        playSong();
    } else if (isShuffle) {
        // Jika shuffle aktif, acak lagu berikutnya
        currentIndex = Math.floor(Math.random() * playlist.length);
        loadSong(currentIndex);
        playSong();
    } else if (repeatMode === 1) {
        // Ulangi semua: Kalau sudah di ujung playlist, balik lagi ke lagu nomor 0 (pertama)
        currentIndex = (currentIndex + 1) % playlist.length;
        loadSong(currentIndex);
        playSong();
    } else {
        // Repeat mati & bukan shuffle: Lanjut biasa, kalau habis di lagu terakhir, berhenti
        if (currentIndex < playlist.length - 1) {
            currentIndex++;
            loadSong(currentIndex);
            playSong();
        } else {
            pauseSong();
        }
    }
});
