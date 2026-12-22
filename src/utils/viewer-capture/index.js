// Save what a viewer shows as an image or video file

import { GIFEncoder, quantize, applyPalette } from 'gifenc';

// PNG goes first since it is the default format: it is supported by everybody and it has no quality loss
const PICTURE_FORMATS = [
  { name: 'png', label: 'PNG', mimeType: 'image/png' },
  { name: 'jpg', label: 'JPEG', mimeType: 'image/jpeg' },
  { name: 'webp', label: 'WebP', mimeType: 'image/webp' },
];
// Quality of the formats with quality loss, from 0 to 1
const PICTURE_QUALITY = 0.95;

// The name of a format is the extension of its files as well
// MP4 goes first since it is opened by more programs (e.g. PowerPoint), but not all browsers can record it
// Browsers may support some codecs only, so set several options for every format, sorted by preference
const VIDEO_FORMATS = [
  { name: 'mp4', label: 'MP4', mimeTypes: ['video/mp4;codecs=avc1.640033', 'video/mp4'] },
  { name: 'webm', label: 'WebM', mimeTypes: ['video/webm;codecs=vp9', 'video/webm'] },
  // Browsers do not record GIF, so it is encoded here
  { name: 'gif', label: 'GIF', mimeType: 'image/gif' },
];
const VIDEO_FPS = 30;
// Browsers record at 2.5 Mbps by default, which looks blurry
const VIDEO_BITS_PER_SECOND = 16000000;
// Videos are not larger than 4K, which is about the limit of the MP4 encoding above
const MAX_VIDEO_SIZE = { width: 3840, height: 2160 };

// GIF files are much heavier than videos, so they are smaller and have less frames
const GIF_FPS = 10;
const MAX_GIF_SIZE = { width: 800, height: 600 };
const GIF_COLORS = 256; // The maximum

// Get the picture formats, telling which ones the browser supports
// Browsers write a PNG when they are asked for a format they do not support
export const getPictureFormats = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  return PICTURE_FORMATS.map(format => ({
    ...format,
    supported: canvas.toDataURL(format.mimeType).startsWith(`data:${format.mimeType}`),
  }));
};

// Get the video formats, telling which ones the browser supports and the exact mime type to record them
export const getVideoFormats = () => VIDEO_FORMATS.map(({ mimeTypes, ...format }) => {
  if (!mimeTypes) return { ...format, supported: true };
  const mimeType = typeof MediaRecorder === 'undefined'
    ? undefined
    : mimeTypes.find(type => MediaRecorder.isTypeSupported(type));
  return { ...format, mimeType, supported: !!mimeType };
});

// Get the video size for a canvas size: the same, unless it is too large
// MP4 videos must have even sizes, so add one pixel if needed
export const getVideoSize = ({ width, height }, maxSize = MAX_VIDEO_SIZE) => {
  const scale = Math.min(1, maxSize.width / width, maxSize.height / height);
  const toEven = value => 2 * Math.ceil((value * scale) / 2);
  return { width: toEven(width), height: toEven(height) };
};

// Get where to draw a canvas to fit it in the center of the video, keeping its proportions
// The canvas may be resized while recording (e.g. fullscreen), but the video size can not change
export const fitInVideo = (canvas, video) => {
  const fitScale = Math.min(video.width / canvas.width, video.height / canvas.height);
  // Do not scale just to fill the pixel added to have an even size, since it would blur the video
  const scale = fitScale >= 1 && fitScale < 1.01 ? 1 : fitScale;
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  const x = Math.floor((video.width - width) / 2);
  const y = Math.floor((video.height - height) / 2);
  return { x, y, width, height };
};

// Set the name of a captured file, e.g. 'A0001.1_2026-12-22_15-30-00.png'
export const getCaptureFilename = (name, extension, date = new Date()) => {
  const pad = value => String(value).padStart(2, '0');
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join('-');
  return `${name}_${day}_${time}.${extension}`;
};

// Make the browser download a blob as a file
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Give the browser some time to start the download before releasing the data
  setTimeout(() => URL.revokeObjectURL(url), 40000);
};

// Get the picture in a canvas as a blob
const canvasToBlob = (canvas, { mimeType, label }) => new Promise((resolve, reject) => {
  canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error(`The browser could not create the ${label} picture`));
  }, mimeType, PICTURE_QUALITY);
});

