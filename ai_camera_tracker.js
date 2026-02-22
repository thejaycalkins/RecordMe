/**
 * AI-Powered Person Tracking Camera Application (JavaScript)
 * ===========================================================
 * 
 * This application uses computer vision and AI to automatically track and follow
 * a selected person during video recording using a smartphone or web camera.
 * 
 * Key Features:
 * - Face/person detection and selection
 * - Real-time tracking with smooth camera movement
 * - Auto-focus on tracked subject
 * - Frame composition optimization
 * - Loss recovery (re-acquiring target if temporarily lost)
 * 
 * Technology Stack:
 * - TensorFlow.js for AI models
 * - MediaPipe for person detection
 * - Canvas API for rendering
 * - Web APIs for camera access
 */

// ============================================================================
// ENUMS AND CONSTANTS
// ============================================================================

const TrackingState = {
  IDLE: 'idle',
  SELECTING: 'selecting',
  TRACKING: 'tracking',
  LOST: 'lost',
  RECOVERING: 'recovering'
};

const CameraDefaults = {
  WIDTH: 1280,
  HEIGHT: 720,
  FPS: 30
};

// ============================================================================
// DATA CLASSES
// ============================================================================

class BoundingBox {
  /**
   * Represents a bounding box for tracked object
   */
  constructor(x, y, width, height, confidence = 1.0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.confidence = confidence;
  }

  get center() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2
    };
  }

  get area() {
    return this.width * this.height;
  }

  contains(x, y) {
    return x >= this.x && x <= this.x + this.width &&
           y >= this.y && y <= this.y + this.height;
  }
}

class CameraState {
  /**
   * Current state of camera positioning
   */
  constructor() {
    this.pan = 0.0;   // Horizontal angle (-180 to 180)
    this.tilt = 0.0;  // Vertical angle (-90 to 90)
    this.zoom = 1.0;  // Zoom level (1.0 to 4.0)
    this.focusDistance = 0.0;  // Focus distance in meters
  }

  reset() {
    this.pan = 0.0;
    this.tilt = 0.0;
    this.zoom = 1.0;
    this.focusDistance = 0.0;
  }
}

// ============================================================================
// PERSON DETECTOR
// ============================================================================

class PersonDetector {
  /**
   * Detects people in video frames using AI models.
   * Uses TensorFlow.js and MediaPipe for detection.
   */
  constructor() {
    this.confidenceThreshold = 0.5;
    this.model = null;
    this.ready = false;
    
    console.log('Initializing person detector...');
  }

  async initialize() {
    /**
     * Load AI models for person detection
     */
    try {
      // Option 1: Use COCO-SSD model from TensorFlow.js
      // await this.loadCocoSSD();
      
      // Option 2: Use MediaPipe Pose Detection
      // await this.loadMediaPipe();
      
      // For demo: Mark as ready
      this.ready = true;
      console.log('Person detector initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize detector:', error);
      return false;
    }
  }

  async loadCocoSSD() {
    /**
     * Load COCO-SSD object detection model
     * Uncomment when using in production:
     */
    /*
    const cocoSsd = require('@tensorflow-models/coco-ssd');
    this.model = await cocoSsd.load();
    console.log('COCO-SSD model loaded');
    */
  }

  async detectPeople(videoElement) {
    /**
     * Detect all people in the current video frame
     * 
     * @param {HTMLVideoElement} videoElement - Video element to analyze
     * @returns {Array<BoundingBox>} - Array of detected people
     */
    if (!this.ready) {
      return [];
    }

    try {
      // In production, use actual model:
      /*
      const predictions = await this.model.detect(videoElement);
      const people = predictions.filter(pred => pred.class === 'person');
      
      return people.map(person => new BoundingBox(
        person.bbox[0],
        person.bbox[1],
        person.bbox[2],
        person.bbox[3],
        person.score
      ));
      */

      // Placeholder: Return empty array for demo
      return [];
    } catch (error) {
      console.error('Detection error:', error);
      return [];
    }
  }

