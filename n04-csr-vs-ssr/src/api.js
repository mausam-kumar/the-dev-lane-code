// csr-fast.html starts this request in the HTML, before React loads; the other pages start it here
export const getProduct = () => window.__productRequest ?? fetch('/api/product').then((res) => res.json());
