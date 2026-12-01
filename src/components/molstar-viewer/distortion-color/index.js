import { Color } from 'molstar/lib/mol-util/color';
import { StructureElement, StructureProperties, Bond } from 'molstar/lib/mol-model/structure';
import { ParamDefinition as PD } from 'molstar/lib/mol-util/param-definition';
import { getDistortionColor } from '../../../utils/membrane-distortion';
import { isNglScheme } from '../ngl-color-scheme';

// The thickness page colors the membrane headgroups by their distortion in the current frame (see getDistortionColor)
// Molstar recolors a moving structure only when its color theme changes, not when its coordinates do
// So the parameters of this theme are the values of the current frame, which the page changes in every frame
// This is how the biobb_wf_mem notebook recolors its distortion animation in molstar as well

export const DISTORTION_THEME = 'membrane-distortion';

// The color of anything which is not an atom or a bond, which should never happen
const MISSING_COLOR = Color(0xffffff);

const location = StructureElement.Location.create();
const getColor = (frame, unit, element) => {
  location.unit = unit;
  location.element = element;
  return Color(getDistortionColor(StructureProperties.atom.z(location), frame));
};

export const DistortionColorThemeProvider = {
  name: DISTORTION_THEME,
  label: 'Membrane distortion',
  category: 'Misc',
  factory: (ctx, props) => {
    const color = target => {
      if (StructureElement.Location.is(target)) return getColor(props, target.unit, target.element);
      // Bonds are colored as their first atom
      if (Bond.isLocation(target)) return getColor(props, target.aUnit, target.aUnit.elements[target.aIndex]);
      return MISSING_COLOR;
    };
    return {
      factory: DistortionColorThemeProvider.factory,
      granularity: 'group',
      color,
      props,
      description: 'Blue where the membrane is thicker than its mean and red where it is thinner',
    };
  },
  getParams: () => ({
    midplane: PD.Numeric(0),
    top: PD.Numeric(0),
    bottom: PD.Numeric(0),
    range: PD.Numeric(1),
  }),
  defaultValues: { midplane: 0, top: 0, bottom: 0, range: 1 },
  isApplicable: () => true,
};

// Get the molstar color theme of a representation colored by its distortion, if so
// For the NGL viewer the page colors it with an NGL scheme of the frame, and gives the values of the frame apart
// NGL schemes are calculated once with the topology coordinates in molstar (see nglSchemeToTheme), so they cannot be used
// The user may still choose another color in the representations panel, which replaces the scheme
// The values are copied, so they are never the same object as the ones the representation was built with
export const getDistortionTheme = ({ color, distortion }) =>
  distortion && isNglScheme(color) ? { name: DISTORTION_THEME, params: { ...distortion } } : null;
