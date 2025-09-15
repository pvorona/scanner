const { createGlobPatternsForDependencies } = require('@nx/react/tailwind');
const { join } = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    join(
      __dirname,
      '{src,pages,components,app}/**/*!(*.stories|*.spec).{ts,tsx,html}'
    ),
    ...createGlobPatternsForDependencies(__dirname),
  ],
  theme: {
    extend: {
      keyframes: {
        'price-increased': {
          '0%': { backgroundColor: 'green' },
          '100%': { backgroundColor: 'transparent' },
        },
        'price-decreased': {
          '0%': { backgroundColor: 'red' },
          '100%': { backgroundColor: 'transparent' },
        },
      },
      animation: {
        'price-decreased': 'price-decreased 0.5s ease-in-out',
        'price-increased': 'price-increased 0.5s ease-in-out',
      },
    },
  },
  plugins: [],
};
