import React from 'react';
import {createRoot} from 'react-dom/client';
import SpeechApp from './SpeechApp.jsx';
import BackendGate from '../backend/BackendGate.jsx';

createRoot(document.getElementById('root')).render(<BackendGate><SpeechApp embedded/></BackendGate>);
