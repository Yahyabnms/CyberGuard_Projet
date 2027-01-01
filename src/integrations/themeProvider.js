class TemporaryThemeProvider {
  theme = "light";
  listeners = new Set();

  getTheme() {
    return this.theme;
  }

  setTheme(theme) {
    this.theme = theme;
    this.listeners.forEach((listener) => listener(theme));
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const appThemeProvider = new TemporaryThemeProvider();
