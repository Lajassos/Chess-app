import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import ChessPlatform from './ChessPlatform.jsx';
import MobileTopNav from './MobileTopNav.jsx';
import FlagPickerOverlay from './FlagPickerOverlay.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ChessPlatform />
    <MobileTopNav />
    <FlagPickerOverlay />
  </React.StrictMode>
);
