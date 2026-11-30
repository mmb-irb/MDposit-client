import { renderHook, act } from '@testing-library/react';
import axios from 'axios';

import useAPI from '.';

// Replace axios with a controllable fake
// Every request stays pending until the test resolves it, and cancelling it rejects it like axios does
vi.mock('axios', () => {
  const fakeAxios = vi.fn();
  fakeAxios.CancelToken = { source: vi.fn() };
  fakeAxios.isCancel = error => Boolean(error && error.__CANCEL__);
  return { __esModule: true, default: fakeAxios };
});

// Pending fake requests, in the order they were sent
let requests;

beforeEach(() => {
  requests = [];
  axios.CancelToken.source.mockImplementation(() => {
    const token = {};
    return { token, cancel: vi.fn(() => token.reject && token.reject({ __CANCEL__: true })) };
  });
  axios.mockImplementation((url, options) => new Promise((resolve, reject) => {
    const request = { url, resolve, reject, cancelled: false };
    options.cancelToken.reject = error => {
      request.cancelled = true;
      reject(error);
    };
    requests.push(request);
  }));
});

// The hook keeps a module-level map of shared requests, so every test uses its own URL
let urlCount = 0;
const newUrl = () => `https://api.test/resource/${(urlCount += 1)}`;

// Resolve a pending fake request and let React process the state updates
const respond = async (request, data) => {
  await act(async () => {
    request.resolve({ data, config: { startTime: new Date() } });
  });
};

// Reject a pending fake request the way axios does and let React process the state updates
const fail = async (request, error) => {
  await act(async () => {
    request.reject(error);
  });
};
const networkError = () => ({ message: 'Network Error' });
const timeoutError = () => ({ message: 'timeout of 5000ms exceeded', code: 'ECONNABORTED' });
// Errors coming from the API have the API header, while errors from something in between (e.g. a proxy) do not
const httpError = (status, fromApi = true) => ({
  message: `Request failed with status code ${status}`,
  response: {
    status,
    data: fromApi ? 'server says no' : '<html>404 Not Found</html>',
    headers: fromApi ? { 'x-mddb-api': '0.0.22' } : {},
  },
});

describe('useAPI errors', () => {
  it('tells the waiting component about the error', async () => {
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url));
    await fail(requests[0], networkError());
    expect(result.current.loading).toBe(false);
    expect(result.current.error.noResponse).toBe(true);
    expect(result.current.error.message).toBe('The node is not responding (no readable response from the API)');
  });

  it.each([
    ['a network error', networkError],
    ['a timeout', timeoutError],
    ['a 500 server error', () => httpError(500)],
    ['a 503 server error', () => httpError(503)],
    ['a 404 not from the API (e.g. a proxy timeout)', () => httpError(404, false)],
  ])('retries the next time the URL is asked for after %s', async (_, makeError) => {
    const url = newUrl();
    const firstVisit = renderHook(() => useAPI(url));
    await fail(requests[0], makeError());
    expect(firstVisit.result.current.error).toBeTruthy();
    firstVisit.unmount();
    const secondVisit = renderHook(() => useAPI(url));
    expect(requests).toHaveLength(2);
    await respond(requests[1], 'recovered');
    expect(secondVisit.result.current).toMatchObject({ loading: false, payload: 'recovered', error: null });
  });

  // The browser rejects a request it gives up on with a DOMException, whose 'message' is a getter
  // with no setter. Assigning it throws, and the throw happens inside the promise of the request,
  // so nothing settles it and whatever waits for the response waits for ever
  it('reports an error whose message cannot be assigned', async () => {
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url));
    await fail(requests[0], new DOMException('The operation was aborted.', 'AbortError'));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeTruthy();
    expect(result.current.error.message).toBe('The operation was aborted.');
  });

  it('keeps a 404 so it is not requested again by every component', async () => {
    // e.g. mem-map answers 404 for every system without a membrane
    const url = newUrl();
    const first = renderHook(() => useAPI(url));
    await fail(requests[0], httpError(404));
    const second = renderHook(() => useAPI(url));
    expect(requests).toHaveLength(1);
    expect(second.result.current.error.response.status).toBe(404);
  });

  it('adds the API error reason to the message', async () => {
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url));
    await fail(requests[0], httpError(400));
    expect(result.current.error.message).toBe('Request failed with status code 400 -> server says no');
    expect(result.current.error.notFromApi).toBe(false);
  });

  it('flags errors not from the API and ignores their body', async () => {
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url));
    await fail(requests[0], httpError(404, false));
    expect(result.current.error.message).toBe('Request failed with status code 404 (not from the API)');
    expect(result.current.error.notFromApi).toBe(true);
  });
});

