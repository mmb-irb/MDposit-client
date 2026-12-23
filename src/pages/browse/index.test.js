import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import useAPI from '../../hooks/use-api';
import Browse from '.';

vi.mock('../../hooks/use-api', () => ({ default: vi.fn() }));
vi.mock('src/components/project-browser', () => ({ default: () => null }));
vi.mock('../../components/search-bar', () => ({ default: () => null }));
vi.mock('./custom-search', () => ({ default: () => null }));

// The browse page checks the window width
beforeEach(() => {
  window.matchMedia = query => ({ matches: false, media: query,
    addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {} });
});

const OPTIONS = { 'metadata.COLLECTIONS': { cv19: 5, cenpn: 3, 'cenpn-asp': 3, noref: 2, null: 1 } };
const REFERENCES = { references: [
  { id: 'cv19', name: 'BioExcel COVID-19', type: 'dataset' },
  { id: 'cenpn', name: 'CENP-N paper', type: 'paper' },
  { id: 'cenpn-asp', name: 'CENP-N family', type: 'family' },
] };

const renderWith = (search, references = REFERENCES) => {
  useAPI.mockImplementation(url => ({
    payload: url && url.includes('/references/collections') ? references : OPTIONS,
  }));
  return render(
    <MemoryRouter initialEntries={[`/browse${search}`]}>
      <Browse />
    </MemoryRouter>
  );
};
// The first selector is the options selector and the second one is the sorter
const openSelector = () => fireEvent.mouseDown(screen.getAllByRole('combobox')[0]);
const getOptions = () => screen.getAllByRole('option').map(option => option.textContent);

afterEach(cleanup);

describe('Browse collections selector', () => {
  // Hidden options are not found by role
  it('offers only datasets', () => {
    renderWith('');
    openSelector();
    expect(getOptions()).toEqual(['All results', 'BioExcel COVID-19']);
  });

  it.each([['cenpn', 'CENP-N paper'], ['cenpn-asp', 'CENP-N family']])('still shows the name of %s when set in the URL', (id, name) => {
    renderWith(`?option=${id}`);
    expect(screen.getAllByRole('combobox')[0].textContent).toBe(name);
    openSelector();
    expect(getOptions()).toEqual(['All results', 'BioExcel COVID-19']);
  });

  it('offers no collections until their types are known', () => {
    renderWith('', null);
    openSelector();
    expect(getOptions()).toEqual(['All results']);
  });
});
