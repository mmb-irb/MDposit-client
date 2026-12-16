import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router';

import ErrorBoundary from '.';

const ERROR_TEXT = /An error happened/;

const Crash = ({ error = new Error('Crash') }) => { throw error; };

// Mimic how the app uses the boundary: around the routes, reset by the current path
const App = ({ error }) => {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate('/good')}>good</button>
      <button onClick={() => navigate('/other-good')}>other good</button>
      <ErrorBoundary resetKey={location.pathname}>
        <Routes>
          <Route path="/bad" element={<Crash error={error} />} />
          <Route path="/good" element={'Good page'} />
          <Route path="/other-good" element={'Other good page'} />
        </Routes>
      </ErrorBoundary>
    </>
  );
};

const renderAt = (path, error) => render(
  <MemoryRouter initialEntries={[path]}>
    <App error={error} />
  </MemoryRouter>
);

const originalLocation = window.location;

beforeEach(() => {
  // React and the boundary log caught errors; keep the test output readable
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom does not let us spy on location.reload, so replace the whole location
  delete window.location;
  window.location = { ...originalLocation, reload: vi.fn() };
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  window.location = originalLocation;
  vi.restoreAllMocks();
});

// Pretend we already reloaded just now, so the boundary shows the error instead of reloading
const markJustReloaded = () => sessionStorage.setItem('errorReloadTime', Date.now());

describe('<ErrorBoundary />', () => {
  describe('after the page has already been reloaded because of an error', () => {
    beforeEach(markJustReloaded);

    it('shows the error message when a child crashes', () => {
      renderAt('/bad');
      expect(window.location.reload).not.toHaveBeenCalled();
      expect(screen.getByText(ERROR_TEXT)).toBeInTheDocument();
    });

    it('keeps showing the error while the user stays on the same page', () => {
      const { rerender } = renderAt('/bad');
      rerender(<MemoryRouter initialEntries={['/bad']}><App /></MemoryRouter>);
      expect(screen.getByText(ERROR_TEXT)).toBeInTheDocument();
    });

    it('shows the next page again once the user navigates away', () => {
      renderAt('/bad');
      fireEvent.click(screen.getByText('good'));
      expect(screen.queryByText(ERROR_TEXT)).not.toBeInTheDocument();
      expect(screen.getByText('Good page')).toBeInTheDocument();
      // And it keeps working on further navigation
      fireEvent.click(screen.getByText('other good'));
      expect(screen.getByText('Other good page')).toBeInTheDocument();
    });
  });

  describe('reloading the page once instead of showing the error', () => {
    // What Chrome throws when a lazy import() fails after a new build is deployed
    const chunkError = () => new TypeError(
      'Failed to fetch dynamically imported module: https://mdposit.mddbr.eu/static/js/index.D6VLZitg.chunk.js'
    );

    it.each([
      ['a piece of the app code cannot be downloaded', chunkError()],
      ['any other error happens', new Error('Crash')],
    ])('reloads without flashing the error message first when %s', (_, error) => {
      renderAt('/bad', error);
      expect(window.location.reload).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(ERROR_TEXT)).not.toBeInTheDocument();
    });

    it('does not reload again if the error comes back right after reloading', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1000000);
      renderAt('/bad');
      expect(window.location.reload).toHaveBeenCalledTimes(1);
      cleanup();
      // The "reloaded" page hits the same error 30 seconds later (e.g. a slow page load)
      Date.now.mockReturnValue(1030000);
      renderAt('/bad');
      expect(window.location.reload).toHaveBeenCalledTimes(1);
      expect(screen.getByText(ERROR_TEXT)).toBeInTheDocument();
    });

    it('reloads again if the error comes back much later (e.g. another release)', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1000000);
      renderAt('/bad');
      cleanup();
      Date.now.mockReturnValue(1000000 + 60 * 60 * 1000);
      renderAt('/bad');
      expect(window.location.reload).toHaveBeenCalledTimes(2);
    });

    it('shows the error instead of reloading if storage is blocked, since it could loop', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('Access denied', 'SecurityError');
      });
      renderAt('/bad');
      expect(window.location.reload).not.toHaveBeenCalled();
      expect(screen.getByText(ERROR_TEXT)).toBeInTheDocument();
    });
  });
});
