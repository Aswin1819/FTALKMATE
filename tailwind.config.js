/**
 * Parley design tokens.
 *
 * The legacy screens were written against violet/purple/pink utility
 * classes. Rather than touching every file, those ramps are re-pointed at
 * the Parley palette here, so every screen picks up the new identity.
 * New code should use the semantic names: ember, saffron, mint, ink, paper.
 */
const ember = {
  50: '#FFF4EF', 100: '#FFE5D9', 200: '#FFC6AE', 300: '#FFA07D', 400: '#FF7A4D',
  500: '#FF5B2E', 600: '#EB4217', 700: '#C23210', 800: '#9A2A13', 900: '#7C2614', 950: '#431007',
};
const saffron = {
  50: '#FFF8EB', 100: '#FFEDC9', 200: '#FFDA8F', 300: '#FFC45A', 400: '#FFB030',
  500: '#FA9A0F', 600: '#DD7708', 700: '#B7550B', 800: '#94420F', 900: '#7A3710', 950: '#461B04',
};
const mint = {
  50: '#EEFBF4', 100: '#D5F6E3', 200: '#AFECCB', 300: '#7ADCAE', 400: '#4BC58E',
  500: '#27AA74', 600: '#1A8A5E', 700: '#166E4E', 800: '#155840', 900: '#134836', 950: '#08281E',
};
const ink = {
  50: '#F4F4F6', 100: '#E4E5E9', 200: '#C9CBD3', 300: '#A2A5B1', 400: '#757987',
  500: '#575B69', 600: '#3F424E', 700: '#2B2D36', 800: '#1B1C23', 900: '#121318', 950: '#0B0C0F',
};

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  prefix: '',
  theme: {
    container: { center: true, padding: '1.5rem', screens: { '2xl': '1280px' } },
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Inter', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        ember, saffron, mint, ink,
        paper: '#F3EEE6',
        // legacy ramps -> Parley palette
        violet: ember,
        purple: saffron,
        pink: ember,
        fuchsia: ember,
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        neon: { blue: '#7AB8FF', purple: ember[500], pink: saffron[400], green: mint[400] },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        'fade-in': { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pulse-glow': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.8' } },
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'float-up': {
          '0%': { opacity: '0', transform: 'translateY(0) scale(0.6)' },
          '15%': { opacity: '1', transform: 'translateY(-20px) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translateY(-160px) scale(1)' },
        },
        wave: { '0%, 100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.5s ease-out forwards',
        'pulse-glow': 'pulse-glow 3s infinite',
        float: 'float 6s ease-in-out infinite',
        'float-up': 'float-up 3.2s ease-out forwards',
        wave: 'wave 1.1s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
