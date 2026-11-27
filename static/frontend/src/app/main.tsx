import '@atlaskit/css-reset';
import { view } from '@forge/bridge';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { dependencies } from './dependencies';

const render = (): void => {
  const container = document.getElementById('root');

  if (!container) {
    throw new Error('Missing #root element');
  }

  createRoot(container).render(
    <StrictMode>
      <App api={dependencies.api} />
    </StrictMode>,
  );
};

// Forge Custom UI does not inherit Jira's theme automatically. Apply it before
// mounting so ADS tokens resolve against the host product (including dark mode).
// The catch keeps local Vite development outside the Forge iframe working.
void view.theme
  .enable()
  .catch(() => undefined)
  .finally(render);
