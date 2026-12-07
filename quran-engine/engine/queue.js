class BatchQueue {
    constructor(appInterface) {
        this.app = appInterface;
        this.queue = [];
        this.isProcessing = false;
    }

    addJob(audioFile, jsonFile) {
        this.queue.push({ audioFile, jsonFile });
    }

    clear() {
        this.queue = [];
    }

    async processNext() {
        if (this.isProcessing || this.queue.length === 0) return;
        
        this.isProcessing = true;
        const job = this.queue.shift();
        
        this.app.setStatus(`Batch: Processing ${job.audioFile.name}...`);
        
        // Load Audio
        this.app.audioSource.src = URL.createObjectURL(job.audioFile);
        await new Promise(r => this.app.audioSource.oncanplaythrough = r);
        
        // Load JSON
        const text = await job.jsonFile.text();
        const jsonData = JSON.parse(text);
        this.app.timeline = new TimelineEngine(this.app.audioSource, jsonData);
        
        // Trigger Recording
        this.app.startRecording();
        
        // Wait for recording to finish (the app handles the onended event)
        return new Promise((resolve) => {
            this.app.onRecordingComplete = () => {
                this.isProcessing = false;
                this.processNext(); // Trigger next
                resolve();
            };
        });
    }
}