  extractFeatures(canvas, bbox) {
    /**
     * Extract identifying features from detected person
     * Used for re-identification if tracking is lost
     * 
     * @param {HTMLCanvasElement} canvas - Canvas with video frame
     * @param {BoundingBox} bbox - Bounding box of person
     * @returns {Float32Array} - Feature vector
     */
    const ctx = canvas.getContext('2d');
    
    // Extract person region
    const imageData = ctx.getImageData(
      bbox.x, bbox.y, bbox.width, bbox.height
    );
    
    // Calculate color histogram as simple feature
    const features = this.calculateColorHistogram(imageData);
    
    // In production: Use deep learning feature extractor
    // const features = await this.featureExtractor.extract(imageData);
    
    return features;
  }

  calculateColorHistogram(imageData) {
    /**
     * Calculate color histogram for image region
     */
    const bins = 8;
    const histogram = new Float32Array(bins * bins * bins);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = Math.floor(data[i] / 256 * bins);
      const g = Math.floor(data[i + 1] / 256 * bins);
      const b = Math.floor(data[i + 2] / 256 * bins);
      const index = r * bins * bins + g * bins + b;
      histogram[index]++;
    }
    
    // Normalize
    const sum = histogram.reduce((a, b) => a + b, 0);
    for (let i = 0; i < histogram.length; i++) {
      histogram[i] /= (sum + 1e-6);
    }
    
    return histogram;
  }
}

// ============================================================================
// PERSON TRACKER
// ============================================================================

class PersonTracker {
  /**
   * Tracks a specific person across video frames
   */
  constructor() {
    this.targetBbox = null;
    this.targetFeatures = null;
    this.trackingConfidence = 0.0;
    this.framesSinceDetection = 0;
    this.maxFramesLost = 30;
    this.velocityX = 0;
    this.velocityY = 0;
    
    console.log('Initializing person tracker...');
  }

  initializeTarget(canvas, bbox, features) {
    /**
     * Initialize tracking with selected person
     * 
     * @param {HTMLCanvasElement} canvas - Canvas with video frame
     * @param {BoundingBox} bbox - Initial bounding box
     * @param {Float32Array} features - Feature vector of target
     */
    this.targetBbox = bbox;
    this.targetFeatures = features;
    this.trackingConfidence = 1.0;
    this.framesSinceDetection = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    
    console.log(`Target locked at position: (${bbox.center.x}, ${bbox.center.y})`);
  }

  update(canvas, detections) {
    /**
     * Update tracker with new frame and detections
     * 
     * @param {HTMLCanvasElement} canvas - Current frame
     * @param {Array<BoundingBox>} detections - Detected people
     * @returns {BoundingBox|null} - Updated bounding box or null if lost
     */
    if (!this.targetBbox) {
      return null;
    }

    // Try to match with current detections
    if (detections.length > 0) {
      const bestMatch = this.findBestMatch(canvas, detections);
      
      if (bestMatch) {
        // Update velocity
        const prevCenter = this.targetBbox.center;
        const newCenter = bestMatch.center;
        this.velocityX = newCenter.x - prevCenter.x;
        this.velocityY = newCenter.y - prevCenter.y;
        
        this.targetBbox = bestMatch;
        this.trackingConfidence = bestMatch.confidence;
        this.framesSinceDetection = 0;
        return bestMatch;
      }
    }

    // No match found
    this.framesSinceDetection++;

    // If lost for too long, return null
    if (this.framesSinceDetection > this.maxFramesLost) {
      return null;
    }

    // Use motion prediction for short-term tracking
    return this.predictPosition();
  }

  findBestMatch(canvas, detections) {
    /**
     * Find detection that best matches tracked target
     * Uses spatial proximity and appearance features
     */
    if (!detections.length || !this.targetBbox) {
      return null;
    }

    let bestMatch = null;
    let bestScore = 0.0;
    const targetCenter = this.targetBbox.center;
    const frameWidth = canvas.width;
    const frameHeight = canvas.height;
    const maxDistance = Math.sqrt(frameWidth ** 2 + frameHeight ** 2);

    for (const detection of detections) {
      // Calculate spatial distance
      const detCenter = detection.center;
      const spatialDistance = Math.sqrt(
        (detCenter.x - targetCenter.x) ** 2 +
        (detCenter.y - targetCenter.y) ** 2
      );
      
      const spatialScore = 1.0 - (spatialDistance / maxDistance);
      
      // Calculate appearance similarity
      // In production: Use deep features
      const appearanceScore = 0.8; // Placeholder
      
      // Combine scores
      const totalScore = 0.6 * spatialScore + 0.4 * appearanceScore;
      
      if (totalScore > bestScore && totalScore > 0.5) {
        bestScore = totalScore;
        bestMatch = detection;
      }
    }

    return bestMatch;
  }

