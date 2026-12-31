// React: the letter first, the list later
const SearchResults = memo(function SearchResults({ query }) {
  return <ProductList query={query} />;
});

function SearchBox() {
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <SearchResults query={deferredText} />
    </>
  );
}
