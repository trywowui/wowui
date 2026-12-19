// Sandboxed previews (iframe without allow-same-origin) throw on any storage access; the site's
// own scripts use it, so a page-lifetime in-memory stand-in replaces it there. Real browsers are untouched.
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => {
      data.clear();
    },
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  try {
    if (window[name].length < 0) throw new Error('unreachable');
  } catch {
    Object.defineProperty(window, name, { value: memoryStorage(), configurable: true });
  }
}
