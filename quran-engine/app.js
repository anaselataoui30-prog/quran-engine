// DOM Elements
const canvas = document.getElementById('videoCanvas');
const ctx = canvas.getContext('2d');
const audioInput = document.getElementById('audioInput');
const bgInput = document.getElementById('bgInput');
const playBtn = document.getElementById('playBtn');
const recordBtn = document.getElementById('recordBtn');
const statusText = document.getElementById('status');

const audioSource = document.getElementById('audioSource');
const bgVideo = document.getElementById('bgVideo');

let isPlaying = false;
let hasAudio = false;
let hasBg = false;

// 1. Handle Audio Upload
audioInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        audioSource.src = url;
        hasAudio = true;
        updateUI();
        statusText.innerText = "Status: Audio loaded.";
    }
});

// 2. Handle Background Upload
bgInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        
        if (file.type.startsWith('video')) {
            bgVideo.src = url;
            hasBg = 'video';
        } else {
            // It's an image, we'll draw it directly in the loop
            const img = new Image();
            img.src = url;
            img.onload = () => {
                hasBg = 'image';
                window.bgImage = img; // Store globally for the draw loop
            }
        }
        updateUI();
        statusText.innerText = "Status: Background loaded.";
    }
});

// 3. Enable/Disable Buttons
function updateUI() {
    if (hasAudio) {
        playBtn.disabled = false;
        recordBtn.disabled = false;
    }
}

// 4. Play/Pause Logic
playBtn.addEventListener('click', () => {
    if (isPlaying) {
        audioSource.pause();
        bgVideo.pause();
        playBtn.innerText = "Play Audio";
    } else {
        audioSource.play();
        bgVideo.play();
        playBtn.innerText = "Pause Audio";
    }
    isPlaying = !isPlaying;
});

// 5. The Drawing Loop (This is where the magic happens)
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
        // Fallback placeholder
        ctx.fillStyle = "#222";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#555";
        ctx.font = "40px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("No Background Loaded", canvas.width/2, canvas.height/2);
    }

    // Draw Test Text (We will make this dynamic later)
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, canvas.height - 200, canvas.width, 200); // Bottom banner
    
    ctx.fillStyle = "#fff";
    ctx.font = "60px 'Traditional Arabic', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", canvas.width/2, canvas.height - 100);

    // Loop
    requestAnimationFrame(drawFrame);
}

// Start drawing loop immediately
drawFrame();

// 6. Recording Logic Placeholder
recordBtn.addEventListener('click', () => {
    statusText.innerText = "Status: Recording logic coming in the next step...";
    // We will add MediaRecorder here next
});
