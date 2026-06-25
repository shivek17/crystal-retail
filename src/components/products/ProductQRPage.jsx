import { QRCodeSVG } from 'qrcode.react';
import { PRODUCTS } from '../../data/mockProducts';
import { formatINR } from '../../utils/currency';

export function ProductQRPage() {
  return (
    <>
      {/* Screen-only header */}
      <header className="print:hidden bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">Product QR Codes</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Print and stick these on products — scan with camera to add during order creation
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
        >
          Print All QR Codes
        </button>
      </header>

      {/* Info banner (screen only) */}
      <div className="print:hidden max-w-5xl mx-auto mt-5 px-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl px-4 py-3 text-sm text-blue-700 dark:text-blue-300">
          <strong>How to use:</strong> Each QR code contains the Product ID (e.g.{' '}
          <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded font-mono text-xs">P001</code>).
          Print this page, cut each label, and stick it on the product.
          When creating an order, click <strong>Open Camera Scanner</strong> and point it at the
          label — the product is added instantly.
        </div>
      </div>

      {/* QR grid */}
      <div className="max-w-5xl mx-auto px-6 py-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-3 print:px-0 print:py-0 print:max-w-none">
        {PRODUCTS.map((product) => (
          <div
            key={product.id}
            className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 flex flex-col items-center text-center print:rounded-none print:border print:shadow-none print:break-inside-avoid print:bg-white"
          >
            <div className="bg-white p-1 rounded-lg">
              <QRCodeSVG
                value={product.id}
                size={130}
                level="M"
                marginSize={0}
              />
            </div>
            <p className="font-bold text-slate-800 dark:text-white text-sm mt-3 leading-tight">{product.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{product.sku}</p>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-0.5">{formatINR(product.price)}</p>
            <span className="mt-2 inline-block bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-mono px-2 py-0.5 rounded-full">
              {product.id}
            </span>
          </div>
        ))}
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; }
          @page { margin: 8mm; size: A4; }
        }
      `}</style>
    </>
  );
}