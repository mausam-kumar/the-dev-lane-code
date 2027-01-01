import {createRoot} from 'react-dom/client';
import {Profiler} from 'react';
import {lab, committed} from './lab.js';
import {BUILDS} from './builds.jsx';
import './styles.css';

const v = new URLSearchParams(location.search).get('v') || 'slow';
const products = await (await fetch('products.json')).json();
const Build = BUILDS[v];
lab.v = v;
document.body.insertAdjacentHTML('afterbegin', `<header><b>Shop</b><span>build: ${v} · React</span></header>`);
// lab only: React calls onRender after every commit, so we know when new results are in the page
createRoot(document.getElementById('root')).render(<Profiler id="search" onRender={committed}><Build products={products} /></Profiler>);
requestAnimationFrame(() => { lab.ready = true; });
