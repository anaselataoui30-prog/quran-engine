const audioInput = document.getElementById('audioInput');
const audioPlayer = document.getElementById('audioPlayer');
const arabicInput = document.getElementById('arabicInput');
const englishInput = document.getElementById('englishInput');
const loadTextBtn = document.getElementById('loadTextBtn');
const markBtn = document.getElementById('markBtn');
const exportBtn = document.getElementById('exportBtn');
const currentVerseDisplay = document.getElementById('currentVerseDisplay');

let verses = [];
let currentIndex = 0;
let lastTime = 0.0;

audioInput.addEventListener('change', (e) => {
    if (e.target.files[0]) audioPlayer.src = URL.createObjectURL(e.target.files[0]);
});

loadTextBtn.addEventListener('click', () => {
    const arLines = arabicInput.value.split('\n').filter(l => l.trim() !== '');
    const enLines = englishInput.value.split('\n').filter(l => l.trim() !== '');
    
    if (arLines.length !== enLines.length) {
        alert("Error: Arabic and English lines must match in quantity.");
        return;
    }
    
    verses = arLines.map((ar, i) => ({
        start: 0,
        end: 0,
        arabic: ar.trim(),
        english: enLines[i].trim()
    }));

    currentIndex = 0;
    lastTime = 0.0;
    markBtn.disabled = false;
    exportBtn.disabled = true;
    updateDisplay();
});

function updateDisplay() {
    if (currentIndex < verses.length) {
        currentVerseDisplay.innerHTML = `<strong>Verse ${currentIndex + 1}/${verses.length}:</strong><br>${verses[currentIndex].arabic}`;
    } else {
        currentVerseDisplay.innerHTML = "<strong>All verses marked! Click Export.</strong>";
        markBtn.disabled = true;
        exportBtn.disabled = false;
    }
}

function markTimestamp() {
    if (currentIndex >= verses.length || audioPlayer.paused) return;
    
    const currentTime = audioPlayer.currentTime;
    verses[currentIndex].start = lastTime;
    verses[currentIndex].end = currentTime;
    lastTime = currentTime;
    
    currentIndex++;
    updateDisplay();
}

markBtn.addEventListener('click', markTimestamp);

// Listen for Spacebar
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !markBtn.disabled) {
        e.preventDefault();
        markTimestamp();
    }
});

exportBtn.addEventListener('click', () => {
    if (verses.length > 0 && currentIndex >= verses.length) {
        // Fix the very last verse end time to match audio total duration
        verses[verses.length - 1].end = audioPlayer.duration;
        
        const data = { verses: verses };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'verses.json';
        a.click();
    }
});
