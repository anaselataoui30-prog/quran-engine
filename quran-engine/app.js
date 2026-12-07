// DOM Elements
const canvas = document.getElementById('videoCanvas');
const ctx = canvas.getContext('2d');
const audioInput = document.getElementById('audioInput');
const bgInput = document.getElementById('bgInput');
const jsonInput = document.getElementById('jsonInput');
const playBtn = document.getElementById('playBtn');
const recordBtn = document.getElementById('recordBtn');
const downloadLink = document.getElementById('downloadLink');
const statusText = document.getElementById('status');

const audioSource = document.getElementById('audioSource');
const bgVideo = document.getElementById('bgVideo');

let isPlaying = false;
let hasAudio = false;
let hasBg = false;
let timeline = null;

// 1. Handle File Uploads
audioInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        audioSource.src = URL.createObjectURL(file);
        hasAudio = true;
        updateUI();
        statusText.innerText = "Status: Audio loaded.";
    }
});

bgInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        if (file.type.startsWith('video')) {
            bgVideo.src = url;
            hasBg = 'video';
        } else {
            const img = new Image();
            img.src = url;
            img.onload = () => {
                hasBg = 'image';
                window.bgImage = img;
            }
        }
        updateUI();
        statusText.innerText = "Status: Background loaded.";
    }
});

jsonInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const jsonData = JSON.parse(event.target.result);
                timeline = new TimelineEngine(audioSource, jsonData);
                statusText.innerText = "Status: Timeline JSON loaded.";
            } catch (err) {
                statusText.innerText = "Status: Error parsing JSON.";
            }
        };
        reader.readAsText(file);
    }
});

function updateUI() {
    if (hasAudio) {
        playBtn.disabled = false;
        recordBtn.disabled = false;
    }
}

// 2. Play/Pause
playBtn.addEventListener('click', () => {
    if (isPlaying) {
        audioSource.pause();
        bgVideo.pause();
        playBtn.innerText = "Play Preview";
    } else {
        audioSource.play();
        bgVideo.play();
        playBtn.innerText = "Pause Preview";
    }
    isPlaying = !isPlaying;
});

// 3. Drawing Loop
function drawFrame() {
    // Clear & Draw Background
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (hasBg === 'video' && bgVideo.readyState >= 3) {
        ctx.drawImage(bgVideo, 0, 0, canvas.width, canvas.height);
    } else if (hasBg === 'image' && window.bgImage) {
        ctx.drawImage(window.bgImage, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = "#1a1a1a";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Gradient at the bottom
    const gradient = ctx.createLinearGradient(0, canvas.height - 600, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, canvas.height - 600, canvas.width, 600);

    // Fetch Active Verse
    let arabicText = " ";
    let englishText = " ";

    if (timeline) {
        const activeVerse = timeline.getActiveVerse();
        if (activeVerse) {
            arabicText = activeVerse.arabic;
            englishText = activeVerse.english;
        }
    } else {
        arabicText = "Load JSON to sync verses...";
    }

    // Draw Arabic Text (Centered, wrapping at 1600px width)
    ctx.fillStyle = "#ffffff";
    ctx.font = "80px 'Traditional Arabic', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    
    // Draw English Text first to calculate where it ends
    ctx.fillStyle = "#d4af37"; // Gold
    ctx.font = "40px Arial, sans-serif";
    ctx.direction = "ltr";
    const englishEndY = drawWrappedText(ctx, englishText, canvas.width/2, canvas.height - 100, 1600, 50);

    // Draw Arabic Text (starts higher up based on how long the English is)
    ctx.fillStyle = "#ffffff";
    ctx.font = "80px 'Traditional Arabic', Arial, sans-serif";
    ctx.direction = "rtl";
    drawWrappedText(ctx, arabicText, canvas.width/2, englishEndY - 150, 1600, 100);

    requestAnimationFrame(drawFrame);
}
drawFrame();

// 4. Recording Engine
recordBtn.addEventListener('click', async () => {
    if (!window.audioCtx) {
        window.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = window.audioCtx.createMediaElementSource(audioSource);
        const dest = window.audioCtx.createMediaStreamDestination();
        source.connect(window.audioCtx.destination);
        source.connect(dest);
        window.audioStream = dest.stream;
    }

    const chunks = [];
    downloadLink.style.display = 'none';
    statusText.innerText = "Status: Recording in progress...";
    
    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...window.audioStream.getAudioTracks()
    ]);

    const mediaRecorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm; codecs=vp9' });
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mediaRecorder.onstop = () => {
        statusText.innerText = "Status: Recording finished!";
        const blob = new Blob(chunks, { type: 'video/webm' });
        downloadLink.href = URL.createObjectURL(blob);
        downloadLink.style.display = 'block';
    };

    mediaRecorder.start();
    audioSource.currentTime = 0;
    audioSource.play();
    bgVideo.play();
    
    recordBtn.innerText = "Stop Recording";
    playBtn.disabled = true;

    audioSource.onended = () => {
        mediaRecorder.stop();
        audioSource.pause();
        bgVideo.pause();
        recordBtn.innerText = "Start Recording";
        playBtn.disabled = false;
    };
});
