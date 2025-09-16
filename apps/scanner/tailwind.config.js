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
          '0%': { color: '#26a69a' },
          '100%': { color: 'white' },
        },
        'price-decreased': {
          '0%': { color: '#ef5350' },
          '100%': { color: 'white' },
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
