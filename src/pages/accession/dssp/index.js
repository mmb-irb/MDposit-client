import React, { useState, useContext, useMemo, useCallback, useRef } from 'react';
import { useInView } from 'react-intersection-observer';

import { CardContent, Typography } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';

import { ColormakerRegistry } from 'ngl';

import Card from '../../../components/animated-card';
import ViewerWithControls from '../../../components/viewer-with-controls';
import Loading from '../../../components/loading';
import Heatmap from '../../../components/heatmap';
import Graph from '../../../components/graph';
import SimpleLegend from '../../../components/simple-legend';

import useAPI from '../../../hooks/use-api';

import { ProjectCtx } from '../../../contexts';

import { BASE_PATH_PROJECTS } from '../../../utils/constants';

import style from './style.module.css';

// Define permanent options for the "useInView"
const useInViewOptions = { triggerOnce: true, rootMargin: '100px' };

// DSSP codes, as written by gmx dssp, with their names and colors
// Colors follow the VMD secondary structure colors when there is one (helices, strand, bridge and turn)
const DSSP_CODES = [
  { code: 'H', name: 'Alpha helix', color: '#9b30d9' },
  { code: 'G', name: '3-10 helix', color: '#3f63d6' },
  { code: 'I', name: 'Pi helix', color: '#d62728' },
  { code: 'P', name: 'Polyproline II helix', color: '#ff9f1c' },
  { code: 'E', name: 'Strand', color: '#f2c200' },
  { code: 'B', name: 'Isolated bridge', color: '#b5835a' },
  { code: 'T', name: 'Turn', color: '#2bb6c2' },
  { code: 'S', name: 'Bend', color: '#7cc46a' },
  { code: '~', name: 'Loop', color: '#d9d9d9', darkColor: '#4a4a4a' },
];
// Index of every code in the list above, which is the value of the code in the heatmap
const CODE_INDICES = Object.fromEntries(DSSP_CODES.map(({ code }, i) => [code, i]));
// Color of every code in the viewer, as a number
const CODE_VIEWER_COLORS = Object.fromEntries(DSSP_CODES.map(({ code, color }) => [code, parseInt(color.substring(1), 16)]));

// Groups of codes whose content is shown along the trajectory
const CONTENT_GROUPS = [
  { name: 'Helix (H, G, I)', codes: 'HGI', color: '#9b30d9' },
  { name: 'Strand (E, B)', codes: 'EB', color: '#d4a800' },
  { name: 'Other (P, T, S, loop)', codes: 'PTS~', color: 'grey' },
];

// Color of the residues with no code in the viewer (e.g. ligands or water)
const NO_CODE_COLOR = 0xffffff;
// Mark of the viewer representations colored by the codes of the current frame
const DSSP_REFERENCE = 'dssp';

