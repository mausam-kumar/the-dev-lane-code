import {useEffect} from 'react';
import {AddToCart} from './AddToCart.jsx';

export function ProductPage({product}) {
  // a mark on the Timings track: the page is on screen AND the button works
  useEffect(() => performance.mark('product-ready'), []);

  return (
    <main className="page">
      <Header />
      <div className="product">
        <img className="photo" src={product.image} width="640" height="480" alt={product.name} />
        <section className="info">
          <h1>{product.name}</h1>
          <p className="price">₹{product.price.toLocaleString('en-IN')}</p>
          {product.showTime && <p className="checked">Price checked at {new Date().toLocaleTimeString('en-IN')}</p>}
          {product.checkedAt && <p className="checked">Price checked at {product.checkedAt}</p>}
          <p className="about">{product.about}</p>
          <AddToCart product={product} />
        </section>
      </div>
      <Reviews reviews={product.reviews} />
    </main>
  );
}

function Header() {
  return <header className="bar"><b>Shop</b><span>Shoes · Sports · Bags</span></header>;
}

function Reviews({reviews}) {
  return (
    <section className="reviews">
      <h2>{reviews.length} reviews</h2>
      {reviews.map((r) => (
        <article key={r.id}>
          <b>{r.who}</b> <span>{'★'.repeat(r.stars)}</span>
          <p>{r.text}</p>
        </article>
      ))}
    </section>
  );
}

export function Skeleton() {
  return (
    <main className="page">
      <Header />
      <div className="product">
        <div className="photo grey" />
        <section className="info"><div className="line w60" /><div className="line w30" /><div className="line w80" /></section>
      </div>
    </main>
  );
}
