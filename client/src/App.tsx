import { useEffect } from 'react';
import './App.css'
import Web3Providers from './wallet/Web3Provider';
import { BrowserRouter } from 'react-router-dom';
import AppRouter from './routes/Router';
import { setupGlobalErrorHandler } from './utils/errorHandler';

function App() {
  useEffect(() => {
    setupGlobalErrorHandler();
  }, []);

  return (
    <Web3Providers>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </Web3Providers>
  );

}

export default App
