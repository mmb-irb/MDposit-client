import { getFrameDistortion, getDistortionColor } from '.';

// A thickness analysis of two frames
const DATA = {
  midplane_z: [10, 12],
  mean_positive: [20, 21],
  mean_negative: [-19, -18],
};
const WHITE = 0xffffff;
const BLUE = 0x0000ff;
const RED = 0xff0000;

describe('membrane distortion', () => {
  it('takes the values of the frame', () => {
    expect(getFrameDistortion(DATA, 1, 2)).toEqual({ midplane: 12, top: 21, bottom: 18, range: 6 });
  });

  it('colors white the headgroups at the mean of their leaflet', () => {
    const frame = getFrameDistortion(DATA, 0, 2);
    expect(getDistortionColor(30, frame)).toBe(WHITE);
    expect(getDistortionColor(-9, frame)).toBe(WHITE);
  });

  it('colors blue the thickening and red the thinning, in both leaflets', () => {
    const frame = getFrameDistortion(DATA, 0, 2);
    // 6 Å (3 standard deviations) away from the mean is the full color
    expect(getDistortionColor(36, frame)).toBe(BLUE);
    expect(getDistortionColor(-15, frame)).toBe(BLUE);
    expect(getDistortionColor(24, frame)).toBe(RED);
    expect(getDistortionColor(-3, frame)).toBe(RED);
    // Farther away it stays the same
    expect(getDistortionColor(100, frame)).toBe(BLUE);
    // Halfway it is faded
    expect(getDistortionColor(33, frame)).toBe(0x7f7fff);
    expect(getDistortionColor(27, frame)).toBe(0xff7f7f);
  });
});
