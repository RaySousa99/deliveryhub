import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "var(--color-background)",
        surface: "var(--color-surface)",
        foreground: "var(--color-foreground)",
        "muted-foreground": "var(--color-muted-foreground)",
        primary: "var(--color-primary)",
        'primary-foreground': 'var(--color-primary-foreground)',
        secondary: "var(--color-secondary)",
        muted: "var(--color-muted)",
        border: "var(--color-border)",
        "admin-sidebar": "var(--admin-sidebar)",
        "admin-sidebar-foreground": "var(--admin-sidebar-foreground)",
        "admin-sidebar-muted": "var(--admin-sidebar-muted)",
        "admin-primary": "var(--admin-primary)",
        "admin-primary-foreground": "var(--admin-primary-foreground)",
        "admin-background": "var(--admin-background)",
        "admin-surface": "var(--admin-surface)",
        "admin-foreground": "var(--admin-foreground)",
        "admin-muted-foreground": "var(--admin-muted-foreground)",
        "admin-border": "var(--admin-border)",
        "admin-muted": "var(--admin-muted)",
      },
      borderRadius: {
        lg: "1.125rem",
        xl: "1.375rem",
        "2xl": "1.5rem",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
