/** @type {import('tailwindcss').Config} */
// CyberShield "Midnight Graphite" design system.
// Dark: bg #171923 · sidebar #1D2230 · card #222633 · text #F5F3EF
//       secondary #A1A1AA · accent #10B981 · border #343A49
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: {
      graphite: { bg: '#171923', sidebar: '#1D2230', card: '#222633', inset: '#1B1F2B', border: '#343A49' },
      ink: '#F5F3EF',
      muted: '#A1A1AA',
      accent: '#10B981',
      paper: { bg: '#F4F2ED', card: '#FFFFFF', sidebar: '#FBFAF6', border: '#E3E0D6', ink: '#1D2230', muted: '#5F6675' },
    },
    fontFamily: { sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'] },
    boxShadow: { card: '0 1px 2px rgba(10,12,20,.18)', pop: '0 12px 32px rgba(10,12,20,.28)' },
    borderRadius: { xl: '0.75rem', '2xl': '1rem' },
  }},
  plugins: []
}
