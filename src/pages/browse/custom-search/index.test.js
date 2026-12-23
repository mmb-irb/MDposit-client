import React from 'react';
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import useAPI from '../../../hooks/use-api';
import CustomSearch, { isCurrentLocation, cycleOption, parseUrlFilters, parseQuery } from '.';

vi.mock('../../../hooks/use-api', () => ({ default: vi.fn() }));

describe('isCurrentLocation', () => {
  it('matches the same parameters despite a different encoding or order', () => {
    const location = { pathname: '/browse', search: "?search=kin&filter=node%3Deq%3D%27mmb%27%2C%27inria%27" };
    expect(isCurrentLocation("/browse?filter=node=eq='mmb','inria'&search=kin", location)).toBe(true);
  });

  it('matches an empty search', () => {
    expect(isCurrentLocation('/browse?', { pathname: '/browse', search: '' })).toBe(true);
  });

  it('does not match when a parameter changes', () => {
    const location = { pathname: '/browse', search: '?search=kin' };
    expect(isCurrentLocation('/browse?search=kinase', location)).toBe(false);
  });

  it('does not match a different path', () => {
    const location = { pathname: '/', search: '?search=kin' };
    expect(isCurrentLocation('/browse?search=kin', location)).toBe(false);
  });
});

describe('cycleOption', () => {
  it('goes from not set to included, then excluded, then not set again', () => {
    const included = cycleOption(undefined, 'protein');
    expect(included).toEqual({ '==': ['protein'], '!=': [] });
    const excluded = cycleOption(included, 'protein');
    expect(excluded).toEqual({ '==': [], '!=': ['protein'] });
    expect(cycleOption(excluded, 'protein')).toEqual({ '==': [], '!=': [] });
  });

  it('leaves the other options as they are', () => {
    expect(cycleOption({ '==': ['dna'], '!=': ['lipid'] }, 'protein'))
      .toEqual({ '==': ['dna', 'protein'], '!=': ['lipid'] });
  });
});

describe('filters of checkbox options', () => {
  it('reads the included and the excluded options from the URL', () => {
    const query = parseUrlFilters(["keyword=eq='protein','dna'", "keyword=ne='lipid'"]);
    expect(query['metadata.SYSKEYS']).toEqual({ '==': ['protein', 'dna'], '!=': ['lipid'] });
  });

  it('writes an equal and a not equal filter, and none for an empty list', () => {
    const location = { pathname: '/browse', search: '' };
    const url = parseQuery({ 'metadata.SYSKEYS': { '==': ['protein'], '!=': ['lipid', 'dna'] } }, location);
    expect(url).toBe("/browse?filter=keyword=eq='protein'&filter=keyword=ne='lipid','dna'");
    expect(parseQuery({ 'metadata.SYSKEYS': { '==': [], '!=': ['lipid'] } }, location))
      .toBe("/browse?filter=keyword=ne='lipid'");
  });
});

describe('filters of exact text fields', () => {
  const browse = search => ({ pathname: '/browse', search });

  it('reads and writes exact matches', () => {
    const query = { accession: 'MD-A00HDE' };
    expect(parseUrlFilters("accession=eq='MD-A00HDE'")).toEqual(query);
    expect(parseQuery(query, browse(''))).toBe("/browse?filter=accession=eq='MD-A00HDE'");
  });

  it('ignores the spaces around the value', () => {
    expect(parseQuery({ accession: ' MD-A00HDE ' }, browse(''))).toBe("/browse?filter=accession=eq='MD-A00HDE'");
    expect(parseQuery({ accession: ' ' }, browse(''))).toBe('/browse?');
  });

  it('removes the filter when the field is cleared', () => {
    expect(parseQuery({}, browse("?filter=accession=eq='MD-A00HDE'"))).toBe('/browse?');
  });

  it('keeps writing partial matches in the rest of text fields', () => {
    expect(parseQuery({ 'metadata.NAME': 'spike' }, browse(''))).toBe("/browse?filter=name=ct='spike'");
  });
});

