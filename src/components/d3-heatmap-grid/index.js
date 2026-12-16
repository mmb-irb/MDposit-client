import React, { useRef, useEffect, useState, memo } from 'react';

import { getTextWidth, getTextSizeDOM } from '../../utils/document-measurer';

import { axisBottom, select, scaleLinear, scaleBand, axisLeft } from 'd3';

import { setTooltipPosition } from '../../utils/tooltip-position-manager';
import { useColorScheme } from '@mui/material/styles';

// Darker versions of the colours used in the scales, so they do not glare in dark mode
// Colours which are not here are left as they are
const DARK_COLORS = {
  white: '#303030',
  red: '#b71c1c',
  blue: '#1565c0',
  yellow: '#8a6d00',
  grey: '#505050',
  gray: '#505050',
};
export const darkenColor = color => DARK_COLORS[color] || color;

// Mouse movement, in pixels, after which a click becomes a drag
const DRAG_THRESHOLD = 4;

// According to d3 documentation
const defaultD3font = 'normal 10px sans-serif';
// Experimentally verfied
const titlesD3font = 'normal 14px sans-serif';

// DANI: Ni este 'memo' ni el 'useMemo' de dentro funcionan. Siempre se vuelve a calcular
// Lo óptimo sería que funcionase, ya que cada vez que el ususario hace click todo se vuelve a cargar
// Hay que construir una 'comparision function': https://reactjs.org/docs/react-api.html#reactmemo

