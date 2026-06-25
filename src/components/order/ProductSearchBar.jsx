import { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';
import { api, toProduct, getItemImageUrl } from '../../services/api';

function ProductThumb({ imagePath, name }) {
  const [broken, setBroken] = useState(false);
  const url = getItemImageUrl(imagePath);
  if (!url || broken) {
    return (
      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase">
        {name?.[0] ?? '?'}
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={name}
      onError={() => setBroken(true)}
      className="w-9 h-9 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-700"
    />
  );
}

const CameraScanner = lazy(() =>
  import('./CameraScanner').then((m) => ({ default: m.CameraScanner }))
);

export function ProductSearchBar({ onAddItem }) {
  const [mode,        setMode]        = useState('scanner');
  const [cameraOpen,  setCameraOpen]  = useState(false);
  const [scanInput,   setScanInput]   = useState('');
  const [feedback,    setFeedback]    = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [results,     setResults]     = useState([]);
  const [searching,   setSearching]   = useState(false);
  const [dropdownOpen,setDropdownOpen]= useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const scanRef    = useRef(null);
  const searchRef  = useRef(null);
  const abortRef   = useRef(null);   // cancel stale search requests

  useEffect(() => {
    if (mode === 'scanner' && !cameraOpen) scanRef.current?.focus();
    else if (mode === 'search') searchRef.current?.focus();
  }, [mode, cameraOpen]);

  // Cleanup abort controller on unmount
  useEffect(() => () => abortRef.current?.abort(), []);

  const showFeedback = useCallback((product, rawCode) => {
    if (product) {
      onAddItem(product);
      setFeedback({ type: 'found', product });
    } else {
      setFeedback({ type: 'notfound', code: rawCode });
    }
    setTimeout(() => { setFeedback(null); scanRef.current?.focus(); }, 3000);
  }, [onAddItem]);

  // ── Scanner: search API with the scanned code ──────────────────────────────
  async function scanLookup(code) {
    try {
      let product = null;

      // e.g  Parse "Item ID:32012 Item Name: CS-162 (162.5 HDS)"
      const idMatch = code.match(/Item\s*ID\s*:\s*(\d+)/i)
             ?? (code.match(/^\d+$/) ? [null, code] : null);

      if (idMatch) {
        // Direct lookup by ID — instant from cache, no filtering
        const data = await api.getItemById(idMatch[1]);
        product = data.item ? toProduct(data.item) : null;
      } else {
        // Fallback: use full code as search term
        const data = await api.searchItems(code);
        const products = (data.items ?? data ?? []).map(toProduct);
        product = products[0] ?? null;
      }

      showFeedback(product, code);
    } catch {
      showFeedback(null, code);
    }
  }

  const handleKeyboardScan = (e) => {
    if (e.key !== 'Enter') return;
    const code = scanInput.trim();
    if (!code) return;
    setScanInput('');
    scanLookup(code);
  };

  const handleCameraScan = (code) => {
    setCameraOpen(false);
    scanLookup(code);
  };

  // ── Search mode: debounced API search with AbortController ────────────────
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setActiveIndex(-1);

    // Cancel the previous in-flight request
    abortRef.current?.abort();

    if (val.length < 2) {
      setResults([]);
      setDropdownOpen(false);
      return;
    }

    setDropdownOpen(true);
    setSearching(true);

    const controller = new AbortController();
    abortRef.current = controller;

    // 300ms debounce — waits for user to stop typing before calling API
    const timer = setTimeout(async () => {
      try {
        const data = await api.searchItems(val, controller.signal);
        setResults((data.items ?? data ?? []).map(toProduct));
      } catch (err) {
        if (err.name !== 'AbortError') setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    // If the component unmounts or a new request fires, cancel the timer too
    controller.signal.addEventListener('abort', () => clearTimeout(timer));
  };

  const handleSearchKey = (e) => {
    if (!dropdownOpen || results.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter')     { e.preventDefault(); if (activeIndex >= 0) selectProduct(results[activeIndex]); }
    else if (e.key === 'Escape')    { setDropdownOpen(false); setActiveIndex(-1); }
  };

  const selectProduct = (product) => {
    onAddItem(product);
    setSearchQuery('');
    setResults([]);
    setDropdownOpen(false);
    setActiveIndex(-1);
    searchRef.current?.focus();
  };

  const isIdle = !scanInput && !feedback;

  return (
    <>
      {cameraOpen && (
        <Suspense fallback={null}>
          <CameraScanner onScan={handleCameraScan} onClose={() => setCameraOpen(false)} />
        </Suspense>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Add Products</h2>
          <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-600 text-xs font-medium">
            {['scanner', 'search'].map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`px-3 py-1.5 capitalize transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-600'
                } ${m === 'search' ? 'border-l border-slate-200 dark:border-slate-600' : ''}`}>
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* ── Scanner mode ── */}
        {mode === 'scanner' && (
          <div className="space-y-3">
            <div
              className={`relative rounded-xl border-2 transition-all duration-200 cursor-text ${
                feedback?.type === 'found'    ? 'border-green-500 bg-green-50 dark:bg-green-900/20' :
                feedback?.type === 'notfound' ? 'border-red-400 bg-red-50 dark:bg-red-900/20'    :
                scanInput.length > 0          ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'  :
                'border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 hover:border-slate-400 dark:hover:border-slate-500'
              }`}
              onClick={() => scanRef.current?.focus()}
            >
              <input ref={scanRef} type="text" value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={handleKeyboardScan}
                className="w-full px-4 py-5 bg-transparent text-base outline-none text-slate-700 dark:text-slate-200 caret-blue-500"
                autoComplete="off" aria-label="Scan input" />
              {isIdle && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none gap-1.5">
                  <svg className="w-7 h-7 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M12 4H7a3 3 0 00-3 3v5M12 4h5a3 3 0 013 3v5M12 4v4M3 16v1a3 3 0 003 3h5M21 16v1a3 3 0 01-3 3h-5M3 12h4M17 12h4M12 20v-4" />
                  </svg>
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Ready to scan</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Use physical scanner or open camera below</p>
                </div>
              )}
            </div>

            {feedback?.type === 'found' && (
              <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl px-4 py-3">
                <div className="w-9 h-9 rounded-full bg-green-500 text-white flex items-center justify-center font-bold shrink-0">✓</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-green-800 dark:text-green-300 truncate">{feedback.product.name}</p>
                  <p className="text-xs text-green-600 dark:text-green-400">₹{feedback.product.price.toLocaleString('en-IN')} — Added to order</p>
                </div>
              </div>
            )}
            {feedback?.type === 'notfound' && (
              <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
                <div className="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center font-bold shrink-0">✗</div>
                <div>
                  <p className="text-sm font-semibold text-red-800 dark:text-red-300">Product not found</p>
                  <p className="text-xs text-red-600 dark:text-red-400">Scanned: <span className="font-mono">{feedback.code}</span></p>
                </div>
              </div>
            )}

            <div className="relative flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">or scan with camera</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
            <button onClick={() => setCameraOpen(true)}
              className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-medium transition-all cursor-pointer group">
              <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Open Camera Scanner
            </button>
          </div>
        )}

        {/* ── Search mode ── */}
        {mode === 'search' && (
          <div className="relative">
            <input ref={searchRef} type="text" value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={handleSearchKey}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder="Type product name, SKU or barcode…"
              className="w-full px-4 py-3 rounded-lg border-2 border-slate-300 dark:border-slate-600 focus:border-blue-500 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-base outline-none transition-colors" />

            {searching && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {dropdownOpen && results.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden max-h-72 overflow-y-auto">
                {results.map((product, idx) => (
                  <button key={product.id} onMouseDown={() => selectProduct(product)}
                    className={`w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                      activeIndex === idx ? 'bg-blue-50 dark:bg-blue-900/30' : 'hover:bg-slate-50 dark:hover:bg-slate-700'
                    } ${idx !== 0 ? 'border-t border-slate-100 dark:border-slate-700' : ''}`}>
                    <ProductThumb imagePath={product.ItemImage} name={product.name} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{product.name}</p>
                      {product.itemAlias && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">{product.itemAlias}</p>}
                    </div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                      ₹{product.price.toLocaleString('en-IN')}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {dropdownOpen && !searching && searchQuery.length >= 2 && results.length === 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl px-4 py-4 text-sm text-slate-500 dark:text-slate-400 text-center">
                No products found for &quot;{searchQuery}&quot;
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}