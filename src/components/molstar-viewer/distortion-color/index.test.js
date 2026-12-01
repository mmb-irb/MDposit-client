import { ColormakerRegistry } from 'ngl';

import { DistortionColorThemeProvider, getDistortionTheme, DISTORTION_THEME } from '.';

// Values of a frame where the leaflets are 20 Å away from the midplane, at 10 Å, and colors saturate at 6 Å
const FRAME = { midplane: 10, top: 20, bottom: 20, range: 6 };

// A molstar location of an atom whose current Z coordinates are given
const atomLocation = (zs, element) => ({
  kind: 'element-location',
  unit: { conformation: { z: atom => zs[atom] } },
  element,
});

describe('membrane distortion in molstar', () => {
  it('colors every atom by its current height', () => {
    const { color } = DistortionColorThemeProvider.factory({}, FRAME);
    // At the mean of the upper leaflet, thickened and thinned
    const zs = [30, 36, 24];
    expect([0, 1, 2].map(atom => color(atomLocation(zs, atom)))).toEqual([0xffffff, 0x0000ff, 0xff0000]);
    // The same atoms in another frame
    const moved = [24, 30, 36];
    expect([0, 1, 2].map(atom => color(atomLocation(moved, atom)))).toEqual([0xff0000, 0xffffff, 0x0000ff]);
  });

  it('colors the representations colored with the distortion scheme of the page', () => {
    const scheme = ColormakerRegistry.addScheme(function () {
      this.atomColor = () => 0xffffff;
    }, 'distorsion');
    const theme = getDistortionTheme({ color: scheme, distortion: FRAME });
    expect(theme).toEqual({ name: DISTORTION_THEME, params: FRAME });
    // The values are copied, so changing them in the representation changes the theme
    expect(theme.params).not.toBe(FRAME);
    // The user chose another color in the representations panel
    expect(getDistortionTheme({ color: 'element', distortion: FRAME })).toBeNull();
    // Any other representation
    expect(getDistortionTheme({ color: scheme })).toBeNull();
  });
});
