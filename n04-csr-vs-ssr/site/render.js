// The same function builds the product HTML in both versions:
// the server calls it in server-side rendering, the browser calls it in client-side rendering.
export function productHtml(p) {
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  return `
  <div class="photo" aria-hidden="true"><div class="shoe"></div></div>
  <section class="info">
    <h1 elementtiming="title">${p.name}</h1>
    <p class="price">₹${p.price.toLocaleString('en-IN')}</p>
    <p class="rating">${stars(Math.round(p.rating))} ${p.rating}</p>
    <p class="about">${p.about}</p>
    <div class="colours">${p.colours.map((c) => `<span>${c}</span>`).join('')}</div>
    <button id="buy">Add to cart</button>
    <p id="cart" aria-live="polite"></p>
  </section>
  <section class="reviews"><h2>Reviews</h2>${p.reviews.map((r) => `<div class="review"><b>${r.who}</b> ${stars(r.stars)}<p>${r.text}</p></div>`).join('')}</section>`;
}
