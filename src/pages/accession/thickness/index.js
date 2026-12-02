import React, { lazy, Suspense, useState, useContext, useMemo, useRef, useEffect, useCallback } from 'react';
import { useInView } from 'react-intersection-observer';

import {
    CardContent,
    Table,
    TableHead,
    TableBody,
    TableRow,
    TableCell,
    FormControlLabel,
    Checkbox,
} from '@mui/material';

import Card from '../../../components/animated-card';
import ViewerWithControls from '../../../components/viewer-with-controls';
import Loading from '../../../components/loading';
import useAPI from '../../../hooks/use-api';
import { ProjectCtx } from '../../../contexts';
import { BASE_PATH_PROJECTS } from '../../../utils/constants';
import { getMean } from '../../../utils/statistics';
import { getBilayers } from '../../../utils/lipids';
import style from './style.module.css';
import ColorLegend from '../../../components/color-legend';
import { ColormakerRegistry } from 'ngl';
import ink from '../../../utils/ink';
import { getFrameDistortion, getDistortionColor, FULL_COLOR_STDS } from '../../../utils/membrane-distortion';


const Graph = lazy(() =>
    import(/* webpackChunkName: 'graph' */ '../../../components/graph'),
);
const colors = ['green', 'blue', 'red'];
// To see the available schemes log ColormakerRegistry.userSchemes or ColormakerRegistry.schemes
const generateScheme = distortion => ColormakerRegistry.addScheme(function () {
    this.atomColor = atom => getDistortionColor(atom.z, distortion);
}, 'distorsion');

const useInViewOptions = { triggerOnce: true, rootMargin: '100px' };

