// Local distortion of a membrane in a frame of the thickness analysis
// Headgroups farther from the midplane than the mean of their leaflet are thickening and closer ones are thinning

// Colors fade from white at the mean of the leaflet to full color at 3 standard deviations of the thickness
export const FULL_COLOR_STDS = 3;

// Get the values the distortion depends on in a frame of the thickness analysis
// The standard deviation is the mean of every frame, so colors mean the same in every frame
export const getFrameDistortion = (data, frame, meanStd) => ({
  midplane: data.midplane_z[frame],
  // Mean distances of the leaflets to the midplane
  top: data.mean_positive[frame],
  bottom: -data.mean_negative[frame],
  range: FULL_COLOR_STDS * meanStd,
});

// Get the color of a headgroup at a height (Z) in a frame: blue when thickening and red when thinning
export const getDistortionColor = (z, { midplane, top, bottom, range }) => {
  const height = z - midplane;
  const distortion = height > 0 ? height - top : -height - bottom;
  const fade = Math.floor(255 * (1 - Math.min(1, Math.abs(distortion) / range)));
  return distortion >= 0
    ? (fade << 16) + (fade << 8) + 255
    : (255 << 16) + (fade << 8) + fade;
};
