import {hydrateRoot} from 'react-dom/client';
import {App} from './App.jsx';
import './styles.css';
import './rest-of-app.js'; // stand-in for the rest of a real app: about 470 KB compressed

// SSR: the HTML is already full, so React only attaches the event handlers
hydrateRoot(document.getElementById('root'), <App initialProduct={window.__PRODUCT__} />);
