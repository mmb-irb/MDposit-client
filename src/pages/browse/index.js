// React logic
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import CustomSearch from './custom-search';

// String managers

// Visual assets
import {
  CardContent,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Button,
  Drawer,
  IconButton,
  useMediaQuery,
} from '@mui/material';
import { FilterList as FilterListIcon, Close as CloseIcon } from '@mui/icons-material';

// Additional components
import Card from '../../components/animated-card'; // The exceled parcels in which almost all features are based
// The main table including all project results
import ProjectBrowser from 'src/components/project-browser';

// API acces
import useAPI from '../../hooks/use-api';

// Constants
import {
  BASE_VERSIONED_PATH,
  BASE_PATH_PROJECTS,
  HOST_CONFIG,
} from '../../utils/constants';

// CSS styles
import style from './style.module.css';

// Import auxiliar functions
import { parseLocationSearch } from '../../utils/auxiliar-functions';
import { buildReturn, stringifyQuery } from '../../utils/filters';

// The search bar
import SearchBar from '../../components/search-bar';

// Available sort options with both ascending and descending for each field
const SORT_OPTIONS = {
  'Accession ▼': { field: 'accession', direction: 'desc' },
  'Accession ▲': { field: 'accession', direction: 'asc' },
  'Name ▼': { field: 'name', direction: 'desc' },
  'Name ▲': { field: 'name', direction: 'asc' },
  'Added date ▼': { field: 'added', direction: 'desc' },
  'Added date ▲': { field: 'added', direction: 'asc' },
  'Update date ▼': { field: 'updateDate', direction: 'desc' },
  'Update date ▲': { field: 'updateDate', direction: 'asc' },
};

// Component to handle sorting state
const parseSorting = search => {
    if (!search) return { label: '' };
    if (!search.sortField || !search.sortDirection) return { label: '' }
    const sorting = { field: search.sortField, direction: search.sortDirection };
    // Find the label which corresponds to the current sorting
    sorting.label = Object.keys(SORT_OPTIONS).find(key => {
      const option = SORT_OPTIONS[key];
      return option.field == sorting.field && option.direction == sorting.direction;
    })
    return sorting;
};

// Narrow windows show the filters in a drawer instead of a column (the same width as in style.module.css)
const NARROW = '(max-width: 899px)';

// Placeholder for when there is no option selected
const ALL = 'All results';

// Get the options field from the host configuration e.g. collections
const optionsField = HOST_CONFIG.optionsField;

