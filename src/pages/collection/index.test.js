import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';

import useAPI from 'src/hooks/use-api';
import Collection from '.';
import CollectionStatistics from './statistics';

vi.mock('src/hooks/use-api', () => ({ default: vi.fn() }));
vi.mock('src/components/project-browser', () => ({ default: ({ internalFilters }) => <p>{`Filters ${internalFilters}`}</p> }));
vi.mock('src/components/data-summary', () => ({ default: ({ internalFilters }) => <p>{`Filters ${internalFilters}`}</p> }));

const REFERENCE = { id: 'cenpn', name: 'CENP-N paper', type: 'paper', doi: '10.1039/d5nr04720j', accession: 'MDC-A000O' };

const renderAt = (path, reference = REFERENCE) => {
  useAPI.mockImplementation(url => ({
    loading: false,
    payload: url && url.includes('/references/collections/') ? reference : null,
    error: null,
  }));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/collection/:id" element={<Collection />} />
        <Route path="/collection/:id/statistics" element={<CollectionStatistics />} />
      </Routes>
    </MemoryRouter>
  );
};

afterEach(cleanup);

describe('Collection pages', () => {
  // Projects know the id of their collections, but not their accessions
  it.each([
    '/collection/cenpn', '/collection/MDC-A000O', '/collection/MDC-A000O/statistics',
  ])('filters projects by the actual collection id in %s', path => {
    renderAt(path);
    expect(screen.getByText("Filters collection=eq='cenpn'")).toBeTruthy();
  });

  it('links to the DOI', () => {
    renderAt('/collection/cenpn');
    expect(screen.getByText('10.1039/d5nr04720j').getAttribute('href')).toBe('https://doi.org/10.1039/d5nr04720j');
  });

  it('asks for no projects until the reference is loaded', () => {
    renderAt('/collection/cenpn', null);
    expect(screen.queryByText(/^Filters/)).toBeNull();
    expect(useAPI.mock.calls.some(([url]) => url && url.includes('/options'))).toBe(false);
  });
});
