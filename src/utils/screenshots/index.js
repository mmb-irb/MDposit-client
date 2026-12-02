// Screenshots may be stored in the database as webp or as jpeg (older uploads)
// The webp version is always preferred when both are available

// Supported screenshot extensions, sorted by preference
const SCREENSHOT_EXTENSIONS = ['webp', 'jpg'];

// Set the image mime type of every supported extension
const MIME_TYPES = { webp: 'image/webp', jpg: 'image/jpeg' };

// Split a filename in its stem and extension
const splitExtension = filename => {
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex === -1) return [filename, ''];
  return [filename.slice(0, dotIndex), filename.slice(dotIndex + 1)];
};

// Given the stem of a screenshot (e.g. 'screenshot') and the list of available files,
// return the preferred available screenshot filename, or null if there is none
export const findScreenshot = (stem, files) => {
  if (!files) return null;
  for (const extension of SCREENSHOT_EXTENSIONS) {
    const filename = `${stem}.${extension}`;
    if (files.includes(filename)) return filename;
  }
  return null;
};

// Given a list of screenshot filenames, keep only one filename per stem, preferring webp
// Filenames with no supported screenshot extension are discarded
// The returned list is sorted
export const pickScreenshots = filenames => {
  const filenamesByStem = {};
  for (const filename of filenames) {
    const [stem, extension] = splitExtension(filename);
    if (!SCREENSHOT_EXTENSIONS.includes(extension)) continue;
    const current = filenamesByStem[stem];
    if (current && SCREENSHOT_EXTENSIONS.indexOf(splitExtension(current)[1]) <= SCREENSHOT_EXTENSIONS.indexOf(extension)) continue;
    filenamesByStem[stem] = filename;
  }
  return Object.values(filenamesByStem).sort();
};

// Get the mime type of a screenshot filename
export const getScreenshotMimeType = filename => {
  const extension = splitExtension(filename)[1];
  const mimeType = MIME_TYPES[extension];
  if (!mimeType) throw new Error(`Unsupported screenshot extension in '${filename}'`);
  return mimeType;
};