describe('filters which are not handled by the menu', () => {
  const browse = search => ({ pathname: '/browse', search });

  it.each([
    ['fields which are not in the menu', "collectionAccession=eq='MDC-A000O'"],
    ['exact matches of text fields', "name=eq='spike'"],
    ['partial matches of exact fields', "accession=ct='A00HD'"],
    ['several values of an exact field', "accession=eq='MD-A00HDE','MD-A00HDF'"],
    ['several conditions', "keyword=eq='protein';keyword=eq='dna'"],
    ['ranges which include their limit', 'temperature=ge=300'],
  ])('keeps %s', (_, filter) => {
    const location = browse(`?filter=${encodeURIComponent(filter)}`);
    expect(parseUrlFilters(filter)).toEqual({});
    // Nothing changes in the URL when nothing is set in the menu
    expect(isCurrentLocation(parseQuery({}, location), location)).toBe(true);
    // They are kept together with the filters set in the menu
    expect(parseQuery({ 'metadata.SYSKEYS': { '==': ['dna'] } }, location))
      .toBe(`/browse?filter=keyword=eq='dna'&filter=${filter}`);
  });

  it('keeps a second filter of the same kind in the same field', () => {
    const filters = ["keyword=eq='protein'", "keyword=eq='dna'"];
    const location = browse('?' + filters.map(filter => `filter=${encodeURIComponent(filter)}`).join('&'));
    const query = parseUrlFilters(filters);
    expect(query).toEqual({ 'metadata.SYSKEYS': { '==': ['protein'] } });
    expect(isCurrentLocation(parseQuery(query, location), location)).toBe(true);
  });

  it('removes only the filters cleared in the menu', () => {
    const location = browse("?filter=keyword=eq='dna'&filter=collectionAccession=eq='MDC-A000O'");
    expect(parseQuery({}, location)).toBe("/browse?filter=collectionAccession=eq='MDC-A000O'");
  });
});

describe('CustomSearch', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  const Location = () => <p data-testid="search">{decodeURIComponent(useLocation().search)}</p>;

  // The menu writes the URL half a second after it is rendered
  it.each([
    "?filter=collectionAccession=eq='MDC-A000O'",
    "?filter=accession=eq='MD-A00HDE'&filter=keyword=eq='dna'",
  ])('does not change the URL on its own: %s', search => {
    useAPI.mockReturnValue({ loading: true, payload: null, error: null });
    render(
      <ThemeProvider theme={createTheme({ cssVariables: true })}>
        <MemoryRouter initialEntries={[`/browse${search}`]}><CustomSearch /><Location /></MemoryRouter>
      </ThemeProvider>
    );
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByTestId('search').textContent).toBe(search);
  });

  // Navigate from out of the menu
  const Navigation = () => {
    const navigate = useNavigate();
    return <>
      <button onClick={() => navigate(-1)}>back</button>
      <button onClick={() => navigate("/browse?filter=name=ct='kinase'")}>link</button>
    </>;
  };

  const renderMenu = () => {
    useAPI.mockReturnValue({ loading: false, payload: new Proxy({}, { get: () => ({}) }), error: null });
    render(
      <ThemeProvider theme={createTheme({ cssVariables: true })}>
        <MemoryRouter initialEntries={['/browse']}><CustomSearch /><Location /><Navigation /></MemoryRouter>
      </ThemeProvider>
    );
    return screen.getByPlaceholderText('e.g. spike opening ...');
  };
  const type = (input, value) => fireEvent.change(input, { target: { value } });
  const wait = ms => act(() => { vi.advanceTimersByTime(ms); });
  const getSearch = () => screen.getByTestId('search').textContent;

  it('keeps what is typed while the URL is being changed', () => {
    const input = renderMenu();
    type(input, 'nuc');
    // The timeout writes the URL and the user types again before the new location is rendered
    act(() => { vi.advanceTimersByTime(500); type(input, 'nucl'); });
    expect(input.value).toBe('nucl');
    wait(1000);
    expect(input.value).toBe('nucl');
    expect(getSearch()).toBe("?filter=name=ct='nucl'");
  });

  it('removes the filter when the field is cleared while the URL is being changed', () => {
    const input = renderMenu();
    type(input, 'nuc');
    act(() => { vi.advanceTimersByTime(500); type(input, ''); });
    wait(1000);
    expect(input.value).toBe('');
    expect(getSearch()).toBe('');
  });

  it('shows the filters of the URL when it changes out of the menu', () => {
    const input = renderMenu();
    type(input, 'nuc');
    wait(1000);
    type(input, 'nucl');
    wait(1000);
    fireEvent.click(screen.getByText('back'));
    expect(input.value).toBe('nuc');
    fireEvent.click(screen.getByText('link'));
    expect(input.value).toBe('kinase');
    wait(1000);
    expect(getSearch()).toBe("?filter=name=ct='kinase'");
  });
});
