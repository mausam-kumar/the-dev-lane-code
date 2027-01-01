import {useEffect, useState} from 'react';

const label = (n) => (n ? `In cart: ${n}` : 'Add to cart');

// 1. the plain button: it needs React's onClick, so before hydration a click does nothing
function ClickButton({start}) {
  const [inCart, setInCart] = useState(start);
  return <button className="buy" onClick={() => setInCart(inCart + 1)}>{label(inCart)}</button>;
}

// 2. disabled until React has hydrated it, so the user can see that it is not ready yet
function DisabledUntilReady({start}) {
  const [inCart, setInCart] = useState(start);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []); // effects run only in the browser, after hydration
  return (
    <button className="buy" disabled={!ready} onClick={() => setInCart(inCart + 1)}>
      {ready ? label(inCart) : 'Loading…'}
    </button>
  );
}

// 3. a real HTML form: before hydration the browser posts it to the server, after hydration React handles it
function FormButton({start, productId}) {
  const [inCart, setInCart] = useState(start);
  function onSubmit(e) {
    e.preventDefault();
    fetch('/cart', {method: 'POST', body: new URLSearchParams({id: productId})});
    setInCart(inCart + 1);
  }
  return (
    <form method="post" action="/cart" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={productId} />
      <button className="buy">{label(inCart)}</button>
    </form>
  );
}

export function AddToCart({product}) {
  const start = product.inCart ?? 0;
  if (product.cart === 'disabled') return <DisabledUntilReady start={start} />;
  if (product.cart === 'form') return <FormButton start={start} productId={product.id} />;
  return <ClickButton start={start} />;
}
