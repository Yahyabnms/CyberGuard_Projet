export type AppTheme = "light" | "dark";
export type ThemeChangeListener = (theme: AppTheme) => void;

export interface AppThemeProvider {
  getTheme(): AppTheme;
  setTheme(theme: AppTheme): void;
  subscribe(listener: ThemeChangeListener): () => void;
}

class TemporaryThemeProvider implements AppThemeProvider {
  private theme: AppTheme = "light";
  private listeners = new Set<ThemeChangeListener>();

  getTheme() {
    return this.theme;
  }

  setTheme(theme: AppTheme) {
    this.theme = theme;
    this.listeners.forEach((listener) => listener(theme));
  }

  subscribe(listener: ThemeChangeListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const appThemeProvider: AppThemeProvider =
  new TemporaryThemeProvider();