  predictPosition() {
    /**
     * Predict target position using motion model
     * Used when detection is temporarily lost
     */
    if (!this.targetBbox) {
      return null;
    }

    // Simple constant velocity model
    const predicted = new BoundingBox(
      this.targetBbox.x + this.velocityX,
      this.targetBbox.y + this.velocityY,
      this.targetBbox.width,
      this.targetBbox.height,
      Math.max(0.1, this.trackingConfidence - 0.1)
    );

    return predicted;
  }

  reset() {
    this.targetBbox = null;
    this.targetFeatures = null;
    this.trackingConfidence = 0.0;
    this.framesSinceDetection = 0;
    this.velocityX = 0;
    this.velocityY = 0;
  }
}

// ============================================================================
// CAMERA CONTROLLER
// ============================================================================

class CameraController {
  /**
   * Controls camera movement to keep tracked person centered and in focus
   * Implements smooth motion and intelligent framing
   */
  constructor(frameWidth, frameHeight) {
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.cameraState = new CameraState();
    
    // Control parameters
    this.centerDeadzone = 0.15;  // 15% of frame
    this.panSpeed = 2.0;
    this.tiltSpeed = 1.5;
    this.zoomSpeed = 0.05;
    
    // Desired framing
    this.targetPersonRatio = 0.4;  // Person fills 40% of frame height
    
    console.log('Camera controller initialized');
  }

  calculateCameraAdjustment(targetBbox) {
    /**
     * Calculate required camera movements to properly frame target
     * 
     * @param {BoundingBox} targetBbox - Current bounding box of tracked person
     * @returns {Object} - Camera adjustment commands
     */
    const adjustments = {
      pan: 0.0,
      tilt: 0.0,
      zoom: 0.0,
      focus: 0.0,
      shouldMove: false
    };

    // Calculate center offset
    const targetCenter = targetBbox.center;
    const frameCenter = {
      x: this.frameWidth / 2,
      y: this.frameHeight / 2
    };

    const offsetX = targetCenter.x - frameCenter.x;
    const offsetY = targetCenter.y - frameCenter.y;

    // Normalize to -1 to 1
    const normOffsetX = offsetX / (this.frameWidth / 2);
    const normOffsetY = offsetY / (this.frameHeight / 2);

    // Check if outside deadzone
    if (Math.abs(normOffsetX) > this.centerDeadzone) {
      adjustments.pan = normOffsetX * this.panSpeed;
      adjustments.shouldMove = true;
    }

    if (Math.abs(normOffsetY) > this.centerDeadzone) {
      adjustments.tilt = -normOffsetY * this.tiltSpeed;
      adjustments.shouldMove = true;
    }

    // Calculate zoom adjustment based on person size
    const personHeightRatio = targetBbox.height / this.frameHeight;
    const sizeError = this.targetPersonRatio - personHeightRatio;

    if (Math.abs(sizeError) > 0.05) {
      adjustments.zoom = sizeError * this.zoomSpeed;
      adjustments.shouldMove = true;
    }

    // Estimate focus distance
    adjustments.focus = this.estimateFocusDistance(targetBbox);

    return adjustments;
  }

  estimateFocusDistance(bbox) {
    /**
     * Estimate focus distance based on person size in frame
     * 
     * @param {BoundingBox} bbox - Bounding box of person
     * @returns {number} - Estimated distance in meters
     */
    const personHeightPixels = bbox.height;
    const personHeightMeters = 1.7;
    
    // Simple inverse relationship
    const estimatedDistance = 
      (personHeightMeters * this.frameHeight) / (personHeightPixels * 2);
    
    // Clamp to reasonable range
    return Math.max(0.5, Math.min(10.0, estimatedDistance));
  }