const Thickness = () => {
    // Get the metadata
    const { accessionAndMdNumber, metadata, chains, topology } = useContext(ProjectCtx);
    const maximumSnapshots = metadata.mdFrames;

    // Send a request to the API with the url of the specific analysis
    const {
        loading: thicknessLoading,
        payload: thicknessPayload,
        error: thicknessError,
    } = useAPI(`${BASE_PATH_PROJECTS}/${accessionAndMdNumber}/analyses/thickness/`);
    // Get the membrane map
    const {
        loading: memMapLoading,
        payload: memMapPayload,
        error: memMapError,
    } = useAPI(`${BASE_PATH_PROJECTS}/${accessionAndMdNumber}/analyses/mem-map/`);

    // Set which thickness components to display
    const [display, setDisplay] = useState({});
    // Track if the NGL viewer is visible
    const [nglRef, isNglVisible] = useInView(useInViewOptions);
    const viewerRef = useRef(null);
    // Use default representations hook
    const defaultRepresentations = topology && topology.defaultRepresentations;
    // Define the representations to be displayed in the viewer
    const [representations, setRepresentations] = useState(null);
    // Initialize an empty dictionary for the colors of every frame
    const schemes = useRef({});
    // Get the color of the leaflets in a frame: an NGL scheme for the NGL viewer and its values for Mol*
    const getFrameColoring = (frame, data, std1) => {
        if (!schemes.current[frame]) {
            const distortion = getFrameDistortion(data, frame, std1);
            schemes.current[frame] = { color: generateScheme(distortion), distortion };
        }
        return schemes.current[frame];
    };

    // Format the data
    const {
        thicknessData,
        frameStep,
        xAxisStep,
        xAxisLabel,
        isEnsemble,
        xTooltip,
        xValues,
        defaultDisplay
    } = useMemo(() => {
        if (!thicknessPayload || !thicknessPayload.data) return {};

        const thicknessData = {
            'Membrane': {
                data: thicknessPayload.data.thickness,
                color: colors[0],
                average: getMean(thicknessPayload.data.thickness),
                mean_stddev: getMean(thicknessPayload.data.std_thickness),
                areaStdDev: thicknessPayload.data.std_thickness
            },
            'Upper leaflet': {
                data: thicknessPayload.data.mean_positive,
                color: colors[1],
                average: getMean(thicknessPayload.data.mean_positive),
                mean_stddev: getMean(thicknessPayload.data.std_positive),
                areaStdDev: thicknessPayload.data.std_positive
            },
            'Lower leaflet': {
                data: thicknessPayload.data.mean_negative,
                color: colors[2],
                average: getMean(thicknessPayload.data.mean_negative),
                mean_stddev: getMean(thicknessPayload.data.std_negative),
                areaStdDev: thicknessPayload.data.std_negative
            }
        };

        const frameStep = Math.ceil(maximumSnapshots / thicknessPayload.data.thickness.length)
        const defaultDisplay = {
            'Membrane': true,
            'Upper leaflet': true,
            'Lower leaflet': true
        };

        const isEnsemble = metadata.TYPE === 'ensemble';
        const framesTimeStep = metadata.FRAMESTEP;
        let xAxisStep, xAxisLabel, xTooltip;
        if (isEnsemble || !framesTimeStep) {
            xAxisStep = frameStep;
            xAxisLabel = 'Frames';
            xTooltip = xValue => 'frame ' + xValue;
        }
        else {
            const analysisTimeStep = frameStep * framesTimeStep
            xAxisStep = analysisTimeStep;
            xAxisLabel = 'Time (ns)';
            xTooltip = xValue => +xValue.toFixed(2) + ' ns';
        }
        return {
            thicknessData,
            frameStep: frameStep,
            xAxisStep: xAxisStep,
            xAxisLabel: xAxisLabel,
            isEnsemble,
            xTooltip: xTooltip,
            xValues: thicknessPayload.data.frame,
            defaultDisplay
        };
    }, [metadata, thicknessPayload]);

    // Add useEffect to set initial display state
    useMemo(() => {
        if (defaultDisplay) {
            setDisplay(defaultDisplay);
        }
    }, [defaultDisplay]);

    // Set when one point in the graph is selected
    const [selected, setSelected] = useState(-100);
    // When the user clicks on the graph
      const handleFrameSelection = useCallback(frame => {
        viewerRef.current.togglePlaying(false);
        viewerRef.current.currentFrame = frame;
        setSelected(frame);
      }, []);

    // Set the mark for selected
    const marks = useMemo(() => {
        const selectedMark = {
            x: selected,
        };
        return [selectedMark];
    }, [selected]);

    // Handle the change of frame
    useEffect(() => {
        if (!viewerRef.current) return;
        viewerRef.current.currentFrame = selected;
    }, [selected]);

    // Set the main component to be passed to NGL
    const components = useMemo(() => {
        // Wait for payload to be downloaded
        if (!thicknessData) return;
        // Load the required frames from the main trajectory
        const trajectoryUrl = `/trajectory?frames=1:${metadata.mdFrames}:${frameStep}`;
        // Set the main component, which includes everything but the pockets
        const mainComponent = { trajectoryURLs: [ trajectoryUrl ] };
        return [mainComponent];
    }, [metadata, frameStep]);

    // Set or update the representations state
    useMemo(() => {
        if (!components || !thicknessPayload.data || !memMapPayload) return;
        if (!defaultRepresentations || defaultRepresentations.length === 0) return;
        setRepresentations(previous => {
            if (previous !== null) return previous;
            const keepRepresentations = defaultRepresentations
                .filter(rep => (!rep.name.toLowerCase().includes('lipid')))
                .map(rep => rep.name.toLowerCase().includes('protein') || chains?.indexOf(rep.selection.slice(1,2)) !== -1
                    ? { ...rep, color: 'grey' }
                    : rep)
                // Water is hidden by default, it hides the membrane (the user can still show it)
                .map(rep => rep.name.toLowerCase().includes('solvent') ? { ...rep, show: false } : rep);

            // The thickness is calculated with the leaflets of every flat bilayer together
            // Vesicles and micelles have no thickness, and they may be the first membrane
            // Lipids in the bilayer midplane (e.g. flip-flopping cholesterol) are not in the thickness either,
            // and the distortion scheme would paint them as fully thinned, so they are not shown
            const bilayers = getBilayers(memMapPayload);
            if (bilayers.length === 0) return keepRepresentations;
            let distRepr = [{
                name: 'Upper leaflet',
                type: 'ball+stick',
                opacity: 1,
                selection: '@' + bilayers.flatMap(bilayer => bilayer.polar_atoms.top).join(','),
                other: { radius: 0.75 },
                ...getFrameColoring(0, thicknessPayload.data, thicknessData.Membrane.mean_stddev),
                customScheme: 'distorsion',
            },
            {
                name: 'Lower leaflet',
                type: 'ball+stick',
                opacity: 1,
                selection: '@' + bilayers.flatMap(bilayer => bilayer.polar_atoms.bot).join(','),
                other: { radius: 0.75 },
                ...getFrameColoring(0, thicknessPayload.data, thicknessData.Membrane.mean_stddev),
                customScheme: 'distorsion',
            }]
            return [...keepRepresentations, ...distRepr];
        });
    }, [components, defaultRepresentations, thicknessPayload, memMapPayload, thicknessData]);

    // Update the the representations according to selected or hovered pockets
    useEffect(() => {
        if (!representations || representations.length === 0) return;
        setRepresentations(previousRepresentations => { 
        // Update chain representations
        previousRepresentations.forEach( previousRepresentation => {
            if (previousRepresentation.name.endsWith('leaflet'))
                previousRepresentation.show = display[previousRepresentation.name] ? true : false;
        });
        // Update the state
        return [...previousRepresentations];
        })
    }, [display]);

    const updateColor = useCallback(progress => {
        if (!thicknessPayload || !thicknessPayload.data) return {};
        const frame = viewerRef.current.currentFrame;
        setRepresentations(previousRepresentations => {
            previousRepresentations.forEach(rep => {
                if (rep.name.endsWith('leaflet'))
                    Object.assign(rep, getFrameColoring(frame, thicknessPayload.data, thicknessData.Membrane.mean_stddev));
            });
            return [...previousRepresentations];
        });
        setSelected(frame);
    }, [thicknessPayload]);

    // Render loading or error states
    if (thicknessLoading) return <Loading />;
    else if (thicknessError) return thicknessError.toString();
    else if (!thicknessPayload) return 'Something bad happened loading thickness data';
    const cents = num => Math.round(num * 100) / 100;

    // Render
    return (
        <Suspense fallback={<Loading />}>
            <Card className={style.tablecard}>
                <div className={style.paper} >
                    <Table padding="checkbox">
                        <TableHead>
                            <TableRow>
                                <TableCell>selected chains</TableCell>
                                <TableCell>{`mean`}</TableCell>
                                <TableCell>{`mean of standard deviations`}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {Object.entries(thicknessData).map(([key, thickness], i) => (
                                <TableRow key={key}>
                                    <TableCell>
                                        {
                                            <FormControlLabel
                                                onChange={() =>
                                                    setDisplay(previous => {
                                                        previous[key] = !previous[key];
                                                        return { ...previous };
                                                    })
                                                }
                                                control={
                                                    <Checkbox
                                                        checked={display[key]}
                                                        style={{ color: ink(colors[i]) }}
                                                    />
                                                }
                                                label={key}
                                            />
                                        }
                                    </TableCell>
                                    <TableCell>{cents(thickness.average)}</TableCell>
                                    <TableCell>{cents(thickness.mean_stddev)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </Card>
            <Card className={style.nglcard} ref={nglRef}>
                {isNglVisible ? (
                    <ViewerWithControls
                        className={style.container}
                        startingComponents={components}
                        representationsState={[representations, setRepresentations]}
                        onProgress={updateColor}
                        ref={viewerRef}
                        rotateX={true}
                    >
                        <ColorLegend
                            title={'Distortion (Å)'}
                            minValue={-FULL_COLOR_STDS * thicknessData.Membrane.mean_stddev}
                            maxValue={FULL_COLOR_STDS * thicknessData.Membrane.mean_stddev}
                            // The colors of the headgroups (see getDistortionColor)
                            // They are hexadecimal so the legend does not darken them in dark mode, as the viewer does not
                            colorPlan={['#ff0000', '#ffffff', '#0000ff']}
                            vertical={true}
                            className={style.legend}
                            flip={true}
                        />
                    </ViewerWithControls>
                ) : (
                    <div style={{ height: '50vh' }} />
                )}
            </Card>
            <Card className={style.graph}>
                <CardContent>
                    <Graph
                        yData={thicknessData}
                        step={xAxisStep}
                        xAxisLabel={xAxisLabel}
                        xAxisValues={xValues}
                        xTooltip={xTooltip}
                        yAxisLabel={'Thickness'}
                        onSelect={handleFrameSelection}
                        selfLegend={false}
                        dataDisplay={display}
                        marks={marks}
                        areaStdDev={true}
                        className={style.graph}
                        zeroLine={true}
                        margin={{ top: 10, right: 10, bottom: 30, left: 10 }}
                        yPadding={thicknessData.Membrane.mean_stddev}
                    />
                </CardContent>
            </Card>
        </Suspense>
    );
};

Thickness.displayName = 'Thickness'
export default Thickness;
