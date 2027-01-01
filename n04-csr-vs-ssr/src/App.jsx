import {useEffect, useState} from 'react';
import {ProductPage, Skeleton} from './ProductPage.jsx';
import {getProduct} from './api.js';

export function App({initialProduct = null}) {
  const [product, setProduct] = useState(initialProduct);

  useEffect(() => {
    if (product) return; // SSR: the server already put the data in the page
    getProduct().then(setProduct); // CSR: ask for the data now
  }, []);

  return product ? <ProductPage product={product} /> : <Skeleton />;
}
