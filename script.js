// Neon Capture - Screen + Microphone to MP4
// All client-side. Requires modern browsers (Chrome, Edge, Firefox).

const ui = {
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  downloadBtn: document.getElementById('downloadBtn'),
  recordIndicator: document.getElementById('recordIndicator'),
  timer: document.getElementById('timer'),
  preview: document.getElementById('preview'),
  statusArea: document.getElementById('statusArea'),
  convertWrap: document.getElementById('convertProgress'),
  convertPct: document.getElementById('convertPct'),
  progressFill: document.getElementById('progressFill'),
  mobileNotice: document.getElementById('mobileNotice'),
};

let mediaRecorder = null;
let recordedChunks = [];
let displayStream = null;
let microphoneStream = null;
let mixedAudioStream = null;
let finalStream = null;
let audioContext = null;
let timerInterval = null;
let recordingStartMs = 0;
let mp4Blob = null;
let webmBlob = null;

init();

function init(){
  // Feature notice for mobile
  if (/Mobi|Android/i.test(navigator.userAgent)) {
    ui.mobileNotice.classList.remove('hidden');
  }

  ui.startBtn.addEventListener('click', startRecording);
  ui.stopBtn.addEventListener('click', stopRecording);
  ui.downloadBtn.addEventListener('click', downloadRecording);

  initBackgroundAnimation();
}

async function startRecording(){
  resetState();
  ui.startBtn.disabled = true;
  setStatus('Requesting screen and microphone permissions…');

  try {
    // Request screen (with possible system audio) + microphone audio
    const dispConstraints = {
      video: {
        frameRate: { ideal: 60, max: 60 },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
      audio: true, // if available, capture system audio
    };

    displayStream = await navigator.mediaDevices.getDisplayMedia(dispConstraints);
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 2,
        sampleRate: 48000,
      }
    });

    // Mix microphone and display audio (if display audio exists)
    mixedAudioStream = await createMixedAudioStream(displayStream, microphoneStream);

    // Combine display video + mixed audio into one stream
    finalStream = new MediaStream();
    const videoTrack = displayStream.getVideoTracks()[0];
    if (!videoTrack) throw new Error('No video track available from screen capture.');
    finalStream.addTrack(videoTrack);

    const mixedAudioTrack = mixedAudioStream.getAudioTracks()[0];
    if (mixedAudioTrack) finalStream.addTrack(mixedAudioTrack);

    // Setup MediaRecorder with suitable mimeType
    const mimeType = getSupportedMimeType([
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ]);

    const options = {
      mimeType,
      videoBitsPerSecond: 8_000_000, // 8 Mbps for 1080p
      audioBitsPerSecond: 192_000,
    };

    recordedChunks = [];
    mediaRecorder = new MediaRecorder(finalStream, options);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = handleRecordingStop;

    // Stop recording automatically if the user stops screen sharing (track.ends)
    videoTrack.addEventListener('ended', () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        stopRecording();
      }
    });

    mediaRecorder.start(250); // collect data every 250ms

    // UI state
    recordingStartMs = Date.now();
    startTimer();
    ui.recordIndicator.hidden = false;
    ui.stopBtn.disabled = false;
    ui.startBtn.classList.add('recording');
    setStatus('Recording…');
  } catch (err) {
    console.error(err);
    setStatus('Permission denied or capture not available.');
    ui.startBtn.disabled = false;
  }
}

function stopRecording(){
  if (!mediaRecorder) return;
  ui.stopBtn.disabled = true;
  setStatus('Stopping…');
  mediaRecorder.stop();

  // Stop tracks
  stopStream(displayStream);
  stopStream(microphoneStream);
  stopStream(mixedAudioStream);
  if (audioContext) {
    audioContext.close().catch(()=>{});
    audioContext = null;
  }

  stopTimer();
  ui.recordIndicator.hidden = true;
  ui.startBtn.disabled = false;
  ui.startBtn.classList.remove('recording');
}

async function handleRecordingStop(){
  try {
    webmBlob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'video/webm' });
    const webmUrl = URL.createObjectURL(webmBlob);

    // Show immediate preview
    ui.preview.src = webmUrl;
    await ui.preview.play().catch(()=>{});

    // Begin conversion to MP4
    ui.convertWrap.classList.remove('hidden');
    setStatus('Converting to MP4 in your browser…');

    mp4Blob = await convertWebMToMp4(webmBlob, (p)=>updateProgress(p));

    setStatus('Conversion complete. Ready to download.');
    ui.downloadBtn.disabled = false;
  } catch (err) {
    console.error(err);
    setStatus('Conversion failed. You can still download the WebM.');
    ui.downloadBtn.textContent = 'Download WebM (fallback)';
    mp4Blob = null;
    ui.downloadBtn.disabled = false; // allow fallback
  }
}

function downloadRecording(){
  const blob = mp4Blob || webmBlob;
  const ext = mp4Blob ? 'mp4' : 'webm';
  if (!blob) return;

  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  const timestamp = new Date().toISOString().replace(/[:.]/g,'-');
  a.download = `neon-capture-${timestamp}.${ext}`;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{
    URL.revokeObjectURL(url);
    a.remove();
  }, 0);
}

