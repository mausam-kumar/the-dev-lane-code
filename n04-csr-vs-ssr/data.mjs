// One made-up product, used by both pages. The server takes DATA_MS to "read" it, in both versions.
export const DATA_MS = 300;
export const product = {
  name: 'Nova trail running shoes',
  price: 3499,
  rating: 4.4,
  colours: ['Black', 'Blue', 'Red'],
  about: 'Light shoes for running on hills and dirt roads. Soft inside, strong outside.',
  reviews: [
    {who: 'Asha', stars: 5, text: 'Very light. I run 10 km in them every Sunday.'},
    {who: 'Ravi', stars: 4, text: 'Good grip on wet roads. A little tight at first.'},
    {who: 'Meera', stars: 4, text: 'Nice colour. They came in two days.'},
    {who: 'Kabir', stars: 5, text: 'Best shoes I have bought this year.'},
  ],
};
