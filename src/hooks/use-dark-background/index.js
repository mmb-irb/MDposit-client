import { useState, useEffect, useRef, useCallback } from 'react';

import { get, setAsync, remove } from '../../utils/storage';

// Storage key of the background chosen by the user in each colour scheme of the page
const getKey = isDark => (isDark ? 'dark-background-dark-mode' : 'dark-background-light-mode');
// The background chosen last in the given scheme, or the one matching the scheme by default
const getStored = isDark => get(getKey(isDark), isDark);

// useDarkBackground returns whether the viewer background is dark and a function to toggle it
// The background follows the colour scheme of the page (dark mode), unless the user chose another
// background in that scheme, which is remembered for each scheme separately
const useDarkBackground = isDark => {
  const [darkBackground, setDarkBackground] = useState(() => getStored(isDark));
  // The old preference, shared by both schemes, made the viewer ignore the scheme of the page
  useEffect(() => remove('dark-background'), []);
  // When the scheme changes, switch to the background of the new scheme
  const previousIsDark = useRef(isDark);
  useEffect(() => {
    if (previousIsDark.current === isDark) return;
    previousIsDark.current = isDark;
    setDarkBackground(getStored(isDark));
  }, [isDark]);
  // A toggle by the user is remembered only for the current scheme
  const toggleDarkBackground = useCallback(() => {
    setDarkBackground(!darkBackground);
    setAsync(getKey(isDark), !darkBackground);
  }, [darkBackground, isDark]);
  return [darkBackground, toggleDarkBackground];
};

export default useDarkBackground;
