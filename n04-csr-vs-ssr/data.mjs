// One made-up product, with 40 made-up reviews (seeded, so it is the same every time).
let s = 11; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const who = ['Asha', 'Ravi', 'Meera', 'Kabir', 'Isha', 'Arjun', 'Neha', 'Vikram', 'Sara', 'Dev', 'Anika', 'Rohan'];
const says = ['Very light, I run 10 km in them every Sunday.', 'Good grip on wet roads, a little tight at first.', 'Nice colour and they came in two days.',
  'Best shoes I have bought this year.', 'Soft inside, my feet did not hurt after a long walk.', 'The size was right, I took my normal size.',
  'Good for the gym and for short runs.', 'The sole is strong, still fine after three months.', 'A bit costly, but worth it.'];
export const product = {
  id: 1,
  name: 'Nova trail running shoes',
  price: 3499,
  image: '/shoe.jpg',
  about: 'Light shoes for running on hills and dirt roads. Soft inside, strong outside.',
  reviews: Array.from({length: 40}, (_, i) => ({id: i + 1, who: pick(who), stars: 3 + Math.floor(rnd() * 3), text: pick(says)})),
};
