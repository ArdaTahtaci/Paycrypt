/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './src/**/*.{js,ts,jsx,tsx}',
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // Request Network inspired greens with Apple aesthetics
                request: {
                    50: '#f0fdf4',
                    100: '#dcfce7',
                    200: '#bbf7d0',
                    300: '#86efac',
                    400: '#4ade80',
                    500: '#00D4AA', // Request Network Primary Green
                    600: '#00BF9A',
                    700: '#00A085',
                    800: '#047857',
                    900: '#064e3b',
                    950: '#022c22',
                },

                // Apple-inspired grays
                gray: {
                    50: '#fafafa',
                    100: '#f5f5f5',
                    200: '#e5e5e5',
                    300: '#d4d4d4',
                    400: '#a3a3a3',
                    500: '#737373',
                    600: '#525252',
                    700: '#404040',
                    800: '#262626',
                    900: '#171717',
                    950: '#0a0a0a',
                },

                // Web3 accent colors
                crypto: {
                    bitcoin: '#f7931a',
                    ethereum: '#627eea',
                    polygon: '#8247e5',
                    arbitrum: '#2d374b',
                    base: '#0052ff',
                },

                // Status colors
                success: {
                    50: '#f0fdf4',
                    500: '#22c55e',
                    600: '#16a34a',
                    700: '#15803d',
                },
                warning: {
                    50: '#fffbeb',
                    500: '#f59e0b',
                    600: '#d97706',
                },
                error: {
                    50: '#fef2f2',
                    500: '#ef4444',
                    600: '#dc2626',
                },
            },

            fontFamily: {
                // Apple's SF Pro Display inspired
                sans: [
                    'ui-sans-serif',
                    '-apple-system',
                    'BlinkMacSystemFont',
                    'SF Pro Display',
                    'Segoe UI',
                    'Roboto',
                    'Helvetica Neue',
                    'Arial',
                    'sans-serif',
                ],
                mono: [
                    'ui-monospace',
                    'SF Mono',
                    'Monaco',
                    'Cascadia Code',
                    'Roboto Mono',
                    'Courier New',
                    'monospace',
                ],
            },

            spacing: {
                '18': '4.5rem',
                '88': '22rem',
                '128': '32rem',
            },

            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },

            animation: {
                // Apple-style animations
                'fade-in': 'fadeIn 0.5s ease-in-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'slide-down': 'slideDown 0.3s ease-out',
                'scale-in': 'scaleIn 0.2s ease-out',
                'bounce-gentle': 'bounceGentle 0.6s ease-out',
                'pulse-request': 'pulseRequest 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'shimmer': 'shimmer 2s linear infinite',
                'glow': 'glow 2s ease-in-out infinite alternate',
            },

            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(100%)' },
                    '100%': { transform: 'translateY(0)' },
                },
                slideDown: {
                    '0%': { transform: 'translateY(-100%)' },
                    '100%': { transform: 'translateY(0)' },
                },
                scaleIn: {
                    '0%': { transform: 'scale(0.95)', opacity: '0' },
                    '100%': { transform: 'scale(1)', opacity: '1' },
                },
                bounceGentle: {
                    '0%, 20%, 53%, 80%, 100%': { transform: 'translate3d(0,0,0)' },
                    '40%, 43%': { transform: 'translate3d(0,-8px,0)' },
                    '70%': { transform: 'translate3d(0,-4px,0)' },
                    '90%': { transform: 'translate3d(0,-2px,0)' },
                },
                pulseRequest: {
                    '0%, 100%': {
                        boxShadow: '0 0 0 0 rgba(0, 212, 170, 0.7)',
                        backgroundColor: 'rgb(0, 212, 170)',
                    },
                    '70%': {
                        boxShadow: '0 0 0 10px rgba(0, 212, 170, 0)',
                        backgroundColor: 'rgb(0, 191, 154)',
                    },
                },
                shimmer: {
                    '0%': { transform: 'translateX(-100%)' },
                    '100%': { transform: 'translateX(100%)' },
                },
                glow: {
                    '0%': {
                        boxShadow: '0 0 5px rgba(0, 212, 170, 0.2), 0 0 10px rgba(0, 212, 170, 0.2), 0 0 15px rgba(0, 212, 170, 0.2)',
                    },
                    '100%': {
                        boxShadow: '0 0 10px rgba(0, 212, 170, 0.4), 0 0 20px rgba(0, 212, 170, 0.4), 0 0 30px rgba(0, 212, 170, 0.4)',
                    },
                },
            },

            boxShadow: {
                // Apple-style shadows
                'soft': '0 2px 8px rgba(0, 0, 0, 0.04)',
                'medium': '0 4px 12px rgba(0, 0, 0, 0.08)',
                'large': '0 8px 24px rgba(0, 0, 0, 0.12)',
                'xl': '0 12px 32px rgba(0, 0, 0, 0.16)',

                // Request Network themed shadows
                'request': '0 4px 14px 0 rgba(0, 212, 170, 0.15)',
                'request-lg': '0 8px 28px 0 rgba(0, 212, 170, 0.2)',

                // Glass morphism
                'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
            },

            backdropBlur: {
                xs: '2px',
            },

            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'gradient-mesh': 'radial-gradient(at 40% 20%, rgb(120, 119, 198) 0px, transparent 50%), radial-gradient(at 80% 0%, rgb(120, 119, 198) 0px, transparent 50%), radial-gradient(at 0% 50%, rgb(0, 212, 170) 0px, transparent 50%)',
            },
        },
    },
    plugins: [],
} 