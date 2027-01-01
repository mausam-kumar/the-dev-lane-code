import {renderToString} from 'react-dom/server';
import {App} from './App.jsx';

// runs on the server for every request: the same App, turned into an HTML string
export function render(product) {
  return renderToString(<App initialProduct={product} />);
}
