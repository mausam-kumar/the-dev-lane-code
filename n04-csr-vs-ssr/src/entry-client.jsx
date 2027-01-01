import {createRoot} from 'react-dom/client';
import {App} from './App.jsx';
import './styles.css';
import './rest-of-app.js'; // stand-in for the rest of a real app: about 470 KB compressed

// CSR: the HTML has an empty <div id="root">, so React builds the whole page here
createRoot(document.getElementById('root')).render(<App />);
