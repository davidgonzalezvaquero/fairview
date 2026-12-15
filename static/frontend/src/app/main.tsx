import '@atlaskit/css-reset';
import { view } from '@forge/bridge';
import { createRoot } from 'react-dom/client';
import { installChartPalette } from '../components/chartTokens';
import { App } from './App';
import { dependencies } from './dependencies';
import { prefetchEntry } from './prefetchEntry';

const render = (): void => {
  const container = document.getElementById('root');

  if (!container) {
    throw new Error('Missing #root element');
  }

  // No <StrictMode>: its double effect run in dev detaches the @atlaskit/portal
  // container, so modals render outside the document and look invisible.
  createRoot(container).render(<App {...dependencies} />);
};

// Ask for the user and the screen's data now, not after the theme and the first render.
prefetchEntry();
installChartPalette();

// Forge Custom UI does not inherit Jira's theme automatically. Apply it before
// mounting so ADS tokens resolve against the host product (including dark mode).
// The catch keeps local Vite development outside the Forge iframe working.
void view.theme
  .enable()
  .catch(() => undefined)
  .finally(render);
