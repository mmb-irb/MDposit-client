import React, { useMemo } from 'react';

import { CardContent } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import { scaleLinear } from 'd3';

import style from './style.module.css';

import { darkenColor } from '../d3-heatmap-grid';

// Display a color scale as a smooth gradient with round values along it
// Colors are spread evenly from the minimum to the maximum value, as the heatmaps and residue colors do
const ColorLegend = ({
  // Title to be rendered over the legend
  title = '',
  // Maximum and minimum possible values
  maxValue = 1,
  minValue = 0,
  // Colors to represent the values range from lower to higher (e.g. ['red', 'white', 'blue'])
  colorPlan = ['red', 'white', 'blue'],
  // Set if the color bar must be vertical
  vertical = false,
  // Set if the maximum goes first (top or left) instead of the minimum
  flip = false,
  // Allow to force a custom className from the parent component
  className,
}) => {
  // In dark mode the colors are darkened, as in the heatmaps
  const { colorScheme } = useColorScheme();
  const colors = colorScheme === 'dark' ? colorPlan.map(darkenColor) : colorPlan;

  // Get round values along the scale, with their position from the start of the bar in percent
  const ticks = useMemo(() => {
    const scale = scaleLinear().domain([minValue, maxValue]).range([0, 100]);
    // There is room for fewer values along a vertical bar
    const count = vertical ? 6 : 10;
    const format = scale.tickFormat(count);
    return scale.ticks(count).map(value => ({
      label: format(value),
      position: flip ? 100 - scale(value) : scale(value),
    }));
  }, [minValue, maxValue, vertical, flip]);

  const direction = vertical ? (flip ? 'to top' : 'to bottom') : (flip ? 'to left' : 'to right');
  // Vertical labels go next to the bar, so their column must be as wide as the longest one
  const labelsWidth = Math.max(0, ...ticks.map(tick => tick.label.length));

  // Render
  return (
    <CardContent
      className={
        className ? className : vertical ? style.vertical : style.horizontal
      }
    >
      {title}
      <div className={vertical ? style['scale-vertical'] : style['scale-horizontal']}>
        <div
          className={style.ticks}
          style={vertical ? { width: `calc(${labelsWidth}ch + 8px)` } : undefined}
        >
          {ticks.map(({ label, position }) => (
            <span
              key={label}
              className={style.tick}
              style={{ [vertical ? 'top' : 'left']: `${position}%` }}
            >
              {label}
            </span>
          ))}
        </div>
        <div
          className={style.bar}
          style={{ background: `linear-gradient(${direction}, ${colors.join(', ')})` }}
        />
      </div>
    </CardContent>
  );
};

export default ColorLegend;
