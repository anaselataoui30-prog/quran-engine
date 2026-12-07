class TimelineEngine {
    constructor(audioElement, jsonData) {
        this.audio = audioElement;
        this.verses = jsonData.verses || [];
        this.currentVerseIndex = -1;
    }

    // Returns the active verse object based on current audio time
    getActiveVerse() {
        const time = this.audio.currentTime;
        
        for (let i = 0; i < this.verses.length; i++) {
            const v = this.verses[i];
            if (time >= v.start && time < v.end) {
                if (this.currentVerseIndex !== i) {
                    this.currentVerseIndex = i; // Track state change
                }
                return v;
            }
        }
        
        // If audio is past the last verse or before the first
        if (this.verses.length > 0 && time >= this.verses[this.verses.length - 1].end) {
            return this.verses[this.verses.length - 1];
        }
        
        return null;
    }
}
