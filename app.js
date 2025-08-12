import { FilesetResolver, HandLandmarker, DrawingUtils } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.2";

const videoElement = document.getElementById("video");
const overlayCanvas = document.getElementById("overlayCanvas");
const overlayCtx = overlayCanvas.getContext("2d");
const drawCanvas = document.getElementById("drawCanvas");
const drawCtx = drawCanvas.getContext("2d");

const penColorInput = document.getElementById("penColor");
const penSizeInput = document.getElementById("penSize");
const clearBtn = document.getElementById("clearBtn");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");
const landmarksToggle = document.getElementById("landmarksToggle");
const smoothToggle = document.getElementById("smoothToggle");

let handLandmarker = null;
let lastVideoTime = -1;
let running = false;

let isPinching = false;
let lastPoint = null; // {x, y}
let smoothedPoint = null; // {x, y}

// Smoothing factor for exponential smoothing [0..1]. Lower -> more smoothing
const SMOOTHING_ALPHA = 0.35;

function setStatus(message) {
  statusEl.textContent = message;
}

function resizeCanvasesToVideo() {
  const rect = videoElement.getBoundingClientRect();
  const width = Math.floor(rect.width);
  const height = Math.floor(rect.height);

  for (const c of [overlayCanvas, drawCanvas]) {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    c.style.width = width + "px";
    c.style.height = height + "px";
    c.width = Math.floor(width * dpr);
    c.height = Math.floor(height * dpr);
  }

  // Scale contexts for HiDPI
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

async function setupCamera() {
  const constraints = {
    audio: false,
    video: {
      facingMode: "user",
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30, max: 60 }
    }
  };

  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  videoElement.srcObject = stream;

  await new Promise(resolve => {
    videoElement.onloadedmetadata = () => resolve();
  });

  videoElement.play();
  requestAnimationFrame(() => {
    resizeCanvasesToVideo();
  });
}

async function setupHandLandmarker() {
  const filesetResolver = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.2/wasm"
  );

  handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
    },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
}

function getCanvasPointFromLandmark(landmark) {
  const rect = overlayCanvas.getBoundingClientRect();
  return {
    x: landmark.x * rect.width,
    y: landmark.y * rect.height
  };
}

function distance(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.hypot(dx, dy);
}

function smoothPoint(newPoint) {
  if (!smoothedPoint || !smoothToggle.checked) return { ...newPoint };
  return {
    x: smoothedPoint.x * (1 - SMOOTHING_ALPHA) + newPoint.x * SMOOTHING_ALPHA,
    y: smoothedPoint.y * (1 - SMOOTHING_ALPHA) + newPoint.y * SMOOTHING_ALPHA
  };
}

function drawLine(from, to) {
  drawCtx.strokeStyle = penColorInput.value;
  drawCtx.lineWidth = Number(penSizeInput.value);
  drawCtx.lineJoin = "round";
  drawCtx.lineCap = "round";

  drawCtx.beginPath();
  drawCtx.moveTo(from.x, from.y);
  drawCtx.lineTo(to.x, to.y);
  drawCtx.stroke();
}

function clearDrawing() {
  drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
}

function saveDrawing() {
  const link = document.createElement("a");
  link.download = `airdraw-${Date.now()}.png`;
  link.href = drawCanvas.toDataURL("image/png");
  link.click();
}

function updateOverlay(landmarksResult) {
  overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

  if (!landmarksToggle.checked) return;

  const drawingUtils = new DrawingUtils(overlayCtx);
  for (const hand of landmarksResult.handednesses || []) {
    // no-op for label
  }

  if (landmarksResult.landmarks) {
    for (const landmarks of landmarksResult.landmarks) {
      drawingUtils.drawLandmarks(landmarks, { radius: 2, color: "#00d1b2" });
      drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: "#4c8bf5", lineWidth: 2 });
    }
  }
}

function detectPinch(landmarks) {
  // Use thumb tip (4) and index tip (8). Normalized coords 0..1, so compare relative to hand size.
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const indexMcp = landmarks[5]; // for scale reference

  // Pixel distance on canvas for intuitive thresholding
  const pThumb = getCanvasPointFromLandmark(thumbTip);
  const pIndex = getCanvasPointFromLandmark(indexTip);
  const pIndexBase = getCanvasPointFromLandmark(indexMcp);

  const pinchDist = distance(pThumb, pIndex);
  const handScale = Math.max(12, distance(pIndex, pIndexBase)); // avoid zero division

  // Threshold as fraction of hand scale
  return pinchDist < handScale * 0.6;
}

async function renderLoop() {
  if (!running || !handLandmarker) return;

  const nowInMs = performance.now();
  if (videoElement.currentTime === lastVideoTime) {
    requestAnimationFrame(renderLoop);
    return;
  }
  lastVideoTime = videoElement.currentTime;

  const results = handLandmarker.detectForVideo(videoElement, nowInMs);

  if (results.landmarks && results.landmarks.length > 0) {
    const landmarks = results.landmarks[0];

    const indexTip = landmarks[8];
    const tipPoint = getCanvasPointFromLandmark(indexTip);
    const nextSmoothed = smoothPoint(tipPoint);

    updateOverlay(results);

    const pinching = detectPinch(landmarks);

    if (pinching) {
      if (!isPinching) {
        // Start a new stroke
        lastPoint = { ...nextSmoothed };
        smoothedPoint = { ...nextSmoothed };
        isPinching = true;
      } else {
        drawLine(lastPoint, nextSmoothed);
        lastPoint = { ...nextSmoothed };
        smoothedPoint = { ...nextSmoothed };
      }
    } else {
      isPinching = false;
      lastPoint = null;
      smoothedPoint = nextSmoothed;
    }
  } else {
    updateOverlay({ landmarks: [] });
    isPinching = false;
    lastPoint = null;
  }

  requestAnimationFrame(renderLoop);
}

function onResize() {
  resizeCanvasesToVideo();
}

function bindUI() {
  window.addEventListener("resize", onResize);
  clearBtn.addEventListener("click", clearDrawing);
  saveBtn.addEventListener("click", saveDrawing);
}

async function main() {
  try {
    setStatus("Requesting camera…");
    await setupCamera();

    setStatus("Loading hand tracker…");
    await setupHandLandmarker();

    resizeCanvasesToVideo();
    bindUI();

    setStatus("Ready. Pinch thumb+index to draw.");
    running = true;
    requestAnimationFrame(renderLoop);
  } catch (err) {
    console.error(err);
    setStatus("Error: " + (err?.message || err));
  }
}

main();