const Dssp = () => {
  // Track if the viewer is on screen, so it is only loaded when needed
  const [nglRef, isNglVisible] = useInView(useInViewOptions);

  // In dark mode the loop color is darker, so it does not glare
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Get the current project data
  const { accessionAndMdNumber, metadata, topology } = useContext(ProjectCtx);

  // Get the default representations
  const defaultRepresentations = topology && topology.defaultRepresentations;

  // Set refs to the viewer and the graph which allow access to their exposed methods
  const viewerRef = useRef(null);
  const graphRef = useRef(null);

  // Send a request to the API with the url of the specific analysis
  const { loading, payload, error } = useAPI(
    `${BASE_PATH_PROJECTS}/${accessionAndMdNumber}/analyses/dssp/`,
  );

  // Residue selected by clicking the heatmap, to be highlighted in the viewer
  const [selectedResidueIndex, setSelectedResidueIndex] = useState(null);

  // Process the analysis data
  const {
    formatError,
    residues,
    frames,
    heatmapData,
    xAxisStep,
    xAxisLabel,
    isEnsemble,
    xTooltip,
    contentData,
    codeContents,
    getFrameScheme,
    components,
    representations,
  } = useMemo(() => {
    if (!topology || !metadata || !payload || !defaultRepresentations) return {};
    // Check the data to be as expected
    const residues = payload.residues;
    const frames = payload.frames;
    if (!Array.isArray(residues) || !Array.isArray(frames) || frames.length === 0)
      return { formatError: 'The secondary structure analysis has an unknown format' };
    if (residues.some(residueIndex => residueIndex >= topology.residueCount))
      return { formatError: 'Residues in the secondary structure analysis are not in the topology' };
    if (frames.some(codes => codes.length !== residues.length))
      return { formatError: 'Some frames in the secondary structure analysis miss residues' };
    const framesNumber = frames.length;

    // Set the x axis: time when we know it, frames otherwise
    const frameStep = payload.step;
    const timeLength = metadata.timeLength;
    const isEnsemble = metadata.TYPE === 'ensemble';
    let xAxisStep;
    let xAxisLabel;
    let xTooltip;
    let xLabel;
    if (isEnsemble || !timeLength || framesNumber < 2) {
      xAxisStep = frameStep;
      xAxisLabel = 'Frames';
      xTooltip = xValue => 'frame ' + xValue;
      xLabel = f => String(f * frameStep);
    } else {
      xAxisStep = timeLength / (framesNumber - 1);
      xAxisLabel = 'Time (ns)';
      xTooltip = xValue => +xValue.toFixed(2) + ' ns';
      // Use enough decimals for every label to be different from the next one
      const decimals = Math.max(0, Math.ceil(-Math.log10(xAxisStep))) + 1;
      xLabel = f => (f * xAxisStep).toFixed(decimals);
    }

    // Set the heatmap data: one row per residue and one column per frame, with the index of the code
    // Codes which are not known are left as NaN, so they are not colored
    const data = residues.map((residueIndex, r) =>
      frames.map(codes => CODE_INDICES[codes[r]] ?? NaN));
    // Label residues by their names, but make sure labels are not repeated since the heatmap needs unique labels
    const usedLabels = new Set();
    const yLabels = residues.map(residueIndex => {
      let label = topology.getResidueByIndex(residueIndex).standardLabel;
      if (usedLabels.has(label)) label += ` [${residueIndex}]`;
      usedLabels.add(label);
      return label;
    });
    const xLabels = frames.map((codes, f) => xLabel(f));
    const heatmapData = { data, xLabels, yLabels };

    // Count every code in every frame and residue
    const contentData = {};
    CONTENT_GROUPS.forEach(({ name, color }) => (contentData[name] = { data: [], color }));
    const codeCounts = Object.fromEntries(DSSP_CODES.map(({ code }) => [code, 0]));
    frames.forEach(codes => {
      const frameCounts = {};
      for (let r = 0; r < codes.length; r++) {
        const code = codes[r];
        frameCounts[code] = (frameCounts[code] || 0) + 1;
      }
      for (const [code, count] of Object.entries(frameCounts))
        if (code in codeCounts) codeCounts[code] += count;
      // Get the percentage of residues in every group of codes
      CONTENT_GROUPS.forEach(({ name, codes: groupCodes }) => {
        let count = 0;
        for (const code of groupCodes) count += frameCounts[code] || 0;
        contentData[name].data.push(count / codes.length * 100);
      });
    });
    const totalCodes = framesNumber * residues.length;
    const codeContents = Object.fromEntries(Object.entries(codeCounts)
      .map(([code, count]) => [code, count / totalCodes * 100]));

    // Color residues in the viewer by their codes in the current frame
    // Every frame has its own color scheme, which is made the first time the frame is shown
    const residuePositions = {};
    residues.forEach((residueIndex, r) => (residuePositions[residueIndex] = r));
    const frameSchemes = new Map();
    const getFrameScheme = frame => {
      let scheme = frameSchemes.get(frame);
      if (scheme) return scheme;
      const codes = frames[frame];
      scheme = ColormakerRegistry.addScheme(function () {
        this.atomColor = atom => {
          const r = residuePositions[atom.residueIndex];
          if (r === undefined) return NO_CODE_COLOR;
          return CODE_VIEWER_COLORS[codes[r]] ?? NO_CODE_COLOR;
        };
      });
      frameSchemes.set(frame, scheme);
      return scheme;
    };
    const representations = defaultRepresentations.map(representation => ({
      ...representation,
      color: 'custom',
      customScheme: getFrameScheme(0),
      reference: DSSP_REFERENCE,
    }));

    // Load the analysed frames from the main trajectory
    const trajectoryUrl = `/files/trajectory?frames=1:${metadata.mdFrames}:${frameStep}`;
    const components = [{ trajectoryURLs: [trajectoryUrl] }];

    return {
      residues,
      frames,
      heatmapData,
      xAxisStep,
      xAxisLabel,
      isEnsemble,
      xTooltip,
      contentData,
      codeContents,
      getFrameScheme,
      components,
      representations,
    };
  }, [payload, topology, metadata, defaultRepresentations]);

  // Set the colors of the codes in the heatmap, by their index
  const colorScale = useCallback(
    codeIndex => {
      const { color, darkColor } = DSSP_CODES[codeIndex];
      return isDark && darkColor ? darkColor : color;
    },
    [isDark],
  );

  // Set the legend entries, with the percentage of every code in the whole analysis
  const legendEntries = useMemo(() => {
    if (!codeContents) return [];
    return DSSP_CODES.map(({ code, name, color, darkColor }) => ({
      label: `${name} (${code}): ${codeContents[code].toFixed(1)}%`,
      color: isDark && darkColor ? darkColor : color,
    }));
  }, [codeContents, isDark]);

  // Move the viewer to a frame
  const showFrame = useCallback(frame => {
    if (!viewerRef.current) return;
    viewerRef.current.togglePlaying(false);
    viewerRef.current.currentFrame = frame;
  }, []);

  // Frame whose codes color the viewer, which starts with the first frame
  const coloredFrameRef = useRef(0);

  // When the viewer changes the frame, mark it in the graph and color the residues by their codes in this frame
  // This is done without rendering this page again, which would draw the heatmap again
  const handleFrameProgress = useCallback(
    progress => {
      if (!frames) return;
      // Progress is a float number from 0 to 1
      const frame = Math.round(progress * (frames.length - 1));
      if (graphRef.current) graphRef.current.marks = [{ x: frame }];
      if (frame === coloredFrameRef.current || !viewerRef.current) return;
      coloredFrameRef.current = frame;
      const scheme = getFrameScheme(frame);
      viewerRef.current.setFinalRepresentations(previousRepresentations => {
        if (!previousRepresentations) return previousRepresentations;
        return previousRepresentations.map(representation =>
          representation.reference === DSSP_REFERENCE
            ? { ...representation, customScheme: scheme }
            : representation);
      });
    },
    [frames, getFrameScheme],
  );

  // Show the residue, time and code when hovering a heatmap cell
  const handleHeatmapTooltip = useCallback(
    ({ xIndex, yIndex }) => {
      const code = frames[xIndex][yIndex];
      const codeIndex = CODE_INDICES[code];
      const codeName = codeIndex === undefined ? 'Unknown' : DSSP_CODES[codeIndex].name;
      return `${heatmapData.yLabels[yIndex]}\n${xTooltip(xIndex * xAxisStep)}\n${codeName} (${code})`;
    },
    [frames, heatmapData, xTooltip, xAxisStep],
  );

  // Show the frame and highlight the residue when clicking a heatmap cell
  const handleHeatmapClick = useCallback(
    ({ xIndex, yIndex }) => {
      setSelectedResidueIndex(residues[yIndex]);
      showFrame(xIndex);
      if (graphRef.current) graphRef.current.marks = [{ x: xIndex }];
    },
    [residues, showFrame],
  );

  const selectedResidueIndices = useMemo(
    () => (selectedResidueIndex === null ? [] : [selectedResidueIndex]),
    [selectedResidueIndex],
  );

  // Render loading or error messages according with the API response
  if (loading) return <Loading />;
  else if (error) return error.toString();
  else if (!payload) return 'Something bad happened';
  if (!topology || !metadata) return <Loading />;
  if (formatError) return formatError;
  if (!heatmapData) return <Loading />;

  return (
    <>
      <Card className={style.heatmapcard}>
        <div className={style.heatmap}>
          <Heatmap
            inputData={heatmapData}
            colorScale={colorScale}
            onTooltip={handleHeatmapTooltip}
            onClick={handleHeatmapClick}
            xTitle={xAxisLabel}
            yTitle={'Residues'}
            minValue={0}
            maxValue={DSSP_CODES.length - 1}
          />
        </div>
        <CardContent className={style.legendcontent}>
          <SimpleLegend entries={legendEntries} className={style.legend} />
        </CardContent>
      </Card>
      <Card className={style.graphcard}>
        <CardContent className={style.graphcontent}>
          <Typography variant="subtitle1">Secondary structure content</Typography>
          <Graph
            yData={contentData}
            step={xAxisStep}
            xAxisLabel={xAxisLabel}
            yAxisLabel={'Residues (%)'}
            type={isEnsemble ? 'dots' : 'line'}
            xTooltip={xTooltip}
            onSelect={showFrame}
            displayLegend
            className={style.graph}
            ref={graphRef}
          />
        </CardContent>
      </Card>
      <Card className={style.nglcard} ref={nglRef}>
        {/* Render the viewer when it is on screen */}
        {isNglVisible ? (
          <ViewerWithControls
            className={style.container}
            startingComponents={components}
            startingRepresentations={representations}
            selectedResidueIndices={selectedResidueIndices}
            onProgress={handleFrameProgress}
            ref={viewerRef}
            framesSelect={false}
            allowPlaying={false}
          />
        ) : (
          <div style={{ height: '50vh' }} />
        )}
      </Card>
    </>
  );
};

export default Dssp;
