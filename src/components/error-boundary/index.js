import React, { Component } from 'react';
import { Link } from 'react-router';

// Remember when we last reloaded because of an error, so a real error (e.g. a bug or a broken
// deploy) shows the error message instead of reloading in a loop
const ERROR_RELOAD_KEY = 'errorReloadTime';
// Long enough to cover a slow page load, short enough that a later release reloads again
const ERROR_RELOAD_WINDOW = 60000; // ms

// Whether we can reload now without risking a loop; remembers the reload if so
const shouldReload = () => {
  // Storage may be blocked (e.g. the embed page in a third-party iframe): then we cannot tell
  // whether we already reloaded, so we do not reload at all
  let lastReload;
  try { lastReload = Number(sessionStorage.getItem(ERROR_RELOAD_KEY)); } catch { return false; }
  if (Date.now() - lastReload < ERROR_RELOAD_WINDOW) return false;
  sessionStorage.setItem(ERROR_RELOAD_KEY, Date.now());
  return true;
};

// This is like the JavaScript catch{} block but for React components
// Error boundaries do not catch errors inside event handlers
// Pass a 'resetKey' (e.g. the current path) to clear the error when it changes
class ErrorBoundary extends Component {
  state = { hasError: false };

  componentDidCatch(error, errorInfo) {
    // Reload the page once instead of showing the error
    // Errors are often caused by updating the client code with a new build while the user has
    // the old one open (e.g. a lazy chunk which no longer exists), and a reload fixes them
    if (shouldReload()) {
      window.location.reload();
      return;
    }
    // Otherwise do this
    this.setState({ hasError: true });
    // Prints error data in console
    console.error(error);
    console.error(errorInfo);
  }

  componentDidUpdate(prevProps) {
    // Try to render the children again once the user moves somewhere else
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey)
      this.setState({ hasError: false });
  }

  render() {
    // In case of error, return an error message to the user
    if (this.state.hasError) {
      return (
        <h1>
          An error happened. Try to reload the page. If the error persists
          please{' '}
          <Link to="/contact" title="contact page" target="_blank" rel="noopener noreferrer">
            get in touch and report it
          </Link>
        </h1>
      );
    }
    // If there is no error then return all childrens
    return this.props.children;
  }
}

export default ErrorBoundary;