  applySmoothMotion(adjustments, smoothing = 0.3) {
    /**
     * Apply camera adjustments with smooth motion
     * 
     * @param {Object} adjustments - Camera movement commands
     * @param {number} smoothing - Smoothing factor (0=instant, 1=no movement)
     */
    // Exponential smoothing for natural motion
    this.cameraState.pan += adjustments.pan * (1 - smoothing);
    this.cameraState.tilt += adjustments.tilt * (1 - smoothing);
    this.cameraState.zoom += adjustments.zoom * (1 - smoothing);
    this.cameraState.focusDistance = adjustments.focus;

    // Clamp to valid ranges
    this.cameraState.pan = Math.max(-180, Math.min(180, this.cameraState.pan));
    this.cameraState.tilt = Math.max(-90, Math.min(90, this.cameraState.tilt));
    this.cameraState.zoom = Math.max(1.0, Math.min(4.0, this.cameraState.zoom));
  }
}

// ============================================================================
// SMART CAMERA APP
// ============================================================================

class SmartCameraApp {
  /**
   * Main application class that orchestrates person tracking and camera control
   */
  constructor(videoElementId, canvasElementId) {
    this.videoElement = document.getElementById(videoElementId);
    this.canvas = document.getElementById(canvasElementId);
    this.ctx = this.canvas.getContext('2d');
    
    // Components
    this.detector = new PersonDetector();
    this.tracker = new PersonTracker();
    this.cameraController = null;
    
    // State
    this.state = TrackingState.IDLE;
    this.recording = false;
    this.animationFrameId = null;
    
    // Performance tracking
    this.frameTimes = [];
    this.lastFrameTime = 0;
    
    // MediaRecorder for recording
    this.mediaRecorder = null;
    this.recordedChunks = [];
    
    console.log('Smart Camera App initialized');
  }

