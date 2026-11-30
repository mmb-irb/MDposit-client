import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import { useTheme, useColorScheme } from '@mui/material/styles';
import createChartTooltip from '../../utils/chart-tooltip';


// Set the size of the axis numbers
const axisNumbersFontSize = "12px";
const axisLabelsFontSize = "14px";

const TimelineChart = ({ data, className }) => {
  const containerRef = useRef();
  const svgRef = useRef();
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  // Get the provided theme
  const theme = useTheme();
  // The dark colour would be dim against the dark mode background
  // Without a mode chosen by the user the mode is 'system', and then it is systemMode which
  // says whether the browser/OS asked for the dark scheme
  const { mode, systemMode } = useColorScheme();
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark';
  const projectsColor = isDark ? theme.palette.primary.light : theme.palette.primary.dark;
  // The MDs line takes the text colour rather than another colour of the host palette
  // Two colours of a same palette may be two shades of a same hue (e.g. two indigos here, two
  // cyans in cineca), and then the two lines cannot be told apart. The text colour is the one
  // colour of the theme which contrasts with the background and with any host colour, and every
  // host has it: the secondary colour is '#fafafa' unless the host sets its own
  // It is taken as the CSS variable, which is the one that follows the colour scheme: the value
  // in the theme object is the one of the light scheme, whatever scheme is being displayed
  const mdsColor = 'var(--mui-palette-text-primary)';

  // Observe container size changes
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!data || !data.length) return;
    const { width, height } = dimensions;
  
    // Clear any existing chart
    d3.select(svgRef.current).selectAll("*").remove();

    // Set dimensions and margins
    // The sides only have to fit the axis numbers now that the names sit over them
    const margin = { top: 46, right: 62, bottom: 56, left: 62 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Parse dates and format for x-axis
    const parseDate = d => {
      const [year, month] = d.split('-');
      return new Date(year, month - 1);
    };
    
    // Create scales
    const x = d3.scaleTime()
      .domain(d3.extent(data, d => parseDate(d.date)))
      .range([0, innerWidth]);

    // Both Y axes get the same number of intervals, so they share the grid lines, each with a round step
    const tickCount = 5;
    // The step is rounded up, so the top of an axis is its step as many times as intervals there
    // are. A ladder of few steps overshoots: with 2 and 5 alone, 276,736 MDs over 5 intervals
    // needs a step of 55,347, takes 100,000 and tops the axis at 500,000, which leaves the
    // highest intervals of the grid empty. These rungs are close enough to keep that space
    const STEP_MULTIPLES = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    const roundStep = max => {
      const rawStep = Math.max(1, max) / tickCount;
      const magnitude = 10 ** Math.floor(Math.log10(rawStep));
      // These are counts, so the step has no decimals
      return STEP_MULTIPLES.map(multiple => multiple * magnitude)
        .filter(Number.isInteger).find(step => step >= rawStep);
    };
    const y1Step = roundStep(d3.max(data, d => d.totalProjects));
    const y2Step = roundStep(d3.max(data, d => d.totalMds));

    // Primary Y-axis scale (for projects)
    const y1 = d3.scaleLinear()
      .domain([0, y1Step * tickCount])
      .range([innerHeight, 0]);

    // Secondary Y-axis scale (for MDs)
    const y2 = d3.scaleLinear()
      .domain([0, y2Step * tickCount])
      .range([innerHeight, 0]);

    // Create axes — use same tick count; grid lines align with left axis
    // One tick per year. A growth that crosses no new year gets the year of its first month
    const yearTicks = x.ticks(d3.timeYear.every(1));
    const xAxis = d3.axisBottom(x)
      .tickValues(yearTicks.length > 0 ? yearTicks : [x.domain()[0]])
      .tickFormat(d3.timeFormat("%Y"));

    const y1TickValues = d3.range(tickCount + 1).map(i => i * y1Step);
    const y2TickValues = d3.range(tickCount + 1).map(i => i * y2Step);

    // The numbers of both Y axes float next to the grid, with no line and no tick of their own
    const y1Axis = d3.axisLeft(y1).tickValues(y1TickValues).tickSize(0).tickPadding(8);
    const y2Axis = d3.axisRight(y2).tickValues(y2TickValues).tickSize(0).tickPadding(8);

    // Add horizontal grid lines (using shared y1 tick values)
    svg.append("g")
      .attr("class", "grid")
      .call(
        d3.axisLeft(y1)
          .tickValues(y1TickValues)
          .tickSize(-innerWidth)
          .tickFormat("")
      )
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").style("stroke", "var(--mui-palette-divider)"));

    // Add X axis
    // Its line is left out: the grid line of the zero is already there
    svg.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .style("font-size", axisNumbersFontSize)
      .call(xAxis)
      .call(g => g.select(".domain").remove());

    // Add primary Y axis (projects)
    // Its numbers wear the colour of the projects line, which is what ties the line to this axis
    // Neither Y axis draws its line, so nothing but the grid crosses the chart
    const y1AxisGroup = svg.append("g")
      .style("font-size", axisNumbersFontSize)
      .call(y1Axis)
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").style("fill", projectsColor));

    // Add secondary Y axis (MDs)
    const y2AxisGroup = svg.append("g")
      .attr("transform", `translate(${innerWidth}, 0)`)
      .style("font-size", axisNumbersFontSize)
      .call(y2Axis)
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").style("fill", mdsColor));

    // Create the line generators
    const projectLine = d3.line()
      .x(d => x(parseDate(d.date)))
      .y(d => y1(d.totalProjects))
      .curve(d3.curveMonotoneX);

    const mdLine = d3.line()
      .x(d => x(parseDate(d.date)))
      .y(d => y2(d.totalMds))
      .curve(d3.curveMonotoneX);

    // Add the line paths
    // Projects line
    svg.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", projectsColor)
      .attr("stroke-width", 3)
      .attr("d", projectLine);

    // MDs line
    svg.append("path")
      .datum(data)
      .attr("fill", "none")
      .style("stroke", mdsColor)
      .attr("stroke-width", 3)
      .attr("d", mdLine);

    // Add tooltip functionality
    const tooltip = createChartTooltip();
    // With many months a dot on each one beads the lines, so then a dot shows only under the mouse
    const dotsAlwaysShown = data.length <= 24;
    const dotRadius = dotsAlwaysShown ? 4 : 6;
    const restingDotOpacity = dotsAlwaysShown ? 1 : 0;

    // Add tooltip handlers for Projects
    const showTooltipProjects = function(d) {
      d3.select(this).attr("fill-opacity", 1);
      tooltip.show(`
        <strong>Date:</strong> ${d.date}<br>
        <strong>New Projects:</strong> ${d.newProjects.toLocaleString()}<br>
        <strong>Total Projects:</strong> ${d.totalProjects.toLocaleString()}
      `, d3.event);
    };

    // Add tooltip handlers for MDs
    const showTooltipMds = function(d) {
      d3.select(this).attr("fill-opacity", 1);
      tooltip.show(`
        <strong>Date:</strong> ${d.date}<br>
        <strong>New MDs:</strong> ${d.newMds.toLocaleString()}<br>
        <strong>Total MDs:</strong> ${d.totalMds.toLocaleString()}
      `, d3.event);
    };

    const hideTooltip = function() {
      d3.select(this).attr("fill-opacity", restingDotOpacity);
      tooltip.hide();
    };

    // Add dots for data points - Projects
    svg.selectAll(".dot-projects")
      .data(data)
      .enter()
      .append("circle")
      .attr("class", "dot-projects")
      .attr("cx", d => x(parseDate(d.date)))
      .attr("cy", d => y1(d.totalProjects))
      .attr("r", dotRadius)
      .attr("fill-opacity", restingDotOpacity)
      .attr("fill", projectsColor)
      .style("cursor", "pointer")
      .on("mouseover", showTooltipProjects)
      .on("mouseout", hideTooltip);

    // Add dots for data points - MDs
    svg.selectAll(".dot-mds")
      .data(data)
      .enter()
      .append("circle")
      .attr("class", "dot-mds")
      .attr("cx", d => x(parseDate(d.date)))
      .attr("cy", d => y2(d.totalMds))
      .attr("r", dotRadius)
      .attr("fill-opacity", restingDotOpacity)
      .style("fill", mdsColor)
      .style("cursor", "pointer")
      .on("mouseover", showTooltipMds)
      .on("mouseout", hideTooltip);

    // Add axes labels
    svg.append("text")
      .attr("transform", `translate(${innerWidth / 2}, ${innerHeight + 44})`)
      .style("text-anchor", "middle")
      .style("font-size", axisLabelsFontSize)
      .text("Upload Date");

    // Name each axis over its own numbers, which makes the legend
    // The name wears the colour of its line, so nothing has to be matched across the chart
    // The numbers are measured so the name sits centred on them, whatever their width
    // Only the texts are measured: the ticks are kept as lines of no length at the axis itself,
    // and they would pull the centre of the whole group towards the chart
    const numbersCentre = (group, offset) => {
      const boxes = group.selectAll("text").nodes().map(node => node.getBBox());
      const from = d3.min(boxes, box => box.x);
      const to = d3.max(boxes, box => box.x + box.width);
      return offset + (from + to) / 2;
    };
    [
      { text: 'Projects', colour: projectsColor, x: numbersCentre(y1AxisGroup, 0) },
      { text: 'MDs', colour: mdsColor, x: numbersCentre(y2AxisGroup, innerWidth) },
    ].forEach(({ text, colour, x: labelX }) => {
      svg.append("text")
        .attr("x", labelX)
        .attr("y", -22)
        .style("text-anchor", "middle")
        .style("fill", colour)
        .style("font-size", axisLabelsFontSize)
        .style("font-weight", 600)
        .text(text);
    });

    // The tooltip goes away with this drawing of the chart
    return tooltip.remove;
  }, [data, dimensions, mdsColor, projectsColor]);

  return (
    <div ref={containerRef} className={className} style={{ width: '100%', height: '100%' }}>
      <svg ref={svgRef} style={{ display: 'block' }} />
    </div>
  );
};

export default TimelineChart;