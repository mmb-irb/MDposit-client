import React from 'react';
import { render } from '@testing-library/react';

import ViewerWithControls from '.';

import { ProjectCtx } from '../../contexts';

// Record what the viewer backend receives instead of rendering an actual NGL stage
const viewerProps = [];
// Record the MD of every viewer backend when it mounts
const viewerMounts = [];
vi.mock('../ngl-viewer', async () => {
  const { forwardRef, useContext, useEffect } = await import('react');
  const { ProjectCtx } = await import('../../contexts');
  const FakeViewer = forwardRef((props, ref) => {
    viewerProps.push(props);
    const { accessionAndMdNumber } = useContext(ProjectCtx);
    useEffect(() => { viewerMounts.push(accessionAndMdNumber) }, []);
    return null;
  });
  return { default: FakeViewer };
});
vi.mock('../../hooks/use-viewer-data', () => ({
  default: () => ({ topologies: [], trajectories: [], anyLoadingTopology: false, anyLoadingTrajectory: false }),
}));
vi.mock('../../hooks/use-box-data', () => ({ default: () => null }));
// The fullscreen API is not available in jsdom
vi.mock('screenfull', () => ({ default: { isFullscreen: false, on: () => {}, off: () => {} } }));

// Representations shared by every viewer of the same MD, as cached in the topology
const makeTopology = () => ({
  defaultRepresentations: [
    { name: 'protein', selection: ':A', type: 'cartoon', color: 'chainid', opacity: 1 },
    { name: 'ligand', selection: ':B', type: 'licorice', color: 'element', opacity: 1 },
  ],
});

const viewerOf = (topology, props, metadata = {}, accessionAndMdNumber = 'A0001.1') => (
  <ProjectCtx.Provider value={{
    accessionAndMdNumber,
    metadata: { mdFrames: 10, ...metadata },
    topology,
    fileDescriptors: { loading: false, payload: [] },
  }}>
    <ViewerWithControls {...props} />
  </ProjectCtx.Provider>
);
const renderViewer = (topology, props, metadata = {}) => render(viewerOf(topology, props, metadata));

const lastViewerProps = () => viewerProps[viewerProps.length - 1];

describe('<ViewerWithControls /> representations', () => {
  beforeEach(() => { viewerProps.length = 0 });

  // e.g. visiting Populations and then SASA, whose component has no name
  it('links the representations of a page to its own component after another viewer used the default ones', () => {
    const topology = makeTopology();
    renderViewer(topology, {}).unmount();
    viewerProps.length = 0;
    const startingComponents = [ { trajectoryURLs: [ '/trajectory?frames=1:10:2' ] } ];
    const startingRepresentations = topology.defaultRepresentations.map(representation =>
      ({ ...representation, color: 'red' }));
    renderViewer(topology, { startingComponents, startingRepresentations });
    const { components, representations } = lastViewerProps();
    expect(representations).toHaveLength(2);
    representations.forEach(representation =>
      expect(representation.component).toBe(components[0].name));
  });

  it('does not modify the default representations', () => {
    const topology = makeTopology();
    const original = JSON.parse(JSON.stringify(topology.defaultRepresentations));
    renderViewer(topology, {});
    expect(lastViewerProps().representations[0].component).toBe('Main');
    expect(topology.defaultRepresentations).toEqual(original);
  });
});

describe('<ViewerWithControls /> mount', () => {
  beforeEach(() => { viewerProps.length = 0 });

  // The structure and trajectory downloads start when the viewer mounts, so they overlap the topology download
  it('mounts the viewer before the topology is ready', () => {
    renderViewer(undefined, {});
    expect(viewerProps.length).toBeGreaterThan(0);
  });

  // The reduced membrane atom subset to download comes from the topology
  it('waits for the topology when the reduced membrane view is on by default', () => {
    renderViewer(undefined, {}, { LIPIATS: 100001 });
    expect(viewerProps.length).toBe(0);
  });
});

describe('<ViewerWithControls /> MD changes', () => {
  beforeEach(() => { viewerMounts.length = 0 });

  // Pages stay mounted when the user moves to another project or MD of the same page
  // The downloaded data and the viewer stage belong to one MD, since their URLs are relative to it (e.g. '/structure')
  // A viewer kept across projects showed the previous structure with the new coordinates, and crashed
  it('mounts a new viewer for every project and MD', () => {
    const topology = makeTopology();
    const { rerender } = render(viewerOf(topology, {}, {}, 'A0001.1'));
    rerender(viewerOf(topology, {}, {}, 'A0001.1'));
    expect(viewerMounts).toEqual(['A0001.1']);
    rerender(viewerOf(topology, {}, {}, 'test_REMD.4'));
    rerender(viewerOf(topology, {}, {}, 'test_REMD.1'));
    expect(viewerMounts).toEqual(['A0001.1', 'test_REMD.4', 'test_REMD.1']);
  });
});
