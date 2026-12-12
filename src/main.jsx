import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import ChessPlatform from './ChessPlatform.jsx';
import LeftMenuController from './LeftMenuController.jsx';
import FlagPickerOverlay from './FlagPickerOverlay.jsx';
import AnimationController from './AnimationController.jsx';
import ChessHomeDashboard from './ChessHomeDashboard.jsx';
import PlayScreenEnhancer from './PlayScreenEnhancer.jsx';
import StatsHistoryEnhancer from './StatsHistoryEnhancer.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ChessPlatform />
    <LeftMenuController />
    <FlagPickerOverlay />
    <AnimationController />
    <ChessHomeDashboard />
    <PlayScreenEnhancer />
    <StatsHistoryEnhancer />
  </React.StrictMode>
);