// Options Filter Component
const OptionsFilter = ({ location, search, history }) => {
  // State of the selected option
  const [selectedOption, setSelectedOption] = useState(search.option || ALL);

  // Options data from the API
  const optionsUrl = optionsField ? `${BASE_PATH_PROJECTS}/options?${buildReturn([optionsField])}` : null;
  const { payload: optionsPayload, error: optionsError } = useAPI(optionsUrl);

  // If the options field is metadata collections (which is usual) then get collecion names
  // DANI: De momento estamos lejos de llegar a las 100, en un futuro habría que paginar
  // DANI: Cuando este día llegue igual ya no merece la pena que la option sea collections
  const referencesUrl = optionsField === 'metadata.COLLECTIONS' ?
    `${BASE_VERSIONED_PATH}/references/collections?limit=100` : null;
  const { payload: referencesPayload, error: referencesError } = useAPI(referencesUrl);
  // Only collections of type 'dataset' are offered in the selector, although any other may be set in the URL
  // Note that collections with no reference have no type, so they are not offered either
  const datasetIds = useMemo(() => new Set(referencesPayload ? referencesPayload.references
    .filter(reference => reference.type === 'dataset')
    .map(reference => reference.id) : []), [referencesPayload]);
  // Options which are not collections are always offered
  const isOffered = value => value === ALL || !referencesUrl || datasetIds.has(value);
  // Do not offer any option until we know which collections are datasets
  const waitingReferences = Boolean(referencesUrl) && !referencesPayload;
  if (referencesPayload) {
    const collectionNames = {};
    referencesPayload.references.forEach(reference => {
      collectionNames[reference.id] = reference.name;
    });
    Object.assign(HOST_CONFIG.optionsNiceNames, collectionNames);
  }

  // Add the all flag at the beginning as default value
  // Remove null values since they are not queryable
  const availableOptions = useMemo(() => {
    let actualOptions = [];
    if (optionsPayload && !waitingReferences)
      actualOptions = Object.keys(optionsPayload[optionsField]).filter(key => key !== 'null');
    return [ALL, ...actualOptions];
  }, [optionsPayload, waitingReferences]);

  // Sync selectedOption with the URL (search.option)
  useEffect(() => {
    setSelectedOption(search.option || ALL);
  }, [search.option]);

  // Handle when user clicks on the option selector
  const handleChange = useCallback(
    ({ target: { value } }) => {
      // Set the search parameters
      const searchParameters = {
        ...search,
        option: value && value !== ALL ? value : undefined,
      }
      // Thus if option is changed then the page is reset
      if (searchParameters.page !== undefined)
        delete searchParameters.page;
      // Update the history (which does not rerender the page)
      history({
        ...location,
        search: stringifyQuery({
          ...search,
          // Thus if option is changed then the page is reset
          option: value && value !== ALL ? value : undefined,
        }),
      });
      // Update the actual value thus rerendering the page
      setSelectedOption(value);
    }, [location, search, setSelectedOption]
  );

  if (!optionsField) return null;
  if (optionsError) return optionsError.toString();
  if (referencesError) return referencesError.toString();

  return (
    <FormControl className={style.selector}>
      <InputLabel>{HOST_CONFIG.optionsLabel}</InputLabel>
      <Select
        label={HOST_CONFIG.optionsLabel}
        value={selectedOption !== ALL ? selectedOption : ''}
        onChange={handleChange}
        className={style.fillheight}
      >
        {availableOptions.map((value, i) => (
          // Options not offered are hidden instead of removed so the name of the selected one is still displayed
          <MenuItem key={i} value={value} style={isOffered(value) ? undefined : { display: 'none' }}>
            {HOST_CONFIG.optionsNiceNames[value] || value}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

// Sorter Component
const Sorter = ({ history, location, search }) => {
  // Parse the sorting parameters according to search values
  const sorting = parseSorting(search);
  // Unified sort handler for both dropdown changes and column header clicks
  const handleSort = useCallback((field, direction) => {
      history({
          ...location,
          search: stringifyQuery({
              ...search,
              sortField: field,
              sortDirection: direction
          }),
      });
  }, [history, location, search]);
  // Render the component
  return (
    <FormControl className={style.selector}>
      <InputLabel>Sort by</InputLabel>
      <Select
        label="Sort by"
        value={sorting.label}
        onChange={({ target: { value } }) => {
          const option = SORT_OPTIONS[value];
          handleSort(option.field, option.direction);
        }}
        className={style.fillheight}
      >
        {Object.keys(SORT_OPTIONS).map(optionLabel => (
          <MenuItem key={optionLabel} value={optionLabel}>
            {optionLabel}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

const Browse = () => {
  // Get the location and the history
  const location = useLocation();
  const history = useNavigate();
  // Parse the location search, including all current query parameters
  const search = useMemo(() => parseLocationSearch(location.search), [location.search]);
  // In narrow windows the filters are in a drawer, opened from a button next to the search bar
  const isNarrow = useMediaQuery(NARROW, { noSsr: true });
  const [ filtersOpen, setFiltersOpen ] = useState(false);
  // When success
  return (
    <Card className={style.card}>
      <CardContent className={style.browser}>
        {!isNarrow && <div className={style['left-bar']}>
          <CustomSearch sticky />
        </div>}
        <div className={style['right-bar']}>
          <div className={style.search}>
            {isNarrow && <Button
              variant="outlined"
              color="inherit"
              startIcon={<FilterListIcon />}
              onClick={() => setFiltersOpen(true)}
              className={style['filters-button']}
            >
              Filters
            </Button>}
            <SearchBar />
            <OptionsFilter location={location} search={search} history={history} />
            <Sorter location={location} search={search} history={history}/>
          </div>
          <ProjectBrowser/>
        </div>
      </CardContent>
      {isNarrow && <Drawer
        anchor="left"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        // Keep the filters, and what they show, while the drawer is closed
        ModalProps={{ keepMounted: true }}
        // The page keeps its scrollbar, since it reserves its room anyway (scrollbar-gutter)
        disableScrollLock
        slotProps={{ paper: { className: style.drawer } }}
      >
        <div className={style['drawer-head']}>
          Filters
          <IconButton onClick={() => setFiltersOpen(false)} title="Close" aria-label="Close the filters">
            <CloseIcon />
          </IconButton>
        </div>
        <CustomSearch />
      </Drawer>}
    </Card>
  );
};

Browse.displayName = 'Browse';
export default Browse;
