import {memo} from 'react';

// One result row: the name with the matching letters marked, and the price.
export const Row = memo(function Row({item, style}) {
  return (
    <li style={style}>
      <span className="n">{marked(item.name, item.hits)}</span>
      <span className="p">₹{item.price}</span>
    </li>
  );
});

// "Nova phone case" + hits → ["Nova ", <mark>ph</mark>, "one ", ...]
// (plain text between the marked letters)
function marked(name, hits) {
  const out = []; let i = 0;
  while (i < name.length) {
    const on = hits.includes(i); let j = i;
    while (j < name.length && hits.includes(j) === on) j++;
    out.push(on ? <mark key={i}>{name.slice(i, j)}</mark> : name.slice(i, j));
    i = j;
  }
  return out;
}
