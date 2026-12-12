import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { restoreSession } from './lib/api';
import { useStore } from './store';
import './styles.css';
import './workspace.css';
import './common-ui.css';
import './login.css';
import './listing-layout.css';
import './theme.css';
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
async function start() {
  // Restore the cart before login writes any persisted state during app/PWA startup.
  await useStore.persist.rehydrate();
  await restoreSession();
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>,
  );
}
start().catch(() => {
  document.getElementById('root')!.textContent =
    'Unable to open local preferences. Please allow browser storage and reload.';
});
