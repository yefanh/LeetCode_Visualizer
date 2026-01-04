let pyodidePromise: Promise<any> | null = null;

const PYODIDE_VERSION = 'v0.26.1';
const PYODIDE_BASE_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;

export async function getPyodide(): Promise<any> {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = new Promise((resolve, reject) => {
    const load = () => {
      const loader = (window as any).loadPyodide;
      if (!loader) {
        reject(new Error('Pyodide loader not found'));
        return;
      }
      loader({ indexURL: PYODIDE_BASE_URL })
        .then(resolve)
        .catch(reject);
    };

    if ((window as any).loadPyodide) {
      load();
      return;
    }

    const script = document.createElement('script');
    script.src = `${PYODIDE_BASE_URL}pyodide.js`;
    script.async = true;
    script.onload = load;
    script.onerror = () => reject(new Error('Failed to load pyodide.js'));
    document.body.appendChild(script);
  });

  return pyodidePromise;
}

