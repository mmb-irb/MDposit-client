import React, { useContext, useState, useMemo } from 'react';
import { CardContent, FormControlLabel, Slider, Switch } from '@mui/material';
import useAPI from '../../../hooks/use-api';
import Card from '../../../components/animated-card';
import Loading from '../../../components/loading';
import { ProjectCtx } from '../../../contexts';
import { BASE_PATH_PROJECTS } from '../../../utils/constants';
import { getMeanAndStdv } from '../../../utils/statistics';
import Version from '../../../utils/version';
import Heatmap from '../../../components/heatmap';
import ColorLegend from '../../../components/color-legend';
import style from './style.module.css';

// Color of the grid points with no lipid data
const NO_DATA_COLOR = '#9e9e9e';

// Prepare the analysis for the heatmaps without modifying the payload
// Grids are indexed [x][y], while heatmap rows go from the highest y at the top to the lowest
// Stored versions (analyses with no version are the oldest ones):
// - Before 0.1.0: FATSLiM on the structure only, with grid coordinates in nm
// - 0.1.0: FATSLiM averaged over the trajectory, with grid coordinates in Å
// - 0.2.0: Voronoi areas with protein atoms as seeds; -1 marks the grid points in protein cells
export const processApl = payload => {
  const { grid_x, grid_y, median, std } = payload.data;
  const version = new Version(payload.version ?? undefined);
  const inNanometers = version < new Version('0.1.0');
  const excludesProtein = version >= new Version('0.2.0');
  const toAngstroms = value => inNanometers ? value * 10 : value;
  const x = grid_x.map(toAngstroms);
  const y = grid_y.map(toAngstroms).reverse();
  const xLabels = x.map(value => value.toFixed(1));
  const yLabels = y.map(value => value.toFixed(1));
  const leaflets = ['Upper leaflet', 'Lower leaflet'].map(title => {
    const grid = payload.data[title.toLowerCase()];
    // Negative values mark grid points with no lipid data
    const data = y.map((_, row) => x.map((_, column) => {
      const value = grid[column][y.length - 1 - row];
      return value >= 0 ? value : NaN;
    }));
    const { mean, stdv } = getMeanAndStdv(data.flat().filter(value => !isNaN(value)));
    return { title, data, xLabels, yLabels, mean, stdv };
  });
  return {
    leaflets,
    median,
    std,
    aspectRatio: (x[x.length - 1] - x[0]) / (y[0] - y[y.length - 1]),
    hasNoData: leaflets.some(leaflet => leaflet.data.some(row => row.some(isNaN))),
    // FATSLiM did not exclude the protein, so its gaps are only where its interpolation did not reach
    noDataLabel: excludesProtein ? 'Protein (no lipid data)' : 'No lipid data',
  };
};

const AreaPerLipid = () => {
  const { accessionAndMdNumber } = useContext(ProjectCtx);
  const [stdDevs, setStdDevs] = useState(1.0);
  const [sharedScale, setSharedScale] = useState(true);
  const url = `${BASE_PATH_PROJECTS}/${accessionAndMdNumber}/analyses/apl/`;
  const { loading, payload, error } = useAPI(url);

  const apl = useMemo(() => payload && payload.data && processApl(payload), [payload]);

  if (loading) return <Loading />;
  if (error) return error.toString();
  if (!apl) return 'Something bad happened';

  const handleHeatmapTooltip = ({ value, xAxisValue, yAxisValue }) =>
    `Position (${xAxisValue}, ${yAxisValue}) Å\n` +
    (isNaN(value) ? apl.noDataLabel : `Area per lipid: ${value.toFixed(1)} Å²`);

  return (
    <Card className={style.container}>
      <CardContent>
        <div className={style.maps}>
          {apl.leaflets.map(leaflet => {
            // Center the colors on the median of all lipids, or on the mean of this leaflet map
            const center = sharedScale ? apl.median : leaflet.mean;
            const sigma = sharedScale ? apl.std : leaflet.stdv;
            const minValue = Math.round((center - stdDevs * sigma) * 100) / 100;
            const maxValue = Math.round((center + stdDevs * sigma) * 100) / 100;
            return (
              <div key={leaflet.title} className={style.map}>
                <h3>{leaflet.title}</h3>
                <div className={style.summary}>
                  Map mean {leaflet.mean.toFixed(1)} Å², σ {leaflet.stdv.toFixed(1)} Å²
                </div>
                <Heatmap
                  inputData={leaflet}
                  onTooltip={handleHeatmapTooltip}
                  xTitle="X coordinate (Å)"
                  yTitle="Y coordinate (Å)"
                  minValue={minValue}
                  maxValue={maxValue}
                  NaNColor={NO_DATA_COLOR}
                  aspectRatio={apl.aspectRatio}
                  smooth
                />
                <ColorLegend
                  title="Area per lipid (Å²)"
                  minValue={minValue}
                  maxValue={maxValue}
                />
              </div>
            );
          })}
        </div>
        <div className={style.controls}>
          <div>
            Median of all lipids {apl.median.toFixed(1)} Å², σ {apl.std.toFixed(1)} Å²
            {apl.hasNoData && <span className={style['no-data']}>
              <span className={style.swatch} style={{ backgroundColor: NO_DATA_COLOR }} />
              {apl.noDataLabel}
            </span>}
          </div>
          <FormControlLabel
            control={<Switch
              size="small"
              checked={sharedScale}
              onChange={event => setSharedScale(event.target.checked)}
            />}
            label="Same color scale for both leaflets"
          />
          <div className={style.slider}>
            <Slider
              size="small"
              value={stdDevs}
              onChange={(event, newValue) => setStdDevs(newValue)}
              aria-label="Standard deviations"
              valueLabelDisplay="auto"
              min={0.1}
              max={3}
              step={0.1}
              marks={[
                { value: 0.1, label: '0.1σ' },
                { value: 0.5, label: '0.5σ' },
                { value: 1, label: '1σ' },
                { value: 2, label: '2σ' },
                { value: 3, label: '3σ' },
              ]}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AreaPerLipid;
