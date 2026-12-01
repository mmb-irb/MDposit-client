import { processApl } from '.';

// Grids are indexed [x][y]: 3 points along x and 2 along y
const makePayload = version => ({
  version,
  data: {
    'upper leaflet': [[1, 2], [3, -1], [5, 6]],
    'lower leaflet': [[7, 8], [9, 10], [11, 12]],
    grid_x: [0, 10, 20],
    grid_y: [0, 5],
    median: 6,
    std: 3,
  },
});

describe('processApl', () => {
  it('puts x along the columns and the highest y in the top row', () => {
    const { leaflets, aspectRatio } = processApl(makePayload('0.2.0'));
    const upper = leaflets[0];
    expect(upper.title).toBe('Upper leaflet');
    expect(upper.data).toEqual([[2, NaN, 6], [1, 3, 5]]);
    expect(upper.xLabels).toEqual(['0.0', '10.0', '20.0']);
    expect(upper.yLabels).toEqual(['5.0', '0.0']);
    expect(aspectRatio).toBe(4);
  });

  it('marks the grid points in protein cells and leaves them out of the leaflet mean', () => {
    const { leaflets, hasNoData, noDataLabel } = processApl(makePayload('0.2.0'));
    expect(hasNoData).toBe(true);
    expect(noDataLabel).toBe('Protein (no lipid data)');
    expect(leaflets[0].mean).toBe(17 / 5);
  });

  it('keeps the Å coordinates of FATSLiM analyses averaged over the trajectory, which do not exclude the protein', () => {
    const { leaflets, noDataLabel } = processApl(makePayload('0.1.0'));
    expect(leaflets[0].xLabels).toEqual(['0.0', '10.0', '20.0']);
    expect(noDataLabel).toBe('No lipid data');
  });

  it('does not modify the payload', () => {
    const payload = makePayload('0.2.0');
    const copy = JSON.parse(JSON.stringify(payload));
    processApl(payload);
    expect(payload).toEqual(copy);
  });

  it.each([undefined, '0.0.1'])('converts the nm coordinates of FATSLiM analyses with version %s to Å', version => {
    const payload = makePayload(version);
    payload.data.grid_x = [7, 8, 9];
    payload.data.grid_y = [1, 1.5];
    const { leaflets, aspectRatio, noDataLabel } = processApl(payload);
    expect(leaflets[0].xLabels).toEqual(['70.0', '80.0', '90.0']);
    expect(leaflets[0].yLabels).toEqual(['15.0', '10.0']);
    expect(aspectRatio).toBe(4);
    expect(noDataLabel).toBe('No lipid data');
  });
});
