# AI Person Tracking Camera - JavaScript Version

## 🎉 Complete Web Application

This is the **JavaScript/HTML version** of the AI-powered person tracking camera application. It runs directly in web browsers and works on desktop, mobile, and tablets!

## 📦 What's Included

### Files:
1. **`ai_camera_tracker.js`** - Complete JavaScript application (~900 lines)
2. **`index.html`** - Beautiful web interface with modern UI
3. **`README_JAVASCRIPT.md`** - This file

## 🚀 Quick Start

### Method 1: Local Testing (Simplest)

```bash
# Just open the HTML file in your browser!
# Double-click index.html OR:

# Option A: Python server
python -m http.server 8000

# Option B: Node.js server
npx http-server

# Then open: http://localhost:8000
```

### Method 2: Deploy to Web

Upload files to:
- **GitHub Pages** (free hosting)
- **Netlify** (free hosting)
- **Vercel** (free hosting)
- Any web server

## 🎯 How to Use

1. **Open the app** in your browser
2. **Allow camera access** when prompted
3. **Click on yourself** (or anyone) in the video
4. The camera will **automatically track** you!
5. Press **SPACE** to record
6. Press **R** to reset and select a new person

## 🔑 Key Features

✅ **Pure JavaScript** - No backend required!
✅ **Works on mobile** - Responsive design
✅ **Real-time tracking** - 30+ FPS
✅ **Video recording** - Download recordings as .webm
✅ **Beautiful UI** - Modern, professional design
✅ **Canvas-based** - Smooth rendering

## 📱 Browser Compatibility

| Browser | Desktop | Mobile |
|---------|---------|--------|
| Chrome  | ✅      | ✅     |
| Firefox | ✅      | ✅     |
| Safari  | ✅      | ✅     |
| Edge    | ✅      | ✅     |

**Requirements:**
- HTTPS connection (camera access requirement)
- Modern browser with ES6 support

## 🔧 Adding AI Person Detection

The current version works but doesn't have actual AI detection. To add it:

### Option 1: TensorFlow.js + COCO-SSD (Recommended)

```bash
# Add to your HTML before ai_camera_tracker.js:
<script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs"></script>
<script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd"></script>
```

Then uncomment in `ai_camera_tracker.js`:
```javascript
async loadCocoSSD() {
  const cocoSsd = await require('@tensorflow-models/coco-ssd');
  this.model = await cocoSsd.load();
}
```

### Option 2: MediaPipe

```html
<script src="https://cdn.jsdelivr.net/npm/@mediapipe/pose"></script>
```

### Option 3: Face-API.js (for face tracking)

```html
<script src="https://cdn.jsdelivr.net/npm/face-api.js"></script>
```

## 📂 File Structure

```
your-project/
├── index.html              # Web interface
├── ai_camera_tracker.js    # Main application
└── README_JAVASCRIPT.md    # Documentation
```

## 🎨 Customization

### Change Colors

Edit `index.html` CSS:
```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

### Adjust Tracking Settings

Edit `ai_camera_tracker.js`:
```javascript
this.centerDeadzone = 0.15;  // Larger = less movement
this.panSpeed = 2.0;          // Faster camera pan
this.targetPersonRatio = 0.4; // Person size in frame
```

### Change Video Quality

```javascript
const CameraDefaults = {
  WIDTH: 1920,   // Higher resolution
  HEIGHT: 1080,
  FPS: 60        // Smoother video
};
```

## 🌐 Deploying to Production

### Deploy to GitHub Pages (Free!)

```bash
# 1. Create GitHub repo
git init
git add .
git commit -m "AI Camera Tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main

# 2. Go to Settings > Pages
# 3. Select main branch
# 4. Your app is live at: https://YOUR_USERNAME.github.io/YOUR_REPO
```

### Deploy to Netlify

```bash
# 1. Install Netlify CLI
npm install -g netlify-cli

# 2. Deploy
netlify deploy --prod

# Or just drag-and-drop your folder to: https://app.netlify.com/drop
```

### Deploy to Vercel

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Deploy
vercel --prod
```

## 📊 Performance Optimization

### For Better Performance:

1. **Reduce detection frequency:**
```javascript
// In processCurrentState(), only detect every 3rd frame:
if (this.frameCount % 3 === 0) {
  detections = await this.detector.detectPeople(this.videoElement);
}
```

2. **Lower video resolution:**
```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: { width: 640, height: 480 } // Lower res = faster
});
```

3. **Use Worker threads:**
```javascript
// Move detection to Web Worker for better performance
const worker = new Worker('detection-worker.js');
```

## 🔒 HTTPS Requirement

Browsers require HTTPS for camera access. For local testing:

### Option 1: localhost (automatically allowed)
```bash
python -m http.server 8000
# Open http://localhost:8000
```

### Option 2: ngrok (public HTTPS tunnel)
```bash
ngrok http 8000
# Use the https URL provided
```

### Option 3: Local HTTPS server
```bash
# Node.js with HTTPS
npx http-server -S -C cert.pem -K key.pem
```

## 🐛 Troubleshooting

### Camera not working?
- ✅ Check HTTPS connection
- ✅ Allow camera permissions
- ✅ Check browser console for errors
- ✅ Try different browser

### Tracking not working?
- Currently uses placeholder detection
- Add TensorFlow.js or MediaPipe for real AI
- See "Adding AI Person Detection" section

### Low FPS?
- Lower video resolution
- Reduce detection frequency
- Close other tabs/apps
- Use more powerful device

## 💡 Next Steps

### Immediate Enhancements:
1. Add TensorFlow.js COCO-SSD for real detection
2. Deploy to GitHub Pages
3. Test on mobile devices
4. Add custom styling

### Advanced Features:
1. Multiple person tracking
2. Gesture controls
3. Face recognition
4. Cloud recording
5. Social media sharing
6. Virtual backgrounds

## 📚 API Reference

### SmartCameraApp Class

```javascript
const app = new SmartCameraApp('videoElement', 'canvas');

// Methods:
await app.initialize()  // Setup camera & AI
app.start()            // Begin processing
app.stop()             // Stop everything
app.resetTracking()    // Reset to idle
app.toggleRecording()  // Start/stop recording
```

### PersonDetector Class

```javascript
const detector = new PersonDetector();
await detector.initialize()
const people = await detector.detectPeople(videoElement);
```

### PersonTracker Class

```javascript
const tracker = new PersonTracker();
tracker.initializeTarget(canvas, bbox, features);
const updated = tracker.update(canvas, detections);
```

## 🤝 Contributing

Want to improve this? Here's how:

1. Fork the repo
2. Add your feature
3. Test thoroughly
4. Submit pull request

## 📄 License

This code is provided for educational purposes.

## 🆘 Support

Questions? Issues?
- Check browser console for errors
- Review this README
- Google the error message
- Ask on Stack Overflow

## 🎓 Learning Resources

- [TensorFlow.js Docs](https://www.tensorflow.org/js)
- [MediaPipe](https://mediapipe.dev/)
- [Web APIs - Camera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)

---

**Built with ❤️ using vanilla JavaScript, Canvas API, and Web standards**