describe('useAPI', () => {
  it('shares one request between components asking for the same URL', async () => {
    const url = newUrl();
    const first = renderHook(() => useAPI(url));
    const second = renderHook(() => useAPI(url));
    expect(requests).toHaveLength(1);
    await respond(requests[0], 'shared');
    expect(first.result.current.payload).toBe('shared');
    expect(second.result.current.payload).toBe('shared');
  });

  it('still delivers the response when the component that started the request unmounts', async () => {
    const url = newUrl();
    const first = renderHook(() => useAPI(url));
    const second = renderHook(() => useAPI(url));
    first.unmount();
    expect(requests[0].cancelled).toBe(false);
    await respond(requests[0], 'still here');
    expect(second.result.current).toMatchObject({ loading: false, payload: 'still here' });
  });

  it('cancels the request only when the last waiting component unmounts', () => {
    const url = newUrl();
    const first = renderHook(() => useAPI(url));
    const second = renderHook(() => useAPI(url));
    first.unmount();
    expect(requests[0].cancelled).toBe(false);
    second.unmount();
    expect(requests[0].cancelled).toBe(true);
  });

  it('sends a new request when a URL is asked for again after its request was cancelled', async () => {
    // Open an entry, leave before the data arrives, open it again
    const url = newUrl();
    const firstVisit = renderHook(() => useAPI(url));
    firstVisit.unmount();
    const secondVisit = renderHook(() => useAPI(url));
    expect(requests).toHaveLength(2);
    await respond(requests[1], 'fresh');
    expect(secondVisit.result.current).toMatchObject({ loading: false, payload: 'fresh' });
  });

  it('reuses a finished response without sending a new request', async () => {
    const url = newUrl();
    const firstVisit = renderHook(() => useAPI(url));
    await respond(requests[0], 'done');
    firstVisit.unmount();
    const secondVisit = renderHook(() => useAPI(url));
    expect(requests).toHaveLength(1);
    expect(secondVisit.result.current.payload).toBe('done');
  });
});

describe('useAPI caching', () => {
  // The storage holds a few MB per site and throws when a write does not fit in what is left.
  // That throw happens while the response is being handled, so it used to turn a perfectly good
  // response into an error (and, before the error message could be set on a DOMException, into a
  // request which never settled and a component loading for ever)
  const quotaExceeded = () => new DOMException('The quota has been exceeded.', 'QuotaExceededError');

  it('keeps the response when it does not fit next to the rest of the cache', async () => {
    const writes = [];
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      writes.push(value);
      // Only the write of the cache started anew fits
      if (writes.length === 1) throw quotaExceeded();
    });
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url, { name: 'big', cacheOn: true }));
    await respond(requests[0], { value: 'data' });
    expect(result.current.error).toBe(null);
    expect(result.current.payload).toEqual({ value: 'data' });
    // The cache was started anew, holding this response alone
    expect(writes).toHaveLength(2);
    expect(Object.keys(JSON.parse(writes[1]))).toEqual(['big']);
    setItem.mockRestore();
  });

  it('keeps the response when nothing can be written to the storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quotaExceeded();
    });
    const url = newUrl();
    const { result } = renderHook(() => useAPI(url, { name: 'bigger', cacheOn: true }));
    await respond(requests[0], { value: 'data' });
    expect(result.current.error).toBe(null);
    expect(result.current.payload).toEqual({ value: 'data' });
    setItem.mockRestore();
  });
});
