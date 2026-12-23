import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import useAPI from '../../hooks/use-api';
import CollectionBrowser from '.';

vi.mock('../../hooks/use-api', () => ({ default: vi.fn() }));
vi.mock('./row', () => ({ default: ({ data }) => <tr><td>{`Row ${data.id}`}</td></tr> }));
vi.mock('src/components/search-bar', () => ({ default: () => null }));
vi.mock('../../components/pagination', () => ({ default: ({ matchCount }) => <tr><td>{`${matchCount} matches`}</td></tr> }));

const renderWith = (payload, search) => {
  useAPI.mockReturnValue({ loading: false, payload, error: null });
  return render(
    <MemoryRouter initialEntries={[`/collections${search}`]}>
      <CollectionBrowser />
    </MemoryRouter>
  );
};

afterEach(cleanup);

describe('CollectionBrowser', () => {
  it('lists the collections found by the search', () => {
    renderWith({ referencesCount: 1, references: [{ id: 'AB-DB', name: 'AB-DB' }] }, '?search=ab');
    expect(screen.getByText('Row AB-DB')).toBeTruthy();
    expect(screen.queryByText('No results were found')).toBeNull();
  });

  // The API answers a search with no matches with an empty list, not with an error
  it('shows a no results message when the search matches no collection', () => {
    renderWith({ referencesCount: 0, references: [] }, '?search=wtf');
    expect(screen.getByText('No results were found')).toBeTruthy();
    expect(screen.queryByText(/^Row /)).toBeNull();
    expect(screen.getByText('0 matches')).toBeTruthy();
  });

  // Get the filters in the last API request
  const getRequestedFilters = () => {
    const url = useAPI.mock.calls[useAPI.mock.calls.length - 1][0];
    return new URLSearchParams(url.split('?')[1]).getAll('filter');
  };
  const payload = { referencesCount: 0, references: [] };

  it('lists only datasets by default', () => {
    renderWith(payload, '');
    expect(getRequestedFilters()).toEqual(["references.collections.type=eq='dataset'"]);
  });

  it('lists the collection type in the URL, together with the search', () => {
    renderWith(payload, '?type=paper&search=cenp');
    expect(getRequestedFilters()).toEqual([
      "references.collections.type=eq='paper'",
      "collectionName=ct='cenp'",
    ]);
  });

  it('searches accessions among all types, no matter the case', () => {
    renderWith(payload, '?search=mdc-a000o');
    expect(getRequestedFilters()).toEqual(["collectionAccession=eq='MDC-A000O'"]);
  });

  it('lists datasets when the type in the URL is unknown', () => {
    renderWith(payload, '?type=all');
    expect(getRequestedFilters()).toEqual(["references.collections.type=eq='dataset'"]);
  });

  it('shows the logo column only for datasets', () => {
    renderWith(payload, '');
    expect(screen.queryByText('logo')).not.toBeNull();
    cleanup();
    renderWith(payload, '?type=paper');
    expect(screen.queryByText('logo')).toBeNull();
    cleanup();
    renderWith(payload, '?type=family');
    expect(screen.queryByText('logo')).toBeNull();
  });

  it('changes the listed type with the selector and goes back to the first page', () => {
    renderWith(payload, '?page=2');
    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: 'Papers' }));
    expect(getRequestedFilters()).toEqual(["references.collections.type=eq='paper'"]);
    const url = useAPI.mock.calls[useAPI.mock.calls.length - 1][0];
    expect(url).not.toContain('page=');
  });
});
