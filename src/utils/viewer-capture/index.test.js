import { getPictureFormats, getVideoFormats, getVideoSize, fitInVideo, getCaptureFilename, startRecording } from '.';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() });

const stubRecorder = supported => {
  class FakeRecorder {
    static isTypeSupported = mimeType => supported.includes(mimeType);
    state = 'inactive';
    start() { this.state = 'recording' }
    stop() {
      this.state = 'inactive';
      this.ondataavailable({ data: 'video' });
      this.onstop();
    }
  }
  vi.stubGlobal('MediaRecorder', FakeRecorder);
};

describe('viewer capture', () => {
  const getSupported = formats => formats.filter(format => format.supported).map(format => format.name);

  it('tells which video formats the browser can record', () => {
    stubRecorder(['video/webm', 'video/mp4;codecs=avc1.640033']);
    expect(getSupported(getVideoFormats())).toEqual(['mp4', 'webm', 'gif']);
    expect(getVideoFormats()[0].mimeType).toBe('video/mp4;codecs=avc1.640033');
    stubRecorder(['video/webm']);
    expect(getSupported(getVideoFormats())).toEqual(['webm', 'gif']);
  });

  it('can still make a GIF when the browser can not record', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(getSupported(getVideoFormats())).toEqual(['gif']);
  });

  it('does not support picture formats which the browser replaces by PNG', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockImplementation(type => `data:${type === 'image/webp' ? 'image/png' : type};base64,`);
    expect(getSupported(getPictureFormats())).toEqual(['png', 'jpg']);
  });

  it('makes even video sizes up to 4K', () => {
    expect(getVideoSize({ width: 801, height: 601 })).toEqual({ width: 802, height: 602 });
    expect(getVideoSize({ width: 7680, height: 4320 })).toEqual({ width: 3840, height: 2160 });
  });

  it('centers a resized canvas keeping its proportions', () => {
    expect(fitInVideo({ width: 400, height: 400 }, { width: 800, height: 600 }))
      .toEqual({ x: 100, y: 0, width: 600, height: 600 });
  });

  it('does not scale a canvas with an odd size', () => {
    const canvas = { width: 801, height: 601 };
    expect(fitInVideo(canvas, getVideoSize(canvas))).toEqual({ x: 0, y: 0, ...canvas });
  });

  it('names files after the simulation and the date', () => {
    expect(getCaptureFilename('A0001.1', 'png', new Date(2026, 0, 2, 3, 4, 5)))
      .toBe('A0001.1_2026-01-02_03-04-05.png');
  });

  it('gives the video once, when stopped', () => {
    stubRecorder(['video/webm']);
    const track = { stop: vi.fn() };
    HTMLCanvasElement.prototype.captureStream = () => ({ getTracks: () => [track] });
    const canvas = document.createElement('canvas');
    // The canvas goes missing while the viewer changes
    const getCanvas = vi.fn(() => null).mockReturnValueOnce(canvas).mockReturnValueOnce(canvas);
    const format = getVideoFormats().find(({ name }) => name === 'webm');
    const onFinish = vi.fn();
    const stop = startRecording({ format, getCanvas, getBackground: () => 'black', onFinish });
    expect(onFinish).not.toHaveBeenCalled();
    stop();
    stop();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0].type).toBe('video/webm');
    expect(track.stop).toHaveBeenCalled();
    delete HTMLCanvasElement.prototype.captureStream;
  });

  it('encodes a GIF with the size of the canvas', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 10;
    // The pixels of jsdom are not instances of the Uint8ClampedArray the encoder knows
    const contextPrototype = Object.getPrototypeOf(canvas.getContext('2d'));
    const { getImageData } = contextPrototype;
    vi.spyOn(contextPrototype, 'getImageData').mockImplementation(function (...args) {
      return { data: Uint8ClampedArray.from(getImageData.apply(this, args).data) };
    });
    const onFinish = vi.fn();
    const format = getVideoFormats().find(({ name }) => name === 'gif');
    const stop = startRecording({ format, getCanvas: () => canvas, getBackground: () => 'red', onFinish });
    stop();
    stop();
    expect(onFinish).toHaveBeenCalledTimes(1);
    const blob = onFinish.mock.calls[0][0];
    expect(blob.type).toBe('image/gif');
    const buffer = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsArrayBuffer(blob);
    });
    expect(String.fromCharCode(...new Uint8Array(buffer, 0, 6))).toBe('GIF89a');
    const view = new DataView(buffer);
    expect([view.getUint16(6, true), view.getUint16(8, true)]).toEqual([20, 10]);
  });
});
