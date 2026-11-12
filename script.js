// --- HTR7 MUSIC PLAYER SCRIPT ---

const audio = document.getElementById("audioElement");
const playBtn = document.getElementById("playBtn");
const playSvg = document.getElementById("playSvg");
const pauseSvg = document.getElementById("pauseSvg");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const shuffleOffSvg = document.getElementById("shuffleOffSvg");
const shuffleOnSvg = document.getElementById("shuffleOnSvg");
const repeatBtn = document.getElementById("repeatBtn");
const repeatOffSvg = document.getElementById("repeatOffSvg");
const repeatOnSvg = document.getElementById("repeatOnSvg");
const repeatOneText = document.getElementById("repeatOneText");
const progressBar = document.getElementById("progressBar");
const currentTimeEl = document.getElementById("currentTime");
const durationEl = document.getElementById("duration");
const songTitle = document.getElementById("songTitle");
const vinylRecord = document.getElementById("vinylRecord");
const toast = document.getElementById("toast");
const vizContainer = document.getElementById("visualizer");

// Playlist Contoh
const playlist = [
    { title: "Lagu Sample 1 - HTR7 Beats", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { title: "Lagu Sample 2 - Chill Vibes", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { title: "Lagu Sample 3 - Electronic Wave", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

let currentIndex = 0;
let isPlaying = false;
let isShuffle = false;
let repeatMode = 0; // 0: Mati, 1: Ulangi Semua, 2: Ulangi 1 Lagu

let audioCtx = null;
let analyser = null;
let sourceNode = null;
let animationId = null;

// Buat elemen batang visualizer
const barCount = 20;
const bars = [];
if (vizContainer) {
    for (let i = 0; i < barCount; i++) {
        const bar = document.createElement("div");
        bar.className = "w-full bg-gradient-to-t from-pink-500 to-cyan-400 rounded-full transition-all duration-75";
        bar.style.height = "15%";
        vizContainer.appendChild(bar);
        bars.push(bar);
    }
}

function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.style.opacity = "1";
    setTimeout(() => {
        toast.style.opacity = "0";
    }, 2000);
}

function initAudioContext() {
    if (audioCtx) return;
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        
        sourceNode = audioCtx.createMediaElementSource(audio);
        sourceNode.connect(analyser);
        analyser.connect(audioCtx.destination);
    } catch (e) {
        console.log("Web Audio API error:", e);
    }
}

function loadSong(index) {
    if (playlist.length === 0) return;
    currentSong = playlist[index];
    audio.src = currentSong.src;
    songTitle.textContent = currentSong.title;
    audio.load();
}

function playSong() {
    if (playlist.length === 0) return;
    initAudioContext();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    
    audio.play().then(() => {
        isPlaying = true;
        if (playSvg) playSvg.classList.add("hidden");
        if (pauseSvg) pauseSvg.classList.remove("hidden");
        if (vinylRecord) {
            vinylRecord.classList.remove("vinyl-paused");
            vinylRecord.classList.add("vinyl-spinning");
        }
        updateVisualizer();
    }).catch(e => {
        console.log("Play error:", e);
    });
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    if (playSvg) playSvg.classList.remove("hidden");
    if (pauseSvg) pauseSvg.classList.add("hidden");
    if (vinylRecord) {
        vinylRecord.classList.add("vinyl-paused");
    }
}

// Event Play/Pause Button
if (playBtn) {
    playBtn.addEventListener("click", () => {
        if (!audio.src) loadSong(currentIndex);
        if (isPlaying) {
            pauseSong();
        } else {
            playSong();
        }
    });
}

// Next & Prev
if (nextBtn) {
    nextBtn.addEventListener("click", () => {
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
        currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
        loadSong(currentIndex);
        playSong();
    });
}

// Shuffle Logic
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

// Repeat Logic (3 Siklus: 0=Mati, 1=Ulangi Semua, 2=Ulangi 1 Lagu)
if (repeatBtn) {
    repeatBtn.addEventListener("click", () => {
        repeatMode = (repeatMode + 1) % 3;
        
        if (repeatMode === 1) {
            repeatOffSvg.classList.add("hidden");
            repeatOnSvg.classList.remove("hidden");
            if (repeatOneText) repeatOneText.style.display = "none";
            showToast("Ulangi Semua Lagu");
        } else if (repeatMode === 2) {
            repeatOffSvg.classList.add("hidden");
            repeatOnSvg.classList.remove("hidden");
            if (repeatOneText) repeatOneText.style.display = "block";
            showToast("Ulangi Satu Lagu Aktif");
        } else {
            repeatOffSvg.classList.remove("hidden");
            repeatOnSvg.classList.add("hidden");
            showToast("Repeat Mati");
        }
    });
}

// Audio Ended Event
audio.addEventListener("ended", () => {
    if (repeatMode === 2) {
        audio.currentTime = 0;
        playSong();
    } else if (repeatMode === 1 || currentIndex < playlist.length - 1) {
        if (isShuffle) {
            currentIndex = Math.floor(Math.random() * playlist.length);
        } else {
            currentIndex = (currentIndex + 1) % playlist.length;
        }
        loadSong(currentIndex);
        playSong();
    } else {
        pauseSong();
    }
});

// Progress Bar & Time Update
audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        const progressPercent = (audio.currentTime / audio.duration) * 100;
        if (progressBar) progressBar.value = progressPercent;
        
        const currentM = Math.floor(audio.currentTime / 60);
        const currentS = Math.floor(audio.currentTime % 60);
        if (currentTimeEl) currentTimeEl.textContent = `${currentM}:${currentS < 10 ? '0' : ''}${currentS}`;

        const durM = Math.floor(audio.duration / 60);
        const durS = Math.floor(audio.duration % 60);
        if (durationEl) durationEl.textContent = `${durM}:${durS < 10 ? '0' : ''}${durS}`;
    }
});

if (progressBar) {
    progressBar.addEventListener("input", () => {
        if (audio.duration) {
            audio.currentTime = (progressBar.value / 100) * audio.duration;
        }
    });
}

// --- VISUALIZER BATANG RAPET ---
function updateVisualizer() {
    const dataArray = new Uint8Array(barCount);
    if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
    } else {
        for (let i = 0; i < barCount; i++) {
            dataArray[i] = Math.sin(i * 0.3 + Date.now() * 0.005) * 20 + 25;
        }
    }

    for (let i = 0; i < barCount; i++) {
        if (bars[i]) {
            let heightVal = (dataArray[i] / 255) * 100;
            if (heightVal < 15) heightVal = 15;
            bars[i].style.height = `${heightVal}%`;
        }
    }

    if (isPlaying) {
        animationId = requestAnimationFrame(updateVisualizer);
    } else {
        animationId = requestAnimationFrame(updateVisualizer);
    }
}

loadSong(0);
updateVisualizer();
