import '@atlaskit/css-reset';
import { view } from '@forge/bridge';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { dependencies } from './dependencies';

const render = (): void => {
  const container = document.getElementById('root');

  if (!container) {
    throw new Error('Missing #root element');
  }

  // No <StrictMode>: its double effect run in dev detaches the @atlaskit/portal
  // container, so modals render outside the document and look invisible.
  createRoot(container).render(<App {...dependencies} />);
};

// Forge Custom UI does not inherit Jira's theme automatically. Apply it before
// mounting so ADS tokens resolve against the host product (including dark mode).
// The catch keeps local Vite development outside the Forge iframe working.
void view.theme
  .enable()
  .catch(() => undefined)
  .finally(render);
