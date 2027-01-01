// Japanese and Chinese keyboards fire input events while a word is still being built.
<input
  value={query}
  onChange={(e) => {
    if (e.nativeEvent.isComposing) return;
    setQuery(e.target.value);
  }}
  onCompositionEnd={(e) => setQuery(e.currentTarget.value)}
/>