function resetState(){
  recordedChunks = [];
  webmBlob = null;
  mp4Blob = null;
  ui.downloadBtn.disabled = true;
  ui.convertWrap.classList.add('hidden');
  updateProgress(0);
  ui.downloadBtn.textContent = 'Download MP4';
}

function setStatus(message){
  const hint = document.getElementById('hint');
  if (hint) hint.textContent = message;
}

function startTimer(){
  renderTimer(0);
  timerInterval = setInterval(()=>{
    const elapsed = Date.now() - recordingStartMs;
    renderTimer(elapsed);
  }, 500);
}
function stopTimer(){ if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }
function renderTimer(ms){
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds/3600);
  const minutes = Math.floor((totalSeconds%3600)/60);
  const seconds = totalSeconds%60;
  const hh = hours>0 ? String(hours).padStart(2,'0')+':' : '';
  ui.timer.textContent = `${hh}${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
}

function stopStream(stream){
  if (!stream) return;
  stream.getTracks().forEach(t=>t.stop());
}

function getSupportedMimeType(mimeTypes){
  for (const mt of mimeTypes){
    if (MediaRecorder.isTypeSupported(mt)) return mt;
  }
  return '';
}

async function createMixedAudioStream(dispStream, micStream){
  audioContext = new (window.AudioContext || window.webkitAudioContext)();

  const destination = audioContext.createMediaStreamDestination();

  // Microphone source
  const micSource = audioContext.createMediaStreamSource(micStream);
  const micGain = audioContext.createGain();
  micGain.gain.value = 1.0; // full mic volume
  micSource.connect(micGain).connect(destination);

  // Display/system audio if present
  const displayAudioTracks = dispStream.getAudioTracks();
  if (displayAudioTracks && displayAudioTracks.length > 0){
    const displayAudioStream = new MediaStream([displayAudioTracks[0]]);
    const dispSource = audioContext.createMediaStreamSource(displayAudioStream);
    const dispGain = audioContext.createGain();
    dispGain.gain.value = 0.6; // slightly lower volume to reduce overpowering
    dispSource.connect(dispGain).connect(destination);
  }

  return destination.stream;
}

function updateProgress(pct){
  const percent = Math.max(0, Math.min(100, Math.round(pct*100)));
  ui.convertPct.textContent = `${percent}%`;
  ui.progressFill.style.width = `${percent}%`;
}

// WebM -> MP4 conversion using ffmpeg.wasm
async function convertWebMToMp4(webmBlob, onProgress){
  // Lazy-load ffmpeg to keep initial load fast
  const [{ FFmpeg }, { fetchFile, toBlobURL }] = await Promise.all([
    import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.7/dist/esm/index.js'),
    import('https://unpkg.com/@ffmpeg/util@0.12.1/dist/esm/index.js')
  ]);

  const ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }) => {
    if (typeof onProgress === 'function') onProgress(progress ?? 0);
  });

  const coreBase = 'https://unpkg.com/@ffmpeg/core@0.12.7/dist/esm';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm'),
    workerURL: await toBlobURL(`${coreBase}/ffmpeg-core.worker.js`, 'text/javascript'),
  });

  await ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));

  // Transcode to H.264/AAC MP4 with faststart for better playback
  // Preset veryfast for reasonable speed; adjust CRF for quality/size trade-off
  const args = [
    '-i','input.webm',
    '-c:v','libx264',
    '-preset','veryfast',
    '-crf','22',
    '-pix_fmt','yuv420p',
    '-c:a','aac',
    '-b:a','192k',
    '-movflags','+faststart',
    'output.mp4'
  ];

  await ffmpeg.exec(args);
  const data = await ffmpeg.readFile('output.mp4');
  const mp4 = new Blob([data.buffer], { type: 'video/mp4' });
  return mp4;
}

// Background: simple glowing particle field
function initBackgroundAnimation(){
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let width, height, particles;

  function resize(){
    width = canvas.clientWidth = window.innerWidth;
    height = canvas.clientHeight = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    spawn();
  }

  function spawn(){
    const count = Math.floor((width*height)/28000);
    particles = Array.from({length: count}, () => ({
      x: Math.random()*width,
      y: Math.random()*height,
      r: 1.2 + Math.random()*2.2,
      vx: -0.3 + Math.random()*0.6,
      vy: -0.3 + Math.random()*0.6,
      hue: 185 + Math.random()*160
    }));
  }

  function step(){
    ctx.clearRect(0,0,width,height);

    for (const p of particles){
      p.x += p.vx; p.y += p.vy;
      if (p.x < -20) p.x = width+20; if (p.x > width+20) p.x = -20;
      if (p.y < -20) p.y = height+20; if (p.y > height+20) p.y = -20;

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r*8);
      const c1 = `hsla(${p.hue}, 100%, 60%, 0.35)`;
      const c2 = `hsla(${p.hue+40}, 100%, 50%, 0.0)`;
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r*8, 0, Math.PI*2);
      ctx.fill();

      // star core
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, 0.85)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
    }

    requestAnimationFrame(step);
  }

  window.addEventListener('resize', resize);
  resize();
  step();
}