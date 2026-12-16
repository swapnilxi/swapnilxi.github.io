tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'body': ['1.0625rem', { lineHeight: '1.65' }],
        'lead': ['1.1875rem', { lineHeight: '1.6' }],
        'label': ['0.8125rem', { lineHeight: '1.4' }],
      },
      colors: {
        brand: {
          50: '#ecfeff',
          100: '#cffafe',
          500: '#22d3ee',
          600: '#06b6d4',
          700: '#0891b2',
        },
      },
      boxShadow: {
        'glow': '0 0 40px rgba(34,211,238,0.35)',
        'soft': '0 4px 24px rgba(0,0,0,0.12)',
      },
    },
  },
};
