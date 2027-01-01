import {useState} from 'react';
import {search} from './search.js';
import {Row} from './Row.jsx';

// The slow version: on every key, search all 20,000 names, then show every match.
export function SearchBox({products}) {
  const [query, setQuery] = useState('');
  const results = search(products, query);

  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Count n={results.length} />
      <ul>
        {results.map((item) => <Row key={item.id} item={item} />)}
      </ul>
    </main>
  );
}

export const Count = ({n}) => (
  <p id="count">{n ? `${n.toLocaleString('en-IN')} results` : ''}</p>
);
