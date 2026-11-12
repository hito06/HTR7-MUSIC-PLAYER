const SUPABASE_URL = "https://rzjpxkwgurosixzqoeeo.supabase.co";
const SUPABASE_ANON = "sb_publishable_xsnn2UAor9EujPp2jYAOIg_Fz3jVsTb";
const BUCKET_NAME = "audio-files";

let playlist = JSON.parse(localStorage.getItem("htr7_playlist")) || [
    {
        id: 1, title: "HTR7 Anthem", artist: "Master Hitorikko",
        url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80",
        lyrics: "[00:00.00] HTR7 Anthem - Intro\n[00:10.00] Selamat datang di HTR7 Music",
        likes: 12, commentsCount: 3
    }
];

let currentIndex = 0, isPlaying = false;
const audio = new Audio();
let audioCtx, sourceNode, gainNode;

// Klik 5x Judul untuk Memunculkan Tombol Admin
let clickCount = 0;
document.getElementById("headerTitleArea").addEventListener("click", () => {
    clickCount++;
    if (clickCount >= 5) {
        document.getElementById("adminBtn").classList.remove("hidden");
        alert("🔓 Mode Admin Diaktifkan!");
        clickCount = 0;
    }
    setTimeout(() => { clickCount = 0; }, 3000);
});

function initAudioContext() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    sourceNode = audioCtx.createMediaElementSource(audio);
    gainNode = audioCtx.createGain();
    sourceNode.connect(gainNode);
    gainNode.connect(audioCtx.destination);
}

const playBtn = document.getElementById("playBtn");
const playIcon = document.getElementById("playIcon");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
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
const likeCountText = document.getElementById("likeCountText");
const commentBtn = document.getElementById("commentBtn");
const commentCountText = document.getElementById("commentCountText");
const eqBtn = document.getElementById("eqBtn");
const eqPopover = document.getElementById("eqPopover");
const closeEqBtn = document.getElementById("closeEqBtn");
const volumeSlider = document.getElementById("volumeSlider");
const volumeVal = document.getElementById("volumeVal");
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

// Profile LocalStorage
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
            localStorage.setItem("htr7_profile", event.target.result);
            profileAvatarImg.src = event.target.result;
            profileAvatarImg.classList.remove("hidden");
            profileAvatarPlaceholder.classList.add("hidden");
        };
        reader.readAsDataURL(file);
    }
});

function renderPlaylist() {
    playlistContainer.innerHTML = "";
    playlistCount.textContent = `${playlist.length} Lagu`;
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
        if (playlist.length === 0) {
            playlist.push({
                id: 1, title: "Default", artist: "HTR7",
                url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
                cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80",
                lyrics: "No lyrics", likes: 0, commentsCount: 0
            });
        }
        currentIndex = 0;
        loadSong(currentIndex);
        renderPlaylist();
    }
};

function loadSong(index) {
    currentIndex = index;
    const song = playlist[currentIndex];
    audio.src = song.url;
    currentTitle.textContent = song.title;
    currentArtist.textContent = song.artist;
    vinylCover.src = song.cover;
    parseLyrics(song.lyrics);
    likeCountText.textContent = `${song.likes || 0} Suka`;
    commentCountText.textContent = `${song.commentsCount || 0} Komentar`;
    renderPlaylist();
}

function parseLyrics(lrcString) {
    lyricsContainer.innerHTML = "";
    if (!lrcString) {
        lyricsContainer.innerHTML = '<p class="text-slate-500 italic">Tidak ada lirik.</p>';
        return;
    }
    lrcString.split("\n").forEach(line => {
        const p = document.createElement("p");
        p.className = "text-sm text-slate-300";
        p.textContent = line.replace(/\[\d{2}:\d{2}.\d{2}\]/g, "").trim();
        if (p.textContent) lyricsContainer.appendChild(p);
    });
}

function playSong() {
    initAudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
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

playBtn.addEventListener("click", () => { isPlaying ? pauseSong() : playSong(); });
nextBtn.addEventListener("click", () => { currentIndex = (currentIndex + 1) % playlist.length; loadSong(currentIndex); playSong(); });
prevBtn.addEventListener("click", () => { currentIndex = (currentIndex - 1 + playlist.length) % playlist.length; loadSong(currentIndex); playSong(); });

audio.addEventListener("ended", () => { nextBtn.click(); });
audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        progressBar.value = (audio.currentTime / audio.duration) * 100;
        currentTimeEl.textContent = formatTime(audio.currentTime);
        durationTimeEl.textContent = formatTime(audio.duration);
    }
});
progressBar.addEventListener("input", () => {
    if (audio.duration) audio.currentTime = (progressBar.value / 100) * audio.duration;
});

function formatTime(s) {
    const m = Math.floor(s / 60); const sec = Math.floor(s % 60);
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
}

tabPlaylist.addEventListener("click", () => {
    tabPlaylist.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-violet-600 text-white transition";
    tabLyrics.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400";
    panelPlaylist.classList.remove("hidden"); panelLyrics.classList.add("hidden");
});
tabLyrics.addEventListener("click", () => {
    tabLyrics.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-violet-600 text-white transition";
    tabPlaylist.className = "px-3 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400";
    panelLyrics.classList.remove("hidden"); panelPlaylist.classList.add("hidden");
});

likeBtn.addEventListener("click", () => {
    playlist[currentIndex].likes = (playlist[currentIndex].likes || 0) + 1;
    likeCountText.textContent = `${playlist[currentIndex].likes} Suka`;
    renderPlaylist();
});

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
    commentModal.classList.add("hidden");
});

eqBtn.addEventListener("click", () => eqPopover.classList.remove("hidden"));
closeEqBtn.addEventListener("click", () => eqPopover.classList.add("hidden"));
volumeSlider.addEventListener("input", (e) => {
    const val = e.target.value;
    volumeVal.textContent = val + "%";
    if (gainNode) gainNode.gain.value = val / 100;
});
resetEq.addEventListener("click", () => {
    volumeSlider.value = 100; volumeVal.textContent = "100%";
    if (gainNode) gainNode.gain.value = 1;
});

adminBtn.addEventListener("click", () => adminModal.classList.remove("hidden"));
closeAdminBtn.addEventListener("click", () => adminModal.classList.add("hidden"));

document.getElementById("uploadSongBtn").addEventListener("click", async () => {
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
                'Content-Type': audioFile.type
            },
            body: audioFile
        });

        if (!uploadRes.ok) throw new Error("Gagal upload Supabase");

        const audioUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${fileName}`;
        let coverUrl = coverFileInput.files.length > 0 ? URL.createObjectURL(coverFileInput.files[0]) : "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80";
        let lrcText = lrcFileInput.files.length > 0 ? await lrcFileInput.files[0].text() : "[00:00.00] Instrumental";

        playlist.push({
            id: Date.now(), title, artist, url: audioUrl, cover: coverUrl,
            lyrics: lrcText, likes: 0, commentsCount: 0
        });

        renderPlaylist();
        adminModal.classList.add("hidden");
        alert("✅ Upload Sukses!");
    } catch (err) {
        alert("Error: " + err.message);
    }
});

renderPlaylist();
loadSong(0);
                    