// Convert the PNG picture rendered by a viewer to another format
export const convertPicture = async (picture, format) => {
  if (picture.type === format.mimeType) return picture;
  const bitmap = await createImageBitmap(picture);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvasToBlob(canvas, format);
};

// Copy the canvas of a viewer in another canvas, over the background since the canvas of NGL is transparent
const copyCanvas = (canvas, background, target) => {
  const context = target.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, target.width, target.height);
  const { x, y, width, height } = fitInVideo(canvas, target);
  context.drawImage(canvas, x, y, width, height);
};

// Take a picture of a viewer as it is in the screen, without rendering it again
export const captureScreen = (canvas, background, format) => {
  const picture = document.createElement('canvas');
  picture.width = canvas.width;
  picture.height = canvas.height;
  copyCanvas(canvas, background, picture);
  return canvasToBlob(picture, format);
};

// Encode a canvas as MP4 or WebM using the browser recorder
const recordWithBrowser = (video, { mimeType }, onFinish) => {
  const stream = video.captureStream(VIDEO_FPS);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: VIDEO_BITS_PER_SECOND });
  const chunks = [];
  let recordingError = null;
  recorder.ondataavailable = ({ data }) => { chunks.push(data) };
  recorder.onerror = ({ error }) => { recordingError = error };
  // The recorder also stops by itself after an error
  recorder.onstop = () => {
    stream.getTracks().forEach(track => track.stop());
    onFinish(new Blob(chunks, { type: mimeType }));
    if (recordingError) throw recordingError;
  };
  recorder.start();
  return {
    // The recorder already watches the canvas
    addFrame: () => {},
    stop: () => { if (recorder.state !== 'inactive') recorder.stop() },
  };
};

// Encode a canvas as GIF, frame by frame while recording so the images are not kept in memory
const recordGif = (video, { mimeType }, onFinish) => {
  const { width, height } = video;
  const context = video.getContext('2d');
  const gif = GIFEncoder();
  // The last frame waits here, since its duration is not known until the next one
  let lastFrame = null;
  const writeLastFrame = now => {
    const { index, palette, time } = lastFrame;
    gif.writeFrame(index, width, height, { palette, delay: now - time });
  };
  return {
    addFrame: () => {
      const now = performance.now();
      if (lastFrame) {
        if (now - lastFrame.time < 1000 / GIF_FPS) return;
        writeLastFrame(now);
      }
      const { data } = context.getImageData(0, 0, width, height);
      const palette = quantize(data, GIF_COLORS);
      lastFrame = { index: applyPalette(data, palette), palette, time: now };
    },
    stop: () => {
      writeLastFrame(performance.now());
      gif.finish();
      onFinish(new Blob([gif.bytes()], { type: mimeType }));
    },
  };
};

// Start recording a video of a viewer, and return a function to stop it
// format: one of the supported video formats
// getCanvas: returns the canvas of the viewer, or null to keep the last image (e.g. while changing the viewer)
// getBackground: returns the background color
// onFinish: called with the video blob once recorded
export const startRecording = ({ format, getCanvas, getBackground, onFinish }) => {
  const isGif = format.name === 'gif';
  const video = document.createElement('canvas');
  Object.assign(video, getVideoSize(getCanvas(), isGif ? MAX_GIF_SIZE : MAX_VIDEO_SIZE));
  // The pixels of the GIF frames are read all the time
  video.getContext('2d', { willReadFrequently: isGif });
  copyCanvas(getCanvas(), getBackground(), video);

  let animationFrame = null;
  let finished = false;
  const recorder = (isGif ? recordGif : recordWithBrowser)(video, format, blob => {
    finished = true;
    cancelAnimationFrame(animationFrame);
    onFinish(blob);
  });
  // Copy the viewer canvas in the video canvas every time the browser paints
  const draw = () => {
    animationFrame = requestAnimationFrame(draw);
    const canvas = getCanvas();
    // An empty canvas can not be drawn
    if (canvas && canvas.width && canvas.height) copyCanvas(canvas, getBackground(), video);
    recorder.addFrame();
  };
  draw();
  return () => { if (!finished) recorder.stop() };
};
