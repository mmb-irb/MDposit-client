// React
import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { parse } from 'qs';
import { isEqual } from 'lodash-es';

// Additional components
import Card from '../../../components/animated-card'; // The exceled parcels in which almost all features are based

// Visual assets
import {
  CardContent,
  TextField,
  FormControlLabel,
  Checkbox,
  Autocomplete,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Link,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DisabledByDefaultIcon from '@mui/icons-material/DisabledByDefault';

// CSS styles
import style from './style.module.css';

// Constants
import { BASE_PATH_PROJECTS, HOST_CONFIG } from '../../../utils/constants';
import { buildReturnQuery, formatOptionLabel, parseLocationSearch } from '../../../utils/auxiliar-functions';
import { buildFilter, parseFilter, getFiltersList, stringifyQuery } from '../../../utils/filters';
const SEARCH_DELAY = 500; // Half a second delay, same as in search component

// Hooks
import useAPI from '../../../hooks/use-api'; // API acces
import Loading from '../../../components/loading'; // Displays an animated "loading" circle

// Get the available search fields
const queryFields = HOST_CONFIG.queryFields;
const optionsField = HOST_CONFIG.optionsField;
const availableFields = HOST_CONFIG.availableFields;

// Checkbox lists longer than this show only their most frequent options until the user asks for all
const SHORT_LIST_LENGTH = 8;

// Checkbox options are not set, included or excluded, and a click moves an option to the next state
// Included options are matched if any of them matches ('=='), and excluded options if none of them matches ('!=')
const INCLUDE = '==';
const EXCLUDE = '!=';
const OPTION_TITLES = {
  none: 'Click to show only projects with this',
  [INCLUDE]: 'Showing only projects with this. Click to exclude them instead',
  [EXCLUDE]: 'Excluding projects with this. Click to clear',
};

// Get the next options of a checkbox field when one of them is clicked: not set, included, excluded, not set again
export const cycleOption = (options = {}, option) => {
  const included = options[INCLUDE] || [];
  const excluded = options[EXCLUDE] || [];
  if (included.includes(option))
    return { [INCLUDE]: included.filter(o => o !== option), [EXCLUDE]: [...excluded, option] };
  if (excluded.includes(option))
    return { [INCLUDE]: included, [EXCLUDE]: excluded.filter(o => o !== option) };
  return { [INCLUDE]: [...included, option], [EXCLUDE]: excluded };
};

// Set the types of the fields which are searched by range
const RANGE_TYPES = ['int', 'float', 'date'];

// Set a regular expression for numeric values
const NUMERIC_REGEXP = new RegExp(/[0-9+-.,]*/);

// Get the operator of a text field: partial matches, or exact matches for those fields which ask for it (e.g. accessions)
const getTextOperator = field => field.exact ? '==' : '~=';

// Parse a single URL filter back to our internal query format, as the field path and its value
// Values with several keys (e.g. options to include and to exclude) may be split in several filters
// Return null if this component is not able to show the filter and write it back exactly as it was
const parseUrlFilter = filter => {
  const conditions = parseFilter(filter);
  // Filters with several conditions are never built by this component
  if (!conditions || conditions.length !== 1) return null;
  const { path, operator, values } = conditions[0];
  const field = availableFields.find(f => f.path === path);
  if (!field) return null;
  // Handle equality and inequality (for checkbox values), the options to include and to exclude
  // Empty values stand for fields with no value
  if (field.checkbox) {
    if (operator !== INCLUDE && operator !== EXCLUDE) return null;
    return { path, value: { [operator]: values.map(value => value === null ? NA_TAG : value) } };
  }
  // The rest of components support one value only
  if (values.length !== 1 || !values[0]) return null;
  const value = values[0];
  // Handle string search
  // Note that only the operator of the field is supported, since the filter would be written back with it
  if (operator === getTextOperator(field)) return { path, value };
  // Handle numeric and date ranges
  if (operator === '>' || operator === '<') {
    if (!RANGE_TYPES.includes(field.type)) return null;
    if (field.type !== 'date' && isNaN(+value)) return null;
    return { path, value: { [operator === '>' ? 'min' : 'max']: value } };
  }
  return null;
};

// Split the URL filters in those which are handled by this component, in our internal query format, and the others
// The others (e.g. fields which are not in the menu) must be kept in the URL as they are
const splitUrlFilters = urlFilters => {
  const query = {};
  const others = [];
  getFiltersList(urlFilters).forEach(filter => {
    const parsed = parseUrlFilter(filter);
    if (!parsed) return others.push(filter);
    const { path, value } = parsed;
    const previous = query[path];
    if (previous === undefined) query[path] = value;
    // There is room for one filter of each kind per field
    else if (typeof previous === 'string' || typeof value === 'string'
      || Object.keys(value).some(key => key in previous)) others.push(filter);
    else query[path] = { ...previous, ...value };
  });
  return { query, others };
};

// Parse the URL filters back to our internal query format
// Filters which are not handled by this component are ignored
export const parseUrlFilters = urlFilters => splitUrlFilters(urlFilters).query;

// Parse the query to an URL with the corresponding API filters
// Note that this function is called only at the end, when the search button is pressed
// The actual query is build below in the code
export const parseQuery = (currentQuery, currentLocation) => {
  // Parse current URL parameters to preserve them
  const currentParams = parseLocationSearch(currentLocation.search);
  // Set a function to parse our queries to API filters
  const filters = [];
  let errors = 0;
  const parseAndAddFilter = ([key, value]) => {
    // Get the current field to know which is the expected type
    const currentField = availableFields.find(f => f.path === key);
    // In case it is a string search it means it comes from a string textfield
    if (typeof value === 'string') {
      // Exact matches would never match with the spaces around a pasted value
      const text = currentField.exact ? value.trim() : value;
      if (text) filters.push(buildFilter(key, getTextOperator(currentField), text));
      return;
    }
    // In case it has min or max propierties it comes from a number/date range pair of textfields
    // Numbers are passed as numbers while dates are passed as texts
    if (value.min || value.max) {
      const isNumeric = currentField.type !== 'date';
      for (const [ rangeSide, operator ] of [ ['min', '>'], ['max', '<'] ]) {
        const rangeValue = value[rangeSide];
        if (!rangeValue) continue;
        if (isNumeric && isNaN(+rangeValue)) return ++errors;
        filters.push(buildFilter(key, operator, isNumeric ? +rangeValue : rangeValue));
      }
      return;
    }
    // If value is not one of the previous it comes from checkboxes: the options to include and to exclude
    // The not defined option is an empty value, which stands for fields with no value
    for (const operator of [ INCLUDE, EXCLUDE ]) {
      const options = value[operator];
      if (options && options.length > 0)
        filters.push(buildFilter(key, operator, options.map(v => v === NA_TAG ? null : v)));
    }
  };

  // Parse the query
  Object.entries(currentQuery).forEach(entry => parseAndAddFilter(entry));

  // This may happen when a numeric textfield has text
  if (errors > 0) return;

  // Keep the current filters which are not handled by this component
  filters.push(...splitUrlFilters(currentParams.filter).others);

  // Set the new filters while preserving the rest of parameters (e.g. sort parameters)
  const params = {
    ...currentParams,
    filter: filters.length > 0 ? filters : undefined,
  };

  // Return the query as a URL string with preserved parameters
  return '/browse?' + stringifyQuery(params);
};

// Parse the parameters of an URL, with its filters sorted since their order does not matter
const parseSortedParameters = search => {
  const { filter, ...parameters } = parse(search, { ignoreQueryPrefix: true });
  return { ...parameters, filter: getFiltersList(filter).sort() };
};

// Check if an URL leads to the current location, regardless of how its parameters are encoded or sorted
export const isCurrentLocation = (url, currentLocation) => {
  const [pathname, search = ''] = url.split('?');
  if (pathname !== currentLocation.pathname) return false;
  return isEqual(parseSortedParameters(search), parseSortedParameters(currentLocation.search));
};

// Set the tag to be shown for null and undefined values
const NA_TAG = 'Not defined';

// Advanced search page
// With sticky, the filters stay in view while the page scrolls (the browse column)
// Otherwise they fill the space left below their text (the drawer)
const CustomSearch = ({ sticky = false }) => {
  const theme = useTheme();

  // Get access to the history so wen can redirect the user later
  const history = useNavigate();

  // Get the location
  const location = useLocation();
  // Get how the user got to the current location: a new URL ('PUSH') or the browser history ('POP')
  const navigationType = useNavigationType();
  
  // Parse the filter parameter from URL
  const urlParams = parseLocationSearch(location.search);
  const urlFilters = urlParams.filter;
  // Get the browser searach
  const urlBrowserSearch = urlParams.search;
  // Get the "browser option", not to be confused with the options endpoint or its projections
  const urlBrowserOption = urlParams.option;
  
  // Initialize the query based on URL or empty object
  const initialQuery = parseUrlFilters(urlFilters);
  // Use URL search params as a dependency for state
  const [query, setQuery] = useState(initialQuery);
  // Track whether search was triggered by user action or URL change
  const isUserInitiatedSearchRef = useRef(false);

  // Reset query when URL changes
  useEffect(() => {
    // Skip it when the new URL was just written by this component, since the user may have kept typing meanwhile
    // Note that going back to one of these URLs is a 'POP', and then the query must be reset
    const menuUrl = location.state && location.state.menuUrl;
    if (navigationType === 'PUSH' && menuUrl && isCurrentLocation(menuUrl, location)) return;
    setQuery(parseUrlFilters(urlFilters));
  }, [location.search]);

  // Make a function to parse the query once built and browse
  const parseAndSearch = () => {
    const browseURL = parseQuery(query, location);
    // The query is reset on every URL change, so navigating to the same URL would push a duplicate history entry
    if (isCurrentLocation(browseURL, location)) return;
    isUserInitiatedSearchRef.current = true; // Set the ref instead of state
    history(browseURL, { state: { menuUrl: browseURL } });
  };

  // Call the parse and search function after a delay time with no chnages in the query
  // Wait again when the URL changes, so the query is always compared to the current URL
  useEffect(() => {
    const timeout = setTimeout(parseAndSearch, SEARCH_DELAY);
    return () => clearTimeout(timeout);
  }, [query, location.search]);

  // Query all the available fields using the 'options' endpoint
  const returnQuery = buildReturnQuery(availableFields);

  // Build the API URL for the options requests
  // DANI: Se piden todas las options de golpe, lo cual no es muy eficiente y la API tarda 3 segundos aprox
  // DANI: Hemos decidido que este valor se guardará en la db y se actualizará periódicamente, cosa mucho más eficiente
  let optionsUrl = `${BASE_PATH_PROJECTS}/options?${returnQuery}`;
  // In case the user has searched some text in the browser
  if (urlBrowserSearch) {
    optionsUrl += '&' + stringifyQuery({ search: urlBrowserSearch });
  }
  // In case the user has selected a specific "browser option" we filter the query
  if (urlBrowserOption) {
    const browserOptionsField = HOST_CONFIG.optionsField;
    optionsUrl += '&' + stringifyQuery({ filter: buildFilter(browserOptionsField, '==', urlBrowserOption) });
  }
  const {
    loading: optionsLoading,
    payload: optionsPayload,
    error: optionsError
  } = useAPI(optionsUrl, { name: 'browse', cacheOn: true });

  // State to track expanded accordions
  const [expandedCategory, setExpandedCategory] = useState({});
  const [expandedFields, setExpandedFields] = useState({});
  // Fields whose checkbox list is shown in full
  const [showAllOptions, setShowAllOptions] = useState({});

  // Initialize expanded state based on URL query
  const initializeExpandedState = (queryFields, query, defaultOpen = false) => {
    // Initialize category accordions as expanded
    const categoryState = Object.keys(queryFields).reduce((acc, category) => {
      acc[category] = true;
      return acc;
    }, {});
    // Initialize field accordions based on defaultOpen only (since query is empty)
    const fieldState = Object.values(queryFields).flat().reduce((acc, field) => {
      acc[field.path] = field.defaultOpen || (defaultOpen && field.path in query);
      return acc;
    }, {});
  
    return { categoryState, fieldState };
  };

  // Set initial expanded state based on URL query
  useEffect(() => {
    const { categoryState, fieldState } = initializeExpandedState(queryFields, query, true);
    setExpandedCategory(categoryState);
    setExpandedFields(fieldState);
  }, []);
  
  useEffect(() => {
    // Only reset accordions if URL was cleared externally (not by user action)
    // and there is no query or search options
    if (!urlFilters && !isUserInitiatedSearchRef.current && !location.search) {
      const { categoryState, fieldState } = initializeExpandedState(queryFields, query);
      setExpandedCategory(categoryState);
      setExpandedFields(fieldState);
    }
    // Reset the ref after handling the state update
    if (isUserInitiatedSearchRef.current) {
      isUserInitiatedSearchRef.current = false;
  }
  }, [location.search]);

  // Handle category accordion changes
  const handleCategoryChange = (category) => (event, isExpanded) => {
    setExpandedCategory({
      ...expandedCategory,
      [category]: isExpanded
    });
  };

  // Handle field accordion changes
  const handleFieldChange = (fieldPath) => (event, isExpanded) => {
    setExpandedFields({
      ...expandedFields,
      [fieldPath]: isExpanded
    });
  };
  // Stop here if any of the requests failed
  let noResults = false;
  if (optionsError) {
    if (optionsError.noResponse) noResults = true;
    // Note that a 404 not coming from the API (e.g. a proxy timeout) is a real error
    else if (optionsError.response.status === 404 && !optionsError.notFromApi) noResults = true;
    else return optionsError.toString();
  }

  // Helper function to update query state and trigger search
  const updateQueryValue = (fieldPath, value, options = {}) => {
    const { isRange = false, rangeSide = null } = options;
    
    if (isRange) {
      // Handle numeric ranges
      if (value === '') {
        if (!query[fieldPath]) return;
        if (query[fieldPath][rangeSide]) {
          delete query[fieldPath][rangeSide];
          if (Object.keys(query[fieldPath]).length === 0) {
            delete query[fieldPath];
          }
        }
      } else {
        if (!query[fieldPath]) {
          query[fieldPath] = { [rangeSide]: value };
        } else {
          query[fieldPath][rangeSide] = value;
        }
      }
    } else {
      // Handle simple string values
      if (value === '') {
        delete query[fieldPath];
      } else {
        query[fieldPath] = value;
      }
    }
    
    // Trigger state update and search
    setQuery({ ...query });
  };

  // Here is where queries are built by the user
  return (
    <Card className={style.tall}>
      <CardContent className={style.content}>
        <div className={style.advanced}>Use the <b>search</b> menu to create a specific query.
        Go to{' '} <a href="/#/advanced-search">advanced search</a> for a more complex query.
        </div>
        {/* Only the filters scroll, below the text above */}
        <div className={sticky ? `${style.filters} ${style.sticky}` : style.filters}>
        {Object.entries(queryFields).map(([category, fields], c) => {
          return (
            <Accordion 
              key={c} 
              expanded={!!expandedCategory[category]}
              onChange={handleCategoryChange(category)} 
              disableGutters={true} 
              className={style['category']}
            >
              <AccordionSummary 
                className={style.categorySummary}
              >
                <Typography variant='h6' className={style.categoryTitle}>{category}</Typography>
              </AccordionSummary>
              <AccordionDetails className={style.section}>
                <div>
                  {fields.map((field, f) => {
                    if (field.path === optionsField) return null; // hide the one in OptionsFilter
                    // Hide a fields with no options
                    const emptyField = optionsPayload && field.options && Object.keys(optionsPayload[field.path]).length === 0;
                    return (
                      <Accordion 
                        key={f} 
                        className={style.accordion} 
                        disableGutters={true}
                        expanded={noResults === false && !!expandedFields[field.path]}
                        onChange={handleFieldChange(field.path)}
                        disabled={noResults || emptyField}
                      >
                        <AccordionSummary className={style.summary}>{field.name}</AccordionSummary>
                        <AccordionDetails>
                          {field.experimental && (
                            <p style={{ color: theme.vars.palette.error.main, fontSize: '0.8rem', margin: '0 0 6px' }}>
                              ⚠ This field is experimental. Results may be inaccurate.
                            </p>
                          )}
                          {(() => {
                            // Get the corresponding payload
                            if (optionsLoading) return <Loading />;
                            if (noResults) return;
                            // Save the current queries
                            const currentQuery = query;
                            // In case it is a field with options (i.e. input is specified through checkboxes)
                            if (field.options) {
                              const fieldData = optionsPayload[field.path];
                              // In case we have nulls or undefineds we merge them in a single 'Not defined' field
                              let notDefined = 0;
                              if (fieldData && fieldData.null) {
                                notDefined += fieldData.null;
                                delete fieldData.null;
                              }
                              if (!fieldData) return null;
                              // If the field values are set to be selectable as checkboxes
                              if (field.checkbox) {
                                // For each entry generate a checkbox, the most frequent first
                                const entries = Object.entries(fieldData).sort(([aKey, aCount], [bKey, bCount]) => bCount - aCount);
                                // Get whether this option is included, excluded or not set from the URL query
                                const fieldOptions = currentQuery[field.path] || {};
                                const optionState = option => [ INCLUDE, EXCLUDE ]
                                  .find(operator => (fieldOptions[operator] || []).includes(option)) || 'none';
                                // Move an option to its next state
                                const cycle = option => {
                                  const nextOptions = cycleOption(fieldOptions, option);
                                  const nextQuery = { ...query, [field.path]: nextOptions };
                                  if (nextOptions[INCLUDE].length === 0 && nextOptions[EXCLUDE].length === 0)
                                    delete nextQuery[field.path];
                                  setQuery(nextQuery);
                                };
                                // Long lists show their first options, and any set one, until the user asks for all
                                const showAll = !!showAllOptions[field.path];
                                const shownEntries = showAll ? entries
                                  : entries.filter(([option], i) => i < SHORT_LIST_LENGTH || optionState(option) !== 'none');
                                return (<>
                                  {shownEntries.map(([option, count]) => {
                                    const state = optionState(option);
                                    return <FormControlLabel
                                      key={option}
                                      onChange={() => cycle(option)}
                                      title={OPTION_TITLES[state]}
                                      control={
                                        <Checkbox
                                          checked={state !== 'none'}
                                          // Excluded options show a crossed box
                                          checkedIcon={state === EXCLUDE ? <DisabledByDefaultIcon /> : undefined}
                                          size="small"
                                          style={{ color: theme.vars.palette.text.secondary, padding: '3px 8px 3px 9px' }}
                                          inputProps={{ 'data-key': option, 'data-state': state }}
                                        />
                                      }
                                      label={<>
                                        <span>{formatOptionLabel(option)}</span>
                                        <span className={style.count}>({count})</span>
                                      </>}
                                      className={style.option}
                                      style={{ color: theme.vars.palette.text.primary }}
                                    />;
                                  })}
                                  {entries.length > SHORT_LIST_LENGTH && (
                                    <Link
                                      component="button"
                                      underline="hover"
                                      className={style.more}
                                      onClick={() => setShowAllOptions({ ...showAllOptions, [field.path]: !showAll })}
                                    >
                                      {showAll ? 'Show fewer' : `Show all ${entries.length}`}
                                    </Link>
                                  )}
                                </>);
                              }
                              else {
                                const options = Object.entries(fieldData).map(
                                  ([value, count]) => ({ label: value, count })
                                ).sort((a, b) => b.count - a.count);
                                
                                return (
                                  <div className={style.aligned}>
                                    <Autocomplete
                                      options={options}
                                      getOptionLabel={option => option.label}
                                      renderOption={(props, option) => <li {...props}>{option.label + ' (' + option.count + ')'}</li>}
                                      slotProps={{ listbox: { className: style.listbox } }}
                                      sx={{ width: '50vh' }}
                                      clearOnBlur={false}
                                      value={currentQuery[field.path] ? 
                                        options.find(opt => opt.label === currentQuery[field.path]) || null : 
                                        null}
                                      renderInput={(params) => 
                                        <TextField
                                          {...params}
                                          title={'Type here the value for the specified field'}
                                          placeholder={'e.g. ' + field.example}
                                          className={style.spaced}
                                        />}
                                      onChange={(event, newValue) => {
                                        const value = newValue ? newValue.label : '';
                                        updateQueryValue(field.path, value);
                                      }}
                                    />
                                  </div>
                                );
                              }
                            }
                            // In case it is a field without options (i.e. input is specified through a textfield)
                            else {
                              // If the field is a string we show a unique textfield
                              if (field.type === 'string') {
                                return (
                                  <div className={style.aligned}>
                                    <TextField
                                      title={'Type here the value for the specified field'}
                                      value={currentQuery[field.path] || ''}
                                      onChange={({ target: { value } }) => updateQueryValue(field.path, value)}
                                      onKeyPress={event => {
                                        if (event.key === 'Enter') {
                                          updateQueryValue(field.path, event.target.value);
                                        }
                                      }}
                                      placeholder={'e.g. ' + field.example}
                                      inputProps={{ inputMode: 'text' }}
                                      className={style.spaced}
                                    />
                                  </div>
                                );
                              }
                              // Otherwise it must be a number, since booleans will always be in options
                              // Then show two textfields: one for the minimum and one for the maximum
                              else if (field.type === 'int' || field.type === 'float') {
                                // Get min and max values from query if available
                                const minValue = currentQuery[field.path] && currentQuery[field.path].min || '';
                                const maxValue = currentQuery[field.path] && currentQuery[field.path].max || '';
                                
                                return (<>
                                  <div className={style.aligned}>
                                    <span className={style.rangeLabel}>Greater than</span>
                                    <TextField
                                      title={'Type here the value for the specified field'}
                                      value={minValue}
                                      onChange={({ target: { value } }) => 
                                        updateQueryValue(field.path, value, { isRange: true, rangeSide: 'min' })}
                                      onKeyPress={event => {
                                        if (event.key === 'Enter') {
                                          updateQueryValue(field.path, event.target.value, 
                                            { isRange: true, rangeSide: 'min'}
                                          );
                                        }
                                      }}
                                      placeholder={'> e.g. ' + field.example}
                                      inputProps={{
                                        inputMode: 'numeric',
                                        pattern: NUMERIC_REGEXP,
                                      }}
                                      className={style.spaced}
                                      size="small"
                                    />
                                  </div>
                                  <div className={style.aligned}>
                                    <span className={style.rangeLabel}>Lower than</span>
                                    <TextField
                                      title={'Type here the value for the specified field'}
                                      value={maxValue}
                                      onChange={({ target: { value } }) => 
                                        updateQueryValue(field.path, value, { isRange: true, rangeSide: 'max' })}
                                      onKeyPress={event => {
                                        if (event.key === 'Enter') {
                                          updateQueryValue(field.path, event.target.value, 
                                            {isRange: true, rangeSide: 'max'}
                                          );
                                        }
                                      }}
                                      placeholder={'< e.g. ' + field.example}
                                      inputProps={{
                                        inputMode: 'numeric',
                                        pattern: NUMERIC_REGEXP,
                                      }}
                                      className={style.spaced}
                                      size="small"
                                    />
                                  </div>
                                </>);
                              }
                              // If the field is a date then offer a specialized selector
                              else if (field.type === 'date') {
                                return (<>
                                  <div className={style.aligned}>
                                    <span className={style.rangeLabel}>From</span>
                                    <TextField
                                      type="date"
                                      value={currentQuery[field.path]?.min || ''}
                                      onChange={({ target: { value } }) =>
                                        updateQueryValue(field.path, value, { isRange: true, rangeSide: 'min' })}
                                      size="small"
                                      className={style.spaced}
                                    />
                                  </div>
                                  <div className={style.aligned}>
                                    <span className={style.rangeLabel}>To</span>
                                    <TextField
                                      type="date"
                                      value={currentQuery[field.path]?.max || ''}
                                      onChange={({ target: { value } }) =>
                                        updateQueryValue(field.path, value, { isRange: true, rangeSide: 'max' })}
                                      size="small"
                                      className={style.spaced}
                                    />
                                  </div>
                                </>);
                              }
                              else throw new Error(`Unknown field type ${field.type}`);
                            }
                          })()}
                        </AccordionDetails>
                      </Accordion>
                    );
                  })}
                </div>
              </AccordionDetails>
            </Accordion>
          );
        })}
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomSearch;
