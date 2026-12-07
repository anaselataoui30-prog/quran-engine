// DOM Elements
const canvas = document.getElementById('videoCanvas');
const ctx = canvas.getContext('2d');
const audioInput = document.getElementById('audioInput');
const bgInput = document.getElementById('bgInput');
const jsonInput = document.getElementById('jsonInput'); // We will add this input to HTML next step, it will fail silently for now
const playBtn = document.getElementById('playBtn');
const recordBtn = document.getElementById('recordBtn');
const downloadLink = document.getElementById('downloadLink');
const statusText = document.getElementById('status');

const audioSource = document.getElementById('audioSource');
const bgVideo = document.getElementById('bgVideo');

let isPlaying = false;
let hasAudio = false;
let hasBg = false;
let timeline = null; // Holds our TimelineEngine instance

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

// 2. Handle JSON Upload (Timeline Data)
document.body.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'jsonInput') {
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
    }
});

function updateUI() {
    if (hasAudio) {
        playBtn.disabled = false;
        recordBtn.disabled = false;
    }
}

// 3. Play/Pause Logic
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

// 4. Drawing Loop (Automated Text)
function drawFrame() {
    // Clear & Draw Background
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (hasBg === 'video' && bgVideo.readyState >= 3) {
        ctx.drawImage(bgVideo, 0, 0, canvas.width, canvas.height);
    } else if (hasBg === 'image' && window.bgImage) {
        ctx.drawImage(window.bgImage, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = "#222";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Dark gradient for readability
    const gradient = ctx.createLinearGradient(0, canvas.height - 400, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, canvas.height - 400, canvas.width, 400);

    // Fetch Active Verse from Timeline
    let arabicText = " ";
    let englishText = " ";

    if (timeline) {
        const activeVerse = timeline.getActiveVerse();
        if (activeVerse) {
            arabicText = activeVerse.arabic;
            englishText = activeVerse.english;
        }
    } else {
        // Fallback if no JSON is loaded
        arabicText = "Load JSON to sync verses...";
    }

    // Draw Arabic Text
    ctx.fillStyle = "#ffffff";
    ctx.font = "80px 'Traditional Arabic', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    // Use a text wrapper for long Arabic verses (basic version)
    ctx.fillText(arabicText, canvas.width/2, canvas.height - 180);

    // Draw English Text
    ctx.fillStyle = "#d4af37";
    ctx.font = "40px Arial, sans-serif";
    ctx.direction = "ltr";
    ctx.fillText(englishText, canvas.width/2, canvas.height - 90);

    requestAnimationFrame(drawFrame);
}
drawFrame();

// 5. Recording Engine (Unchanged from previous version)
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