// Input 'data' is expected to be an array of arrays (i.e. a matrix)
const D3HeatmapGrid = memo(
  ({
    data, // The main values
    xAxisValues = [], // String labels for the horizontal axis
    yAxisValues = [], // String labels for the vertical axis
    xAxisLabel, // String title for the horizontal axis
    yAxisLabel, // String title for the vertical axis
    maxCellsHeight = 40, // Set a maximum for cells size thus preventing extremly wide cells when there are few values in one dimension
    // DANI: maxCellsHeight funciona pero no he consegudio que el componente hijo se adapte al padre cuando el padre usa un maxHeight
    verticalPadding = 0,
    colorPlan = ['red', 'white', 'blue'],
    colorScale, // In case a color scale is passed it overrides the max, mid and min colors
    onTooltip, // Text to be rendered on the tooltip
    onClick, // Function to be called when clicking on the heatmap
    onZoom, // Function to be called on mouse wheel, with the mouse position and the scroll amount
    onPan, // Function to be called when dragging, with the mouse movement as a fraction of the heatmap size
    pannable = false, // Set if the heatmap can be dragged, to show it with the cursor
    flippedXAxisValues = true, // Set if values in x axis is horizontal (false) or vertical (true)
    margin = { top: 10, right: 10, bottom: 10, left: 10 },
    className,
    style,
    NaNColor, // Color for NaN (white by default, or dark in dark mode)
    minValue,
    maxValue,
    addBorder = true, // Add a border to each cell
    aspectRatio, // Keep the cells area at this width / height ratio, shrinking one side if needed
    smooth = false, // Blend the colors of neighbouring cells instead of drawing sharp blocks
  }) => {
    // In dark mode the scale colours are darkened
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    if (!data)
      throw new Error(
        `Data is missing. Data is mandatory for the heatmap representation`,
      );
    // Check that there are no duplicates in both x and y axes values
    // WARNING: Duplicates would not make the heatmap fail, but they will result in overlaps
    if (xAxisValues.length !== new Set(xAxisValues).size) {
      console.log(xAxisValues);
      throw new Error(`Duplicated values in the X axis. See console logs`);
    }
    if (yAxisValues.length !== new Set(yAxisValues).size) {
      console.log(yAxisValues);
      throw new Error(`Duplicated values in the Y axis. See console logs`);
    }

    // If any label is empty, fill it with 1-n numbers
    if (xAxisValues.length === 0)
      xAxisValues = Array.from(Array(data[0].length).keys());
    if (yAxisValues.length === 0)
      yAxisValues = Array.from(Array(data[0].length).keys());

    // Convert data to heatmap friendly format

    // Join all rows into a single array with all values
    const values = [].concat(...data);
    // Save the maximum and minimum values - excluding NaN values
    const validValues = values.filter(value => !isNaN(value));
    const maxv = maxValue ?? Math.max(...validValues);
    const minv = minValue ?? Math.min(...validValues);
    // Repeat the x labels as many times as rows are there
    const xlabs = [].concat(...Array(data.length).fill(xAxisValues));
    // Repeat each y label as many times as rows are there
    const ylabs = [];
    for (const lab of yAxisValues)
      ylabs.push(...Array(xAxisValues.length).fill(lab));
    // Fill an array with an object fo each d, x and y
    const fdata = [];
    for (const i in values) {
      fdata.push({ v: values[i], x: xlabs[i], y: ylabs[i] });
    }

    // Set the reference to the element where the heatmap will be allocated
    const containerRef = useRef(null);
    // Save the previous chart reference so we can remove it before a new render
    const previousCharts = useRef(null);
    // Keep the same canvas between renders, so the browser keeps sending it the wheel events
    // WARNING: Browsers send all wheel events of a scroll to the element which got the first one
    // WARNING: If the canvas was replaced while zooming then the page would scroll
    const canvasRef = useRef(null);
    // Keep the latest zoom handler, since the wheel listener is set only once
    const onZoomRef = useRef(onZoom);
    onZoomRef.current = onZoom;
    // Same for the drag handler
    const onPanRef = useRef(onPan);
    onPanRef.current = onPan;
    // Function to handle a click in the current render, which is set further
    const clickRef = useRef(null);
    // Cursor to be shown over the heatmap when not dragging
    const cursor = pannable ? 'grab' : onClick ? 'pointer' : '';
    const cursorRef = useRef(cursor);
    cursorRef.current = cursor;
    // Set while the mouse is dragging the heatmap
    const draggingRef = useRef(false);

    // Use a state as a workaround to force rerenders on window resize
    const [, setCurrentWindow] = useState(null);

    // ----------------------------------------------------------------------------------------

    // OFFSETS: Estimate the space needed for all the labels and titles to not overlap

    // Set a small offset to be added between normal labels and 90 degrees rotated labels
    // This offset is added between the y labels (normal) and the y title (rotated)
    // This offset is added between the x labels (rotated) and the x title (normal)
    const roatatedTextOffset = 9; // In px

    // Set a small offset to keep away the axis labels and the axis values
    // They are very close to the axis values by default
    const axisLabelsOffset = 9; // In px

    // Measure the height of normal and text and labels
    const textHeight = getTextSizeDOM('|', defaultD3font).height;
    const labelsHeight =
      getTextSizeDOM('|', titlesD3font).height + axisLabelsOffset;

    // Get the calculated widths of all y labels and select the maximum
    // In addition, add a small offset between labels and the axis which is added further
    // This offset is only in x axes, which are rotated 90 degrees and end too much close to the axis
    const maxXAxisWidth =
      Math.max(
        ...xAxisValues.map(label => getTextWidth(label, defaultD3font)),
      ) + roatatedTextOffset;
    // Get the calculated widths of all y labels and select the maximum
    const maxYAxisWidth = Math.max(
      ...yAxisValues.map(label => getTextWidth(label, defaultD3font)),
    );

    // In addition, add a small offset between labels and the axis which is added further
    // This offset is only in x axes, which are rotated 90 degrees and end too much close to the axis
    const xAxisLabelHegiht = xAxisLabel ? labelsHeight : 0;
    const yAxisLabelHeight = yAxisLabel ? labelsHeight + roatatedTextOffset : 0;

    // Finally, estimate the space needed by axes, titles, etc.
    const requiredXOffset = flippedXAxisValues
      ? maxXAxisWidth + xAxisLabelHegiht
      : textHeight + xAxisLabelHegiht;
    const requiredYOffset = yAxisValues.length === 1
      ? Math.max(maxYAxisWidth, getTextWidth(yAxisLabel, titlesD3font))
      : maxYAxisWidth + yAxisLabelHeight;

    // Set the dimensions and offsets of the graph
    const offset = {
      top: margin.top,
      right: margin.right,
      bottom: requiredXOffset + margin.bottom,
      left: requiredYOffset + margin.left,
    };

    // ----------------------------------------------------------------------------------------

    // The chart is assigned to a referenced 'div' which must be rendered first
    // All this process is runned after the render
    useEffect(() => {
      // Reset the chart
      // WARNING: For some reason, if this part is re-render the original render is not gone
      // WARNING: We must reset the element manually or infinite elements are rendered and stacked
      if (previousCharts.current)
        previousCharts.current.forEach(chart => chart.remove());

      // Get the current element where all this heatmap is placed
      const container = containerRef.current;
      // The first render, when there is no reference to the current element yet, we skip the process
      const {
        clientWidth: width,
        clientHeight: height,
      } = container.parentElement;

      // Calculate the available body width and height
      const availableBodyWidth = width - offset.left - offset.right;
      const availableBodyHeight = height - offset.top - offset.bottom;

      // Calculate the body width and height
      let bodyWidth = availableBodyWidth;
      let bodyHeight = maxCellsHeight
        ? Math.min(availableBodyHeight, maxCellsHeight * yAxisValues.length)
        : availableBodyHeight;
      if (aspectRatio) {
        if (bodyWidth > bodyHeight * aspectRatio) bodyWidth = bodyHeight * aspectRatio;
        else bodyHeight = bodyWidth / aspectRatio;
      }

      // Calculate the final used height
      const finalHeight = offset.top + bodyHeight + offset.bottom

      // Calculate how many labels we can show in any axis while avoiding overlapping
      // Take in count that bottom labels are rotated 90º, so it is their height that counts
      // The '* 1.05' is to grant a small padding
      const xSlots =
        bodyWidth / ((flippedXAxisValues ? textHeight : maxXAxisWidth) * 1.05);
      const ySlots = bodyHeight / (textHeight * 1.05);

      // Estimate how many labels we must skip to reach the desired number
      const xstep = Math.ceil(xAxisValues.length / xSlots);
      const ystep = Math.ceil(yAxisValues.length / ySlots);

      // Use canvas to display the heatmap blocks since d3 is not as efficient
      // Canvas is set this way so we can access this specific element later
      // WARNING: Using the 'document.getElementById' is risky since there may be more
      // WARNING: e.g. the color legend
      if (!canvasRef.current) {
        const newCanvas = document.createElement('CANVAS');
        container.appendChild(newCanvas);
        // Zoom with the mouse wheel
        // The listener is not passive so the page never scrolls while the mouse is over the heatmap
        newCanvas.addEventListener('wheel', e => {
          e.preventDefault();
          if (!onZoomRef.current) return;
          const canvasRect = newCanvas.getBoundingClientRect();
          // Get the scroll in pixels, whatever the unit of the event is
          let delta = e.deltaY;
          if (e.deltaMode === 1) delta *= 16;
          else if (e.deltaMode === 2) delta *= canvasRect.height;
          onZoomRef.current({
            xFraction: (e.clientX - canvasRect.left) / canvasRect.width,
            yFraction: (e.clientY - canvasRect.top) / canvasRect.height,
            delta,
          });
        }, { passive: false });
        // Drag to pan the heatmap
        // A mouse release with barely no movement is a click instead
        newCanvas.addEventListener('mousedown', downEvent => {
          if (downEvent.button !== 0) return;
          // Prevent text selection while dragging
          downEvent.preventDefault();
          let lastX = downEvent.clientX;
          let lastY = downEvent.clientY;
          // Listen to the window so dragging keeps working when the mouse leaves the heatmap
          const handleMove = moveEvent => {
            if (!draggingRef.current) {
              const distance = Math.hypot(
                moveEvent.clientX - downEvent.clientX,
                moveEvent.clientY - downEvent.clientY);
              if (distance < DRAG_THRESHOLD) return;
              draggingRef.current = true;
              newCanvas.style.cursor = 'grabbing';
            }
            const canvasRect = newCanvas.getBoundingClientRect();
            if (onPanRef.current) onPanRef.current({
              xFraction: (moveEvent.clientX - lastX) / canvasRect.width,
              yFraction: (moveEvent.clientY - lastY) / canvasRect.height,
            });
            lastX = moveEvent.clientX;
            lastY = moveEvent.clientY;
          };
          const handleUp = upEvent => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleUp);
            const wasDragging = draggingRef.current;
            draggingRef.current = false;
            newCanvas.style.cursor = cursorRef.current;
            if (!wasDragging && clickRef.current) clickRef.current(upEvent);
          };
          window.addEventListener('mousemove', handleMove);
          window.addEventListener('mouseup', handleUp);
        });
        canvasRef.current = newCanvas;
      }
      const canvasElement = canvasRef.current;
      const canvas = select(canvasElement)
        .attr('id', 'canvas')
        .attr('width', bodyWidth)
        .attr('height', bodyHeight)
        .style('position', 'absolute')
        .style('top', offset.top + 'px')
        .style('left', offset.left + 'px')
        .style('cursor', draggingRef.current ? 'grabbing' : cursor);
      const canvasContext = canvas
        .node()
        .getContext('2d' /*, {desynchronized: true}*/);

      // append the svg object to the body of the page
      const svg = select(container)
        .append('svg')
        .attr('id', 'svg')
        .attr('viewBox', [0, 0, width, finalHeight]);

      // Build X scales and axis:
      const x = scaleBand()
        .range([offset.left, bodyWidth + offset.left])
        .domain(xAxisValues)
        .paddingInner(0);

      const xAxis = svg
        .append('g')
        .attr('transform', 'translate(0,' + (bodyHeight + offset.top) + ')')
        .call(
          axisBottom(x).tickFormat((d, i) => {
            if (i % xstep === 0) return d;
            else return '';
          }),
        )
        .selectAll('text');

      if (flippedXAxisValues) {
        xAxis
          .style('text-anchor', 'end')
          .attr('dx', -roatatedTextOffset + 'px')
          .attr('dy', -roatatedTextOffset + 'px')
          .attr('transform', 'rotate(-90)');
      }

      // Build the X axis label
      svg
        .append('text')
        .attr('class', 'x label')
        .attr('text-anchor', 'middle')
        .attr('x', offset.left + bodyWidth / 2)
        .attr('y', offset.top + bodyHeight + requiredXOffset)
        .text(xAxisLabel);

      // Build Y scales and axis:
      const y = scaleBand()
        .domain(yAxisValues)
        .range([offset.top, bodyHeight + offset.top])
        .padding(verticalPadding);

      svg
        .append('g')
        .attr('transform', 'translate(' + offset.left + ', 0)')
        .call(
          axisLeft(y).tickFormat((d, i) => {
            if (i % ystep === 0) return d;
            else return '';
          }),
        );

      // Build the Y axis label
      if (yAxisValues.length === 1) {
        svg
          .append('text')
          .attr('class', 'y label')
          .attr('text-anchor', 'start')
          .attr('x', 0)
          .attr('y', margin.top + bodyHeight)
          .text(yAxisLabel);
      } else {
        svg
          .append('text')
          .attr('class', 'y label')
          .attr('text-anchor', 'middle')
          .attr('x', -(offset.top + bodyHeight / 2))
          .attr('y',
            margin.left +
              yAxisLabelHeight -
              roatatedTextOffset -
              axisLabelsOffset,
          )
          .attr('transform', 'rotate(-90)')
          .text(yAxisLabel);
      }

      // Build color scale
      const myColor = value => {
        if (isNaN(value)) {
          return NaNColor ?? (isDark ? darkenColor('white') : '#ffffff');
        }
        
        const colorMapper = colorScale 
          ? colorScale 
          : scaleLinear()
              .range(isDark ? colorPlan.map(darkenColor) : colorPlan)
              .domain([minv, (minv + maxv) / 2, maxv]);
              
        return colorMapper(value);
      };

      // Get cell size according to d3 scale band
      const cellWidth = x.bandwidth();
      const cellHeight = y.bandwidth();

      // Display heatmap cells using canvas
      if (smooth) {
        // Draw one pixel per cell, leaving NaN cells transparent so their color does not blend with the rest
        const cells = document.createElement('canvas');
        cells.width = data[0].length;
        cells.height = data.length;
        const cellsContext = cells.getContext('2d');
        data.forEach((row, cy) => row.forEach((value, cx) => {
          if (isNaN(value)) return;
          cellsContext.fillStyle = myColor(value);
          cellsContext.fillRect(cx, cy, 1, 1);
        }));
        // Let the canvas interpolate the cells when scaling them to the body size
        canvasContext.imageSmoothingQuality = 'high';
        canvasContext.drawImage(cells, 0, 0, bodyWidth, bodyHeight);
        // Cut the blurred borders of NaN areas half way, so they follow a smooth line instead of the cells
        // Keep a ramp of about one pixel to antialias it
        const image = canvasContext.getImageData(0, 0, canvasElement.width, canvasElement.height);
        for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] - 128) * 4 + 128;
        canvasContext.putImageData(image, 0, 0);
        // Paint NaN areas behind
        canvasContext.globalCompositeOperation = 'destination-over';
        canvasContext.fillStyle = NaNColor;
        canvasContext.fillRect(0, 0, bodyWidth, bodyHeight);
      }
      else data.forEach((row, cy) => {
        const yPosition = y(yAxisValues[cy]) - offset.top;
        row.forEach((value, cx) => {
          const xPosition = x(xAxisValues[cx]) - offset.left;
          canvasContext.fillStyle = myColor(value);
          canvasContext.fillRect(xPosition, yPosition, cellWidth, cellHeight);
        
        if (addBorder){  
          // Add border
          canvasContext.strokeStyle = myColor(value); // Use same color as fill
          canvasContext.lineWidth = 1;
          canvasContext.strokeRect(xPosition, yPosition, cellWidth, cellHeight);}
        });
      });

      // Get the current mouse position in a standard format
      const getMousePosition = e => {
        // Get canvas current position
        // WARNING: This line must be inside the function since canvas position may change when scrolling
        const canvasRect = canvasElement.getBoundingClientRect();
        // Get the exact mouse positions
        const xPosition = e.clientX - canvasRect.left;
        const yPosition = e.clientY - canvasRect.top;
        // Calculate the equivalent x and y indexes
        let xIndex = Math.floor(xPosition / x.step());
        let yIndex = Math.floor(yPosition / y.step());
        // Sometimes it may happend in the borders of the heatmap that ihe index is out of range
        const xLimit = data[0].length - 1;
        if (xIndex < 0) xIndex = 0;
        if (xIndex > xLimit) xIndex = xLimit;
        const yLimit = data.length - 1;
        if (yIndex < 0) yIndex = 0;
        if (yIndex > yLimit) yIndex = yLimit;
        // Get also the equivalent axis values and the cell value
        const xAxisValue = xAxisValues[xIndex];
        const yAxisValue = yAxisValues[yIndex];
        const value = data[yIndex][xIndex];
        return { xIndex, yIndex, value, xAxisValue, yAxisValue };
      };

      // Clear mouse handlers from the previous render, since the canvas is reused
      canvasElement.onmousemove = null;
      canvasElement.onmouseleave = null;

      // In case there is a tooltip, handle how to show it
      let tooltip;
      if (onTooltip) {
        // Set up the tooltip, which is hidden by default
        tooltip = document.createElement('div');
        Object.assign(tooltip.style, {
          display: 'none',
          position: 'absolute',
          pointerEvents: 'none',
          backgroundColor: 'rgba( 0, 0, 0, 0.6 )',
          color: 'lightgrey',
          padding: '8px',
          fontFamily: 'sans-serif',
        });
        container.appendChild(tooltip);

        canvasElement.onmousemove = e => {
          // Get current mouse position
          const mousePosition = getMousePosition(e);
          // Set the tooltip text
          tooltip.innerText = onTooltip(mousePosition);
          //console.log(xIndex + ',' + yIndex);
          // Set the tooltip position inside the heatmap
          tooltip.style.display = 'inline-block';
          const {
            x: xTooltipPosition,
            y: yTooltipPosition,
          } = setTooltipPosition(
            container,
            tooltip,
            { x: e.clientX, y: e.clientY },
            3,
          );
          tooltip.style.left = xTooltipPosition + 'px';
          tooltip.style.top = yTooltipPosition + 'px';
        };
        canvasElement.onmouseleave = () => {
          tooltip.style.display = 'none';
        };
      }

      // Handle when a cell is clicked
      clickRef.current = onClick ? e => onClick(getMousePosition(e)) : null;

      // Record all elements which must be removed manually when re-rendering
      // The canvas is not removed but reused
      previousCharts.current = tooltip ? [svg, tooltip] : [svg];

      const handleResize = () => {
        setCurrentWindow({
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
        });
      };
      window.addEventListener('resize', handleResize);

      // Cleaning function
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }); // This useEffect has no dependencies

    // Finally, render the heatmap
    return (
      // It is important to specify a height value
      // Otherwise canvas and svg may be not coordinated
      <div
        className={className}
        style={style ? style : className ? undefined : { height: '600px', width: '600px' }}
      >
        <div
          ref={containerRef}
          id={'container'}
          // WARNING: This width 100% may seem redundant, but chrome needs it
          style={{ position: 'relative', width: '100%', height: '100%' }}
        />
      </div>
    );
  },
);

export default D3HeatmapGrid;
