import type { Config } from 'tailwindcss'

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cool slate base — an ops board at night, not pure black
        bg:       '#0a0e15',
        surface:  '#0f141e',
        card:     '#131a26',
        elevated: '#1a2333',
        border:   '#212c3d',
        'border-hi': '#324056',
        // Signal gold — the console attention lamp (brand accent)
        signal: {
          DEFAULT: '#f6b23d',
          light:   '#ffce7a',
          deep:    '#c8871f',
          dim:     '#3a2a0e',
        },
        // Health triad
        green: {
          DEFAULT: '#34d399',
          light:   '#6ee7b7',
          dim:     '#0c3a2c',
        },
        amber: {
          DEFAULT: '#ff9a3d',
          light:   '#ffbb73',
          dim:     '#3d2510',
        },
        red: {
          DEFAULT: '#f2555f',
          light:   '#f98b92',
          dim:     '#3f1219',
        },
        // Kept for charts / secondary encoding
        cyan: {
          DEFAULT: '#38bdf8',
          light:   '#7dd3fc',
          dim:     '#0c3550',
        },
        slate: {
          50:  '#f6f8fb',
          100: '#e9eef5',
          200: '#cdd7e5',
          300: '#a7b4c8',
          400: '#7d8ba3',
          500: '#5c6b82',
          600: '#455065',
          700: '#313a4d',
          800: '#1f2634',
          900: '#131a26',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans:    ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow:        '0 0 24px rgba(246,178,61,0.28)',
        'glow-green':'0 0 20px rgba(52,211,153,0.30)',
        'glow-amber':'0 0 20px rgba(255,154,61,0.30)',
        'glow-red':  '0 0 20px rgba(242,85,95,0.30)',
        card:        '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.8)',
        led:         '0 0 8px 0 currentColor',
      },
      backgroundImage: {
        'gradient-signal': 'linear-gradient(135deg, #ffce7a 0%, #f6b23d 55%, #c8871f 100%)',
        'gradient-panel':  'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%)',
        'hero-scan':       'repeating-linear-gradient(90deg, rgba(246,178,61,0.05) 0 2px, transparent 2px 5px)',
        'grid':            'linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid': '30px 30px',
      },
      animation: {
        'fade-in':   'fadeIn 0.4s ease-out both',
        'slide-up':  'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) both',
        'pulse-led': 'pulseLed 2.2s ease-in-out infinite',
        'blink':     'blink 1.4s step-end infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseLed:{ '0%,100%': { opacity: '1' }, '50%': { opacity: '0.35' } },
        blink:   { '0%,100%': { opacity: '1' }, '50%': { opacity: '0' } },
      },
    },
  },
  plugins: [],
} satisfies Config
