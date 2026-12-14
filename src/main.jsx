import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { InstitutionProvider } from './context/InstitutionContext';
import { LightboxProvider } from './context/LightboxContext';
import './styles/global.css';
import './styles/motion.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <InstitutionProvider>
          <LightboxProvider>
            <App />
          </LightboxProvider>
        </InstitutionProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
