import React, { useEffect, useMemo, useRef, useState } from 'react';

import { CardContent } from '@mui/material';

import D3HeatmapGrid from '../d3-heatmap-grid';

import ColorLegend from '../color-legend';

// Height of the heatmap, in pixels
const HEIGHT = 600;
// Maximum height of a cell, in pixels
// With less rows than the height can fit, the heatmap would shrink
const MAX_CELLS_HEIGHT = 40;
// Minimum number of cells to be shown in every axis when zooming in, so the heatmap does not shrink
const MIN_ZOOM_CELLS = Math.ceil(HEIGHT / MAX_CELLS_HEIGHT);
// How much the heatmap is zoomed per pixel of mouse wheel scroll
const ZOOM_SPEED = 0.002;

// Pick at most 'maxCells' evenly spaced indices from 'start' to 'end' (not included)
const sampleIndices = (start, end, maxCells) => {
  const length = end - start;
  if (length <= maxCells) return Array.from(Array(length), (v, i) => start + i);
  const step = length / maxCells;
  return Array.from(Array(maxCells), (v, i) => start + Math.round(i * step));
};

const Heatmap = ({
  // The expected data format is an complex object
  inputData,
  // Maximum number of x and y cells
  xMaxCells = 110,
  yMaxCells = 260,
  // Function to set what text must appear in the hover tooltip
  onTooltip,
  // Function to be called when the user clicks in a heatmap cell
  onClick,
  // Title to be rendered over the legend
  // No legend will be rendered if it is blank
  legendTitle = '',
  // Colors to represent the values range from lower to higher (e.g. ['red', 'white', 'blue'])
  colorPlan,
  // Function to get the color of every value, which overrides the color plan (e.g. for categories)
  colorScale,
  // Titles for x and y axes
  xTitle,
  yTitle,
  minValue: customMinValue, // Add these new props
  maxValue: customMaxValue,
  // Color for NaN values
  NaNColor,
  // Width / height ratio of the heatmap cells area (e.g. the real proportions of a membrane)
  aspectRatio,
  // Blend neighbouring cells, for data sampled from a continuous surface
  smooth,
  // Draw the first row at the bottom instead of at the top
  reverseY = false,
}) => {
  // Zoomed window, in original data indices, or null when the whole heatmap is shown
  // It also keeps the data it belongs to, so a new dataset starts unzoomed
  // A ref keeps the latest value for wheel events which come before the next render
  const [zoom, setZoom] = useState(null);
  const zoomRef = useRef(null);
  // Animation frame which will apply pending zoom changes, so we render at most once per frame
  const zoomFrameRef = useRef(null);
  useEffect(() => () => cancelAnimationFrame(zoomFrameRef.current), []);
  const rawData = inputData && inputData.data;
  const activeZoom = zoom && zoom.data === rawData ? zoom : null;

  // Get the color scale limits from the whole dataset, so colors do not change when zooming
  // Use a loop since spreading a big matrix in Math.min/max would exceed the call stack
  const { minValue, maxValue } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    if (rawData) rawData.forEach(row => row.forEach(value => {
      if (isNaN(value)) return;
      if (value < min) min = value;
      if (value > max) max = value;
    }));
    return { minValue: customMinValue ?? min, maxValue: customMaxValue ?? max };
  }, [rawData, customMinValue, customMaxValue]);

  // Data processing
  const {
    data,
    xLabels,
    yLabels,
    xIndices,
    yIndices,
  } = useMemo(() => {
    // Return if the payload is not ready
    if (!rawData || rawData.length === 0) return {};

    // Get the data reference
    const rData = rawData;
    let rxLabels = inputData.xLabels;
    let ryLabels = inputData.yLabels;

    // Get data set x and y lengths
    const xLength = rData[0].length;
    const yLength = rData.length;

    // Check all rows to have the same length
    rData.forEach(row => {
      if (row.length !== xLength)
        throw new Error('All rows must have the same length');
    });

    // Create 1-n labels if they are not provided
    if (!rxLabels) rxLabels = Array.from(Array(xLength).keys());
    if (!ryLabels) ryLabels = Array.from(Array(yLength).keys());

    // Check that both lengths match as they should
    if (xLength !== rxLabels.length)
      console.error('Heatmap error: x labels do not match data dimensions');
    if (yLength !== ryLabels.length)
      console.error('Heatmap error: y labels do not match data dimensions');

    // Get the indices of the original columns and rows to be shown
    // Only the zoomed window is sampled, respecting the maximum x and y lengths
    const xIndices = sampleIndices(
      activeZoom ? Math.floor(activeZoom.x[0]) : 0,
      activeZoom ? Math.min(xLength, Math.ceil(activeZoom.x[1])) : xLength,
      xMaxCells);
    const yIndices = sampleIndices(
      activeZoom ? Math.floor(activeZoom.y[0]) : 0,
      activeZoom ? Math.min(yLength, Math.ceil(activeZoom.y[1])) : yLength,
      yMaxCells);
    // Rows are reversed once sampled, so the first row is drawn at the bottom
    if (reverseY) yIndices.reverse();

    // Save all processed data
    return {
      data: yIndices.map(y => {
        const row = rData[y];
        return xIndices.map(x => row[x]);
      }),
      xLabels: xIndices.map(x => rxLabels[x]),
      yLabels: yIndices.map(y => ryLabels[y]),
      xIndices,
      yIndices,
    };
    // WARNING: Changes in 'inputData' may be not detected
  }, [inputData, rawData, xMaxCells, yMaxCells, reverseY, activeZoom]);

  // Render loading or error messages according with the API response
  if (!inputData) return 'Heatmap Error: No "inputData" was provided';
  if (!inputData.data || inputData.data.length === 0)
    return 'Heatmap Error: The data field is empty or non existent';

  // The main value and axes values are the same, but not the incides
  // Since we reduced the dataset we must convert indices in order to match the original dataset
  const convertMousePosition = ({
    xIndex,
    yIndex,
    value,
    xAxisValue,
    yAxisValue,
  }) => ({
    xIndex: xIndices[xIndex],
    yIndex: yIndices[yIndex],
    value,
    xAxisValue,
    yAxisValue,
  });

  // Zoom in or out around the mouse position
  const handleZoom = ({ xFraction, yFraction, delta }) => {
    const xLength = rawData[0].length;
    const yLength = rawData.length;
    const current = zoomRef.current && zoomRef.current.data === rawData ? zoomRef.current : null;
    if (!current && delta > 0) return;
    const xSpan = current ? current.x[1] - current.x[0] : xLength;
    const ySpan = current ? current.y[1] - current.y[0] : yLength;
    // Stop zooming in both axes once any of them shows the minimum cells, so proportions are kept
    // Axes which have not more than the minimum cells are always shown whole and do not count
    const minFactor = Math.max(
      xLength > MIN_ZOOM_CELLS ? MIN_ZOOM_CELLS / xSpan : 0,
      yLength > MIN_ZOOM_CELLS ? MIN_ZOOM_CELLS / ySpan : 0);
    const factor = Math.max(minFactor, Math.exp(delta * ZOOM_SPEED));
    // Scale an axis window keeping the value under the mouse in the same place
    const zoomAxis = ([start, end], fraction, length) => {
      const span = end - start;
      const newSpan = length <= MIN_ZOOM_CELLS ? length : Math.min(length, span * factor);
      const anchor = start + fraction * span;
      const newStart = Math.min(length - newSpan, Math.max(0, anchor - fraction * newSpan));
      return [newStart, newStart + newSpan];
    };
    const x = zoomAxis(current ? current.x : [0, xLength], xFraction, xLength);
    // The mouse fraction is measured from the top, which is the last row when rows are reversed
    const y = zoomAxis(current ? current.y : [0, yLength], reverseY ? 1 - yFraction : yFraction, yLength);
    const isWhole = x[1] - x[0] >= xLength && y[1] - y[0] >= yLength;
    updateZoom(isWhole ? null : { data: rawData, x, y });
  };

  // Move the zoomed window along with the mouse when dragging
  const handlePan = ({ xFraction, yFraction }) => {
    const current = zoomRef.current && zoomRef.current.data === rawData ? zoomRef.current : null;
    if (!current) return;
    // Move an axis window the opposite way of the mouse, as if the heatmap was dragged
    const panAxis = ([start, end], fraction, length) => {
      const span = end - start;
      const newStart = Math.min(length - span, Math.max(0, start - fraction * span));
      return [newStart, newStart + span];
    };
    const x = panAxis(current.x, xFraction, rawData[0].length);
    // Rows go upwards when they are reversed
    const y = panAxis(current.y, reverseY ? -yFraction : yFraction, rawData.length);
    updateZoom({ data: rawData, x, y });
  };

  // Set the zoomed window and render it in the next frame
  // Several changes in the same frame are rendered only once
  const updateZoom = newZoom => {
    zoomRef.current = newZoom;
    if (!zoomFrameRef.current) zoomFrameRef.current = requestAnimationFrame(() => {
      zoomFrameRef.current = null;
      setZoom(zoomRef.current);
    });
  };

  const handleMouseClick = e => {
    if (!onClick) return;
    const mousePosition = convertMousePosition(e);
    return onClick(mousePosition);
  };

  const handleMouseTooltip = e => {
    if (!onTooltip) return;
    const mousePosition = convertMousePosition(e);
    return onTooltip(mousePosition);
  };

  // If there is only one column then make the heatmap shorter
  const rowsCount = data.length;
  const height = rowsCount === 1 ? '150px' : HEIGHT + 'px';

  // Render
  return (
    <>
      <D3HeatmapGrid
        data={data}
        xAxisValues={xLabels}
        yAxisValues={yLabels}
        colorPlan={colorPlan}
        colorScale={colorScale}
        xAxisLabel={xTitle}
        yAxisLabel={yTitle}
        onClick={handleMouseClick}
        onTooltip={handleMouseTooltip}
        onZoom={handleZoom}
        onPan={handlePan}
        pannable={!!activeZoom}
        maxCellsHeight={MAX_CELLS_HEIGHT}
        // With an aspect ratio, size the box roughly like the cells so they do not leave empty space
        style={aspectRatio
          ? { maxHeight: height, width: '100%', aspectRatio: String(aspectRatio) }
          : { height: height, width: '100%' }}
        minValue={minValue}  // Add these
        maxValue={maxValue}
        NaNColor={NaNColor}
        aspectRatio={aspectRatio}
        smooth={smooth}
      />
      {legendTitle && (
        <CardContent>
          <ColorLegend
            title={legendTitle}
            minValue={minValue}
            maxValue={maxValue}
            colorPlan={colorPlan}
          />
        </CardContent>
      )}
    </>
  );
};

export default Heatmap;
