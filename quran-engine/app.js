// DOM Elements
const canvas = document.getElementById('videoCanvas');
const ctx = canvas.getContext('2d');
const audioInput = document.getElementById('audioInput');
const bgInput = document.getElementById('bgInput');
const playBtn = document.getElementById('playBtn');
const recordBtn = document.getElementById('recordBtn');
const downloadLink = document.getElementById('downloadLink');
const statusText = document.getElementById('status');

const arabicTextInput = document.getElementById('arabicText');
const englishTextInput = document.getElementById('englishText');

const audioSource = document.getElementById('audioSource');
const bgVideo = document.getElementById('bgVideo');

let isPlaying = false;
let hasAudio = false;
let hasBg = false;

// Audio Context for recording audio + video together
let audioCtx;
let mediaRecorder;
let recordedChunks = [];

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

function updateUI() {
    if (hasAudio) {
        playBtn.disabled = false;
        recordBtn.disabled = false;
    }
}

// 2. Play/Pause Logic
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

// 3. Drawing Loop (Text + Background)
function drawFrame() {
    // Clear Canvas
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Background
    if (hasBg === 'video' && bgVideo.readyState >= 3) {
        ctx.drawImage(bgVideo, 0, 0, canvas.width, canvas.height);
    } else if (hasBg === 'image' && window.bgImage) {
        ctx.drawImage(window.bgImage, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = "#222";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#555";
        ctx.font = "40px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("No Background Loaded", canvas.width/2, canvas.height/2);
    }

    // Dark gradient at bottom for text readability
    const gradient = ctx.createLinearGradient(0, canvas.height - 400, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, canvas.height - 400, canvas.width, 400);

    // Draw Arabic Text
    const arabicText = arabicTextInput.value || " ";
    ctx.fillStyle = "#ffffff";
    ctx.font = "80px 'Traditional Arabic', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.direction = "rtl"; // Right to left for Arabic
    ctx.fillText(arabicText, canvas.width/2, canvas.height - 180);

    // Draw English Text
    const englishText = englishTextInput.value || " ";
    ctx.fillStyle = "#d4af37"; // Gold color
    ctx.font = "40px Arial, sans-serif";
    ctx.direction = "ltr"; // Left to right for English
    ctx.fillText(englishText, canvas.width/2, canvas.height - 90);

    requestAnimationFrame(drawFrame);
}
drawFrame();

// 4. The Recording Engine
recordBtn.addEventListener('click', async () => {
    if (!audioCtx) {
        // Initialize AudioContext on first click
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaElementSource(audioSource);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(audioCtx.destination); // Send to speakers
        source.connect(dest); // Send to recorder
        window.audioStream = dest.stream;
    }

    // Reset state
    recordedChunks = [];
    downloadLink.style.display = 'none';
    statusText.innerText = "Status: Recording in progress... Do not close tab.";
    
    // Capture video from Canvas (30fps)
    const canvasStream = canvas.captureStream(30);
    
    // Combine Canvas Video + Audio tracks
    const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...window.audioStream.getAudioTracks()
    ]);

    // Initialize MediaRecorder (WebM format)
    mediaRecorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm; codecs=vp9' });

    mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordedChunks.push(event.data);
    };

    mediaRecorder.onstop = () => {
        statusText.innerText = "Status: Recording finished!";
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        downloadLink.href = url;
        downloadLink.style.display = 'block';
    };

    // Start recording and play audio automatically
    mediaRecorder.start();
    audioSource.currentTime = 0; // Start from beginning
    audioSource.play();
    bgVideo.play();
    
    recordBtn.innerText = "Stop Recording";
    playBtn.disabled = true;

    // Stop automatically when audio finishes
    audioSource.onended = () => {
        mediaRecorder.stop();
        audioSource.pause();
        bgVideo.pause();
        recordBtn.innerText = "Start Recording";
        playBtn.disabled = false;
    };
});
