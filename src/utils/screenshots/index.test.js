import { findScreenshot, pickScreenshots, getScreenshotMimeType } from '.';

describe('screenshots', () => {
  it('prefers the webp main screenshot and falls back to jpg', () => {
    expect(findScreenshot('screenshot', ['screenshot.jpg', 'screenshot.webp'])).toBe('screenshot.webp');
    expect(findScreenshot('screenshot', ['structure.pdb', 'screenshot.jpg'])).toBe('screenshot.jpg');
    expect(findScreenshot('screenshot', ['structure.pdb'])).toBe(null);
    expect(findScreenshot('screenshot', undefined)).toBe(null);
  });

  it('keeps one screenshot per stem, preferring webp, sorted', () => {
    const filenames = [
      'clusters_01_screenshot_01.jpg',
      'clusters_01_screenshot_00.webp',
      'clusters_01_screenshot_00.jpg',
      'clusters_01_screenshot_01.webp',
      'clusters_01_screenshot_02.jpg',
    ];
    expect(pickScreenshots(filenames)).toEqual([
      'clusters_01_screenshot_00.webp',
      'clusters_01_screenshot_01.webp',
      'clusters_01_screenshot_02.jpg',
    ]);
  });

  it('sets the mime type from the extension', () => {
    expect(getScreenshotMimeType('screenshot.webp')).toBe('image/webp');
    expect(getScreenshotMimeType('screenshot.jpg')).toBe('image/jpeg');
    expect(() => getScreenshotMimeType('screenshot.png')).toThrow();
  });
});
