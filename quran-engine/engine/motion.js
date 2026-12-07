class MotionEngine {
    constructor() {
        this.startTime = 0;
        this.isActive = false;
    }

    start() {
        this.startTime = performance.now();
        this.isActive = true;
    }

    stop() {
        this.isActive = false;
    }

    // Draws an image or video with a slow zoom and pan effect
    draw(ctx, source, canvasWidth, canvasHeight, isVideo = false) {
        if (!this.isActive) {
            // If not playing, draw static
            ctx.drawImage(source, 0, 0, canvasWidth, canvasHeight);
            return;
        }

        const time = (performance.now() - this.startTime) / 1000; // time in seconds

        // Define the motion path: 
        // Slow zoom in from 1.0 to 1.15 over 300 seconds (5 minutes)
        // Slow pan from center to slightly up and right
        const zoom = 1.0 + (time * 0.0005); 
        const panX = time * -0.2; // Move left slightly
        const panY = time * -0.1; // Move up slightly

        ctx.save();
        
        // Move the center point of the canvas to the center of the view
        ctx.translate(canvasWidth / 2, canvasHeight / 2);
        
        // Apply zoom and pan
        ctx.scale(zoom, zoom);
        ctx.translate(panX, panY);
        
        // Draw the image/video centered
        // Add a tiny buffer (+2) to prevent edge clipping during pan
        ctx.drawImage(source, -canvasWidth / 2 - 2, -canvasHeight / 2 - 2, canvasWidth + 4, canvasHeight + 4);
        
        ctx.restore();
    }
}