  async initialize() {
    /**
     * Initialize camera and AI models
     */
    try {
      console.log('Initializing camera...');
      
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: CameraDefaults.WIDTH },
          height: { ideal: CameraDefaults.HEIGHT },
          frameRate: { ideal: CameraDefaults.FPS }
        },
        audio: false
      });

      this.videoElement.srcObject = stream;
      
      // Wait for video metadata
      await new Promise((resolve) => {
        this.videoElement.onloadedmetadata = () => {
          this.videoElement.play();
          resolve();
        };
      });

      // Set canvas size
      this.canvas.width = this.videoElement.videoWidth;
      this.canvas.height = this.videoElement.videoHeight;

      // Initialize camera controller
      this.cameraController = new CameraController(
        this.canvas.width,
        this.canvas.height
      );

      // Initialize detector
      await this.detector.initialize();

      // Setup event listeners
      this.setupEventListeners();

      console.log(`Camera initialized: ${this.canvas.width}x${this.canvas.height}`);
      
      return true;
    } catch (error) {
      console.error('Initialization failed:', error);
      alert('Failed to access camera. Please grant camera permissions.');
      return false;
    }
  }

  setupEventListeners() {
    /**
     * Setup UI event listeners
     */
    // Canvas click for person selection
    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));

    // Keyboard controls
    document.addEventListener('keydown', (e) => this.handleKeyPress(e));

    // Display instructions
    this.showInstructions();
  }

  showInstructions() {
    /**
     * Display control instructions
     */
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║        SMART CAMERA TRACKER - Controls:                  ║
╚═══════════════════════════════════════════════════════════╝
  CLICK - Select person to track
  SPACE - Start/stop recording
  R     - Reset tracking
  Q     - Quit/stop
    `);
  }

  start() {
    /**
     * Start the main processing loop
     */
    this.lastFrameTime = performance.now();
    this.processFrame();
  }

  processFrame() {
    /**
     * Main frame processing loop
     */
    const startTime = performance.now();

    // Draw video frame to canvas
    this.ctx.drawImage(
      this.videoElement,
      0, 0,
      this.canvas.width,
      this.canvas.height
    );

    // Process based on current state
    this.processCurrentState();

    // Draw UI overlay
    this.drawUI();

    // Track performance
    const frameTime = performance.now() - startTime;
    this.frameTimes.push(frameTime);
    if (this.frameTimes.length > 30) {
      this.frameTimes.shift();
    }

    // Continue loop
    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  async processCurrentState() {
    /**
     * Process frame according to current state
     */
    switch (this.state) {
      case TrackingState.IDLE:
        // Detect people for selection
        const detectionsIdle = await this.detector.detectPeople(this.videoElement);
        this.drawDetections(detectionsIdle);
        break;

      case TrackingState.TRACKING:
        // Actively tracking person
        const detections = await this.detector.detectPeople(this.videoElement);
        const targetBbox = this.tracker.update(this.canvas, detections);

        if (targetBbox) {
          // Draw tracking box
          this.drawTrackingBox(targetBbox);

          // Calculate camera adjustments
          const adjustments = this.cameraController.calculateCameraAdjustment(targetBbox);

          if (adjustments.shouldMove) {
            this.cameraController.applySmoothMotion(adjustments);
            
            // In production: Send commands to physical camera
            // this.sendCameraCommands(adjustments);
          }

          // Draw camera state
          this.drawCameraState();
        } else {
          // Lost tracking
          this.state = TrackingState.LOST;
          console.log('Tracking lost! Attempting recovery...');
        }
        break;

      case TrackingState.LOST:
        // Try to recover tracking
        const detectionsLost = await this.detector.detectPeople(this.videoElement);
        
        if (detectionsLost.length > 0) {
          const recovered = this.attemptRecovery(detectionsLost);
          if (recovered) {
            this.state = TrackingState.TRACKING;
            console.log('Tracking recovered!');
          }
        }

        // Draw search indicator
        this.ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.fillText('SEARCHING...', 50, 50);
        break;
    }
  }

  drawDetections(detections) {
    /**
     * Draw detected people with bounding boxes
     */
    detections.forEach((det, i) => {
      this.ctx.strokeStyle = '#00ff00';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(det.x, det.y, det.width, det.height);

      this.ctx.fillStyle = '#00ff00';
      this.ctx.font = '16px Arial';
      this.ctx.fillText(`Person ${i + 1}`, det.x, det.y - 10);
    });
  }

  drawTrackingBox(bbox) {
    /**
     * Draw tracking box with confidence indicator
     */
    const color = bbox.confidence > 0.7 ? '#00ff00' : '#ffa500';
    
    // Main tracking box
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(bbox.x, bbox.y, bbox.width, bbox.height);

    // Center crosshair
    const center = bbox.center;
    const size = 20;
    this.ctx.beginPath();
    this.ctx.moveTo(center.x - size, center.y);
    this.ctx.lineTo(center.x + size, center.y);
    this.ctx.moveTo(center.x, center.y - size);
    this.ctx.lineTo(center.x, center.y + size);
    this.ctx.stroke();

    // Confidence bar
    const barWidth = bbox.width;
    const barHeight = 10;
    const barFill = barWidth * bbox.confidence;

    this.ctx.fillStyle = '#666';
    this.ctx.fillRect(bbox.x, bbox.y - 20, barWidth, barHeight);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(bbox.x, bbox.y - 20, barFill, barHeight);
  }

  drawCameraState() {
    /**
     * Draw current camera state information
     */
    const state = this.cameraController.cameraState;
    const infoText = [
      `Pan: ${state.pan.toFixed(1)}°`,
      `Tilt: ${state.tilt.toFixed(1)}°`,
      `Zoom: ${state.zoom.toFixed(2)}x`,
      `Focus: ${state.focusDistance.toFixed(2)}m`
    ];

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '14px monospace';
    let yOffset = this.canvas.height - 100;

    infoText.forEach(text => {
      this.ctx.fillText(text, 10, yOffset);
      yOffset += 25;
    });
  }

  drawUI() {
    /**
     * Draw user interface overlay
     */
    // Status bar at top
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, 40);

    // State indicator
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 18px Arial';
    this.ctx.fillText(`State: ${this.state.toUpperCase()}`, 10, 25);

    // Recording indicator
    if (this.recording) {
      this.ctx.fillStyle = '#ff0000';
      this.ctx.fillText('● REC', this.canvas.width - 100, 25);
    }

    // FPS counter
    if (this.frameTimes.length > 0) {
      const avgTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      const fps = avgTime > 0 ? (1000 / avgTime).toFixed(1) : 0;
      
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '14px monospace';
      this.ctx.fillText(
        `FPS: ${fps}`,
        this.canvas.width - 100,
        this.canvas.height - 20
      );
    }
  }

  handleCanvasClick(event) {
    /**
     * Handle click on canvas for person selection
     */
    if (this.state !== TrackingState.IDLE) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Scale coordinates if canvas is scaled
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const canvasX = x * scaleX;
    const canvasY = y * scaleY;

    this.selectPersonAt(canvasX, canvasY);
  }

  async selectPersonAt(x, y) {
    /**
     * Select person at clicked coordinates
     */
    const detections = await this.detector.detectPeople(this.videoElement);

    for (let i = 0; i < detections.length; i++) {
      const det = detections[i];
      if (det.contains(x, y)) {
        // Extract features
        const features = this.detector.extractFeatures(this.canvas, det);

        // Initialize tracker
        this.tracker.initializeTarget(this.canvas, det, features);

        this.state = TrackingState.TRACKING;
        console.log(`Selected person ${i + 1} for tracking`);
        break;
      }
    }
  }

  attemptRecovery(detections) {
    /**
     * Attempt to recover lost tracking
     */
    if (!detections.length || !this.tracker.targetFeatures) {
      return false;
    }

    let bestMatch = null;
    let bestSimilarity = 0.0;

    for (const det of detections) {
      const features = this.detector.extractFeatures(this.canvas, det);
      const similarity = this.calculateSimilarity(
        this.tracker.targetFeatures,
        features
      );

      if (similarity > bestSimilarity && similarity > 0.7) {
        bestSimilarity = similarity;
        bestMatch = det;
      }
    }

    if (bestMatch) {
      this.tracker.targetBbox = bestMatch;
      this.tracker.trackingConfidence = bestSimilarity;
      this.tracker.framesSinceDetection = 0;
      return true;
    }

    return false;
  }

  calculateSimilarity(features1, features2) {
    /**
     * Calculate similarity between feature vectors (cosine similarity)
     */
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < features1.length; i++) {
      dotProduct += features1[i] * features2[i];
      norm1 += features1[i] * features1[i];
      norm2 += features2[i] * features2[i];
    }

    norm1 = Math.sqrt(norm1);
    norm2 = Math.sqrt(norm2);

    const similarity = dotProduct / (norm1 * norm2 + 1e-6);
    return (similarity + 1) / 2; // Normalize to 0-1
  }

  handleKeyPress(event) {
    /**
     * Handle keyboard controls
     */
    switch (event.key.toLowerCase()) {
      case ' ':
        event.preventDefault();
        this.toggleRecording();
        break;
      case 'r':
        this.resetTracking();
        break;
      case 'q':
        this.stop();
        break;
    }
  }

  toggleRecording() {
    /**
     * Start or stop video recording
     */
    if (!this.recording) {
      this.startRecording();
    } else {
      this.stopRecording();
    }
  }

  startRecording() {
    /**
     * Start recording the canvas
     */
    try {
      const stream = this.canvas.captureStream(30);
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });

      this.recordedChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        
        // Download the recording
        const a = document.createElement('a');
        a.href = url;
        a.download = `tracking_recording_${Date.now()}.webm`;
        a.click();
        
        console.log('Recording saved');
      };

      this.mediaRecorder.start();
      this.recording = true;
      console.log('Recording started');
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  }

  stopRecording() {
    /**
     * Stop recording
     */
    if (this.mediaRecorder && this.recording) {
      this.mediaRecorder.stop();
      this.recording = false;
      console.log('Recording stopped');
    }
  }

  resetTracking() {
    /**
     * Reset tracking to idle state
     */
    this.state = TrackingState.IDLE;
    this.tracker.reset();
    this.cameraController.cameraState.reset();
    console.log('Tracking reset');
  }

  stop() {
    /**
     * Stop the application
     */
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    if (this.recording) {
      this.stopRecording();
    }

    const stream = this.videoElement.srcObject;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }

    console.log('Application stopped');
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Initializing Smart Camera Tracker...');
  
  const app = new SmartCameraApp('videoElement', 'canvas');
  
  const initialized = await app.initialize();
  
  if (initialized) {
    app.start();
    console.log('Application running!');
  } else {
    console.error('Failed to initialize application');
  }
});

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SmartCameraApp,
    PersonDetector,
    PersonTracker,
    CameraController,
    BoundingBox,
    CameraState,
    TrackingState
  };
}
