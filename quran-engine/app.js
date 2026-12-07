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

let timeline = null;
let hasBg = false;
const motionEngine = new MotionEngine();

// BATCH SYSTEM SETUP
const batchJsonInput = document.getElementById('batchJsonInput');
const batchAudioInput = document.getElementById('batchAudioInput');
const batchBtn = document.getElementById('batchBtn');
let batchEngine = null;

// Handle Files
audioInput.addEventListener('change', (e) => {
    if (e.target.files[0]) audioSource.src = URL.createObjectURL(e.target.files[0]);
});
bgInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        if (file.type.startsWith('video')) { bgVideo.src = url; hasBg = 'video'; }
        else {
            const img = new Image(); img.src = url;
            img.onload = () => { hasBg = 'image'; window.bgImage = img; }
        }
    }
});
jsonInput.addEventListener('change', async (e) => {
    if (e.target.files[0]) {
        const text = await e.target.files[0].text();
        timeline = new TimelineEngine(audioSource, JSON.parse(text));
        statusText.innerText = "Status: Timeline loaded.";
    }
});

// BATCH SETUP
batchBtn.addEventListener('click', () => {
    const audioFiles = Array.from(batchAudioInput.files);
    const jsonFiles = Array.from(batchJsonInput.files);
    
    if (audioFiles.length !== jsonFiles.length || audioFiles.length === 0) {
        alert("Ensure equal number of Audio and JSON files are selected.");
        return;
    }

    batchEngine = new BatchQueue({
        audioSource: audioSource,
        setStatus: (s) => statusText.innerText = s,
        startRecording: () => recordBtn.click(),
        timeline: null,
        onRecordingComplete: null
    });

    // Pair them by sorting alphabetically (e.g., 083.mp3 with 083.json)
    audioFiles.sort((a,b) => a.name.localeCompare(b.name));
    jsonFiles.sort((a,b) => a.name.localeCompare(b.name));

    for(let i=0; i<audioFiles.length; i++) {
        batchEngine.addJob(audioFiles[i], jsonFiles[i]);
    }
    
    batchEngine.processNext();
});

// Drawing Loop
function drawFrame() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (hasBg === 'video' && bgVideo.readyState >= 3) motionEngine.draw(ctx, bgVideo, canvas.width, canvas.height);
    else if (hasBg === 'image' && window.bgImage) motionEngine.draw(ctx, window.bgImage, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, canvas.height - 600, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, canvas.height - 600, canvas.width, 600);

    let ar = " ", en = " ";
    if (timeline) {
        const v = timeline.getActiveVerse();
        if (v) { ar = v.arabic; en = v.english; }
    }

    ctx.fillStyle = "#d4af37"; ctx.font = "40px Arial"; ctx.textAlign = "center"; ctx.direction = "ltr";
    const enY = drawWrappedText(ctx, en, canvas.width/2, canvas.height - 100, 1600, 50);
    ctx.fillStyle = "#fff"; ctx.font = "80px 'Traditional Arabic', Arial"; ctx.direction = "rtl";
    drawWrappedText(ctx, ar, canvas.width/2, enY - 150, 1600, 100);

    requestAnimationFrame(drawFrame);
}
drawFrame();

// Recording Engine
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
    
    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([...canvasStream.getVideoTracks(), ...window.audioStream.getAudioTracks()]);
    const mediaRecorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm; codecs=vp9' });

    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    
    mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        downloadLink.href = URL.createObjectURL(blob);
        // Generate filename based on audio file
        downloadLink.download = `output_${Date.now()}.webm`;
        downloadLink.style.display = 'block';
        
        if (batchEngine && batchEngine.onRecordingComplete) batchEngine.onRecordingComplete();
    };

    mediaRecorder.start();
    audioSource.currentTime = 0;
    motionEngine.start();
    audioSource.play();
    bgVideo.play();
    recordBtn.disabled = true;

    audioSource.onended = () => {
        mediaRecorder.stop();
        audioSource.pause();
        bgVideo.pause();
        motionEngine.stop();
        recordBtn.disabled = false;
    };
});
