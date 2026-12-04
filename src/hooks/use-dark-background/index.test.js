import { renderHook, act } from '@testing-library/react';

import useDarkBackground from '.';

// Write the preferences right away instead of waiting for an idle moment
vi.mock('timing-functions', () => ({ schedule: () => Promise.resolve() }));

// Let the pending (async) storage writes finish
const flush = () => act(() => Promise.resolve());

// Mount the hook with the given page scheme, which can be changed later through rerender
const mount = isDark => renderHook(({ isDark }) => useDarkBackground(isDark), { initialProps: { isDark } });

beforeEach(() => localStorage.clear());

describe('useDarkBackground', () => {
  it('follows the page scheme when the user never chose a background', () => {
    expect(mount(true).result.current[0]).toBe(true);
    expect(mount(false).result.current[0]).toBe(false);
  });

  it('follows the page scheme when it changes while the viewer is open', () => {
    const { result, rerender } = mount(false);
    rerender({ isDark: true });
    expect(result.current[0]).toBe(true);
    rerender({ isDark: false });
    expect(result.current[0]).toBe(false);
  });

  it('starts dark in dark mode after a viewer was open in light mode', async () => {
    // Light mode with a viewer open, then switched to dark (and back) while it was open
    const first = mount(true);
    first.rerender({ isDark: false });
    await flush();
    first.unmount();
    // Switched to dark from a page with no viewer, then a new viewer is opened
    expect(mount(true).result.current[0]).toBe(true);
  });

  it('remembers the background chosen by the user in each scheme separately', async () => {
    // The user wants a white background in dark mode
    const first = mount(true);
    act(() => first.result.current[1]());
    await flush();
    expect(first.result.current[0]).toBe(false);
    // Light mode keeps its own default
    first.rerender({ isDark: false });
    expect(first.result.current[0]).toBe(false);
    first.unmount();
    // A new viewer in light mode is white, and back in dark mode the white choice is kept
    const second = mount(false);
    expect(second.result.current[0]).toBe(false);
    second.rerender({ isDark: true });
    expect(second.result.current[0]).toBe(false);
  });

  it('keeps the dark default in dark mode when the user chose a dark background in light mode', async () => {
    const first = mount(false);
    act(() => first.result.current[1]());
    await flush();
    expect(first.result.current[0]).toBe(true);
    first.unmount();
    expect(mount(true).result.current[0]).toBe(true);
    expect(mount(false).result.current[0]).toBe(true);
  });

  it('ignores and removes the old single preference', () => {
    localStorage.setItem('mdposit-dark-background', 'false');
    expect(mount(true).result.current[0]).toBe(true);
    expect(localStorage.getItem('mdposit-dark-background')).toBe(null);
  });
});
