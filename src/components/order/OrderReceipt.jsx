import { useState, useEffect } from 'react';
import { api, getItemImageUrl } from '../../services/api';

function ReceiptThumb({ imagePath, name }) {
  const [broken, setBroken] = useState(false);
  const url = getItemImageUrl(imagePath);
  if (!url || broken) return null;
  return (
    <img
      src={url}
      alt={name}
      onError={() => setBroken(true)}
      className="w-10 h-10 object-cover rounded border border-slate-200 shrink-0"
    />
  );
}

function fmt(n) {
  return (n || 0).toLocaleString('en-IN');
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
}

function mapApiToReceipt(o) {
  const details = o.order_details ?? [];

  // Calculate each item's line total AFTER its discount
  const itemSubtotal = details.reduce((s, d) => {
    const price      = parseFloat(d.product_price)   || 0;
    const qty        = parseInt(d.product_quantity)  || 1;
    const discPct    = parseFloat(d.ProductDiscount) || 0;
    const linePrice  = price * qty;
    const discAmount = linePrice * (discPct / 100);
    return s + (linePrice - discAmount);
  }, 0);

  // Order-level discount
  const orderDisc       = parseFloat(o.order_discount) || 0;
  const orderDiscType   = o.order_discount_type ?? 'flat';
  const orderDiscAmount = orderDiscType === 'percent'
    ? itemSubtotal * (orderDisc / 100)
    : Math.min(orderDisc, itemSubtotal);

  // Grand total after order discount
  const grandTotal = itemSubtotal - orderDiscAmount;

  // Prices are GST-inclusive — extract base and GST portion
  const baseAmount  = parseFloat((grandTotal / 1.18).toFixed(2));
  const taxAmount   = parseFloat((grandTotal - grandTotal / 1.18).toFixed(2));

  // Additional charges
  const transportAmount    = parseFloat(o.transport_charges)    || 0;
  const installationAmount = parseFloat(o.installation_charges) || 0;

  // Final total — GST already included in grandTotal
  const finalTotal    = grandTotal + transportAmount + installationAmount;
  const advancePaid   = parseFloat(o.advance_paid) || 0;
  const balanceAmount = finalTotal - advancePaid;

  return {
    orderNumber:    o.CustomerOrderId ?? '',
    date:           o.CreatedTime,
    salesExecutive: o.executive_name  ?? '',
    customer: {
      name:         o.CustomerName         ?? '',
      phone:        o.CustomerLedgerPhone   ?? '',
      altPhone:     o.CustomerLedgerAltPhone ?? '',
      email:        o.CustomerEmail         ?? '',
      gstNo:        o.CustomerGst           ?? '',
      address:      o.CustomerAddress1      ?? '',
      notes:        o.CustomerNarration     ?? '',
      deliveryDate: o.orderDeliveryDate      ?? null,
    },
    items: details.map((d) => {
      const price      = parseFloat(d.product_price)   || 0;
      const qty        = parseInt(d.product_quantity)  || 1;
      const discPct    = parseFloat(d.ProductDiscount) || 0;
      const linePrice  = price * qty;
      const discAmount = linePrice * (discPct / 100);
      return {
        product: {
          id:    String(d.order_details_id ?? d.order_id ?? Math.random()),
          name:  d.product_name  ?? '',
          price,
          image: d.product_image ?? null,
        },
        qty,
        discAmount,
        description: d.ProductDescription ?? '',
        lineTotal: linePrice - discAmount,
      };
    }),
    grandTotal,
    baseAmount,
    orderDiscountAmount: orderDiscAmount,
    taxAmount,
    transportAmount,
    installationAmount,
    finalTotal,
    advancePaid,
    balanceAmount,
    payment: {
      advanceMode: o.advance_mode      ?? 'Cash',
      advanceRef:  o.payment_reference ?? '',
    },
  };
}

// Minimum rows to show in the items table (matches the printed form look)
const MIN_ROWS = 5;

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function OrderReceipt({ orderId, onBack, onNewOrder, isSales }) {
  const [order,        setOrder]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  // Files — fetched independently so the receipt never waits on them
  const [files,        setFiles]        = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [downloading,  setDownloading]  = useState(null); // fileId being downloaded

  useEffect(() => {
    if (!orderId) { setLoading(false); return; }
    setLoading(true);
    api.getOrderById(orderId)
      .then((res) => setOrder(mapApiToReceipt(res)))
      .catch((err) => setError(err.message || 'Failed to load order'))
      .finally(() => setLoading(false));
  }, [orderId]);

  // Fetch files separately — runs after order renders, never blocks the receipt
  useEffect(() => {
    if (!orderId) return;
    setFilesLoading(true);
    api.getOrderFiles(orderId)
      .then(setFiles)
      .catch(() => {})
      .finally(() => setFilesLoading(false));
  }, [orderId]);

  const handleDownload = async (file) => {
    setDownloading(file.id);
    try {
      await api.downloadOrderFile(orderId, file.id, file.file_name);
    } catch {
      // silently ignore — browser will show nothing if download fails
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-slate-500">
        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
          {error || 'Order not found'}
        </p>
        <div className="flex gap-3">
          <button onClick={onBack}
            className="px-5 py-2 border border-slate-300 rounded-lg text-sm cursor-pointer hover:bg-slate-50 transition-colors">
            ← All Orders
          </button>
          {isSales && (
            <button onClick={onNewOrder}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer hover:bg-blue-700 transition-colors">
              New Order
            </button>
          )} 
        </div>
      </div>
    );
  }

  const {
    orderNumber, date, salesExecutive, customer, items,
    grandTotal, baseAmount, taxAmount, payment, transportAmount, installationAmount,
    finalTotal, advancePaid, balanceAmount,
  } = order;

  const qrData   = `${window.location.origin}${window.location.pathname}?order_id=${orderId}`;
  const emptyRows = Math.max(0, MIN_ROWS - items.length - (advancePaid > 0 ? 1 : 0));

  const handlePrint = () => window.print();

  return (
    <>
      {/* ── Screen-only action bar ── */}
      <div className="print:hidden sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-3 flex flex-wrap items-center gap-2 sm:gap-3 shadow-sm">
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          ← All Orders
        </button>
        <button
          onClick={handlePrint}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
        >
          Print Receipt
        </button>

        {isSales && (
          <button
            onClick={onNewOrder}
            className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
          >
            + New Order
          </button>
        )} 
        
        <div className="ml-auto flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{orderNumber}</span>
          <span>{fmtDate(date)}</span>
        </div>
      </div>

      {/* ── Attached files (screen only) ── */}
      {(filesLoading || files.length > 0) && (
        <div className="print:hidden max-w-3xl mx-auto px-4 mb-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
              <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Attached Files</h3>
              {filesLoading && (
                <div className="ml-2 w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              )}
              <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">{files.length} file{files.length !== 1 ? 's' : ''}</span>
            </div>

            {files.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                {files.map((file) => (
                  <li key={file.id} className="flex items-center gap-3 px-5 py-3">
                    {/* Icon — PDF vs image */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      file.file_type === 'pdf'
                        ? 'bg-red-50 dark:bg-red-900/20 text-red-500'
                        : 'bg-blue-50 dark:bg-blue-900/20 text-blue-500'
                    }`}>
                      {file.file_type === 'pdf' ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      )}
                    </div>

                    {/* Name + size */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{file.file_name}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{formatFileSize(file.file_size)}</p>
                    </div>

                    {/* Download button */}
                    <button
                      type="button"
                      onClick={() => handleDownload(file)}
                      disabled={downloading === file.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {downloading === file.id ? (
                        <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      )}
                      {downloading === file.id ? 'Downloading…' : 'Download'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ── Printable receipt ── */}
      <div className="max-w-3xl mx-auto bg-white my-4 print:my-0 shadow-lg print:shadow-none px-8 py-7 print:px-6 print:py-5 text-slate-900">


        {/* Header */}
        <div className="border-b-2 border-slate-800 pb-3 mb-3">
          <div className="text-center text-xl font-bold tracking-widest mb-3">ORDER FORM</div>
          <div className="flex justify-between items-start">
            {/* Company brand */}
            <div>
              <img src="/crystal-furnitech.png" alt="Crystal Furnitech" className="h-20 w-auto object-contain mb-1" />
              <div className="text-xs text-slate-500 mt-1 leading-relaxed">
                HO: Plot No.12, Near Baidyanath Square, Great Nag Road,<br />
                 Nagpur &#8211; 440027<br />
                Works: Village Kadoli, Bhandara Road, Nagpur &#8211; 441202<br />
                GST No.: 27AAICC6954C1ZL &nbsp;|&nbsp; &#9742; 1800120 400888
              </div>
            </div>
            {/* Meta */}
            <table className="text-xs">
              <tbody>
                <tr>
                  <td className="font-semibold pr-2 py-0.5">Date :</td>
                  <td>{fmtDate(date)}</td>
                </tr>
                <tr>
                  <td className="font-semibold pr-2 py-0.5">Sales Executive :</td>
                  <td>{salesExecutive || '—'}</td>
                </tr>
                <tr>
                  <td className="font-semibold pr-2 py-0.5">Est. Delivery :</td>
                  <td>{customer.deliveryDate ? fmtDate(customer.deliveryDate) : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>


        {/* Customer section */}
        <div className="grid grid-cols-2 gap-x-8 text-xs mb-3 pb-3 border-b border-slate-400">
          <div className="space-y-1">
            <div className="flex"><span className="font-semibold w-20 shrink-0">Name</span><span>: {customer.name}</span></div>
            <div className="flex">
              <span className="font-semibold w-20 shrink-0">Mob</span>
              <span>: {customer.phone}</span>
            </div>
            <div className="flex">
              <span className="font-semibold w-20 shrink-0">Address</span>
              <span>: {customer.address || '—'}</span>
            </div>
            <div className="flex"><span className="font-semibold w-20 shrink-0">GST No.</span><span>: {customer.gstNo || '—'}</span></div>
          </div>
          <div className="space-y-1">
            <div className="flex"><span className="font-semibold w-24 shrink-0">Order No.</span><span>: {orderNumber}</span></div>
            <div className="flex"><span className="font-semibold w-24 shrink-0">Alternate Mob.</span><span>: {customer.altPhone || '—'}</span></div>
          </div>
        </div>

        {/* Items table */}
        <table className="w-full text-xs border-collapse mb-0">
          <thead>
            <tr>
              <th className="border border-slate-500 px-2 py-1.5 w-7 text-center bg-slate-50">No</th>
              <th className="border border-slate-500 px-2 py-1.5 w-12 text-center bg-slate-50">Img</th>
              <th className="border border-slate-500 px-2 py-1.5 text-left bg-slate-50">Product</th>
              <th className="border border-slate-500 px-2 py-1.5 w-10 text-center bg-slate-50">Qty.</th>
              <th className="border border-slate-500 px-2 py-1.5 w-20 text-right bg-slate-50">Rate</th>
              <th className="border border-slate-500 px-2 py-1.5 w-20 text-right bg-slate-50">Discount</th>
              <th className="border border-slate-500 px-2 py-1.5 w-24 text-right bg-slate-50">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.product.id}>
                <td className="border border-slate-400 px-2 py-2 text-center">{idx + 1}</td>
                <td className="border border-slate-400 px-1 py-1 text-center">
                  <div className="flex items-center justify-center">
                    <ReceiptThumb imagePath={item.product.image} name={item.product.name} />
                  </div>
                </td>
                <td className="border border-slate-400 px-2 py-2">
                  {item.product.name}
                  {item.description && (
                    <div className="text-slate-500 text-[10px] mt-0.5">{item.description}</div>
                  )}
                </td>
                <td className="border border-slate-400 px-2 py-2 text-center">{item.qty}</td>
                <td className="border border-slate-400 px-2 py-2 text-right">{fmt(item.product.price)}</td>
                <td className="border border-slate-400 px-2 py-2 text-right">
                  {item.discAmount > 0 ? fmt(item.discAmount) : '—'}
                </td>
                <td className="border border-slate-400 px-2 py-2 text-right">{fmt(item.lineTotal)}</td>
              </tr>
            ))}

            {/* Advance payment reference row */}
            {advancePaid > 0 && (
              <tr>
                <td className="border border-slate-400 px-2 py-2 text-center text-slate-400">—</td>
                <td colSpan={6} className="border border-slate-400 px-2 py-2 text-slate-600 italic">
                  By {payment.advanceMode}
                  {payment.advanceRef ? ` No. ${payment.advanceRef}` : ''} &nbsp; Dt. {fmtDate(date)}
                </td>
              </tr>
            )}

            {/* Empty rows to fill the table */}
            {Array.from({ length: emptyRows }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td className="border border-slate-400 px-2 py-3">&nbsp;</td>
                <td className="border border-slate-400 px-2 py-3" />
                <td className="border border-slate-400 px-2 py-3" />
                <td className="border border-slate-400 px-2 py-3" />
                <td className="border border-slate-400 px-2 py-3" />
                <td className="border border-slate-400 px-2 py-3" />
                <td className="border border-slate-400 px-2 py-3" />
              </tr>
            ))}
          </tbody>
        </table>

        {/* Bottom: instructions + totals */}
        <div className="grid grid-cols-2 gap-5 mt-3 text-xs">
          {/* Instructions + terms */}
          <div>
            {customer.notes && (
              <div className="mb-2">
                <span className="font-semibold">INSTRUCTIONS: </span>
                <span className="text-slate-700">{customer.notes}</span>
              </div>
            )}
            <div className="text-slate-500 space-y-0.5 leading-relaxed">
              <p>&#8226; GST: 18% inclusive in all prices.</p>
              <p>&#8226; Transportation: 5% extra; variable charges based on distance.</p>
              <p>&#8226; Payment: 50% advance, 50% before dispatch.</p>
              <p>&#8226; Installation: Extra charges applicable.</p>
              <p>&#8226; Cancellation: No cancellation after order finalization.</p>
              <p>&#8226; Returns: No returns post-shipping.</p>
              <p>&#8226; Fitting is expected 1&#8211;2 days after product dispatch.</p>
            </div>
          </div>

          {/* Totals table */}
          <div>
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr>
                  <td className="border border-slate-400 px-2 py-1.5">Base Amount (ex-GST)</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right font-medium">{fmt(baseAmount)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 px-2 py-1.5">GST 18% (CGST 9% + SGST 9%)</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right">
                    {fmt(taxAmount)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 px-2 py-1.5">Transporting payable</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right">
                    {transportAmount > 0 ? fmt(transportAmount) : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 px-2 py-1.5">Installation payable</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right">
                    {installationAmount > 0 ? fmt(installationAmount) : '—'}
                  </td>
                </tr>
                <tr className="font-semibold bg-slate-50">
                  <td className="border border-slate-400 px-2 py-1.5">Total (incl. GST)</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right">{fmt(finalTotal)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 px-2 py-1.5">
                    Less Advance
                    {advancePaid > 0 && <span className="text-slate-500"> ({payment.advanceMode})</span>}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right">
                    {advancePaid > 0 ? fmt(advancePaid) : '—'}
                  </td>
                </tr>
                <tr className="font-bold text-sm">
                  <td className="border-2 border-slate-600 px-2 py-2 bg-slate-50">Balance Amount</td>
                  <td className="border-2 border-slate-600 px-2 py-2 text-right bg-slate-50">{fmt(balanceAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Signatures */}
        <div className="mt-6 pt-4 border-t border-slate-400 text-xs">
          <div className="flex justify-between items-end mb-5">
            {/* Left — Client */}
            <div className="text-center w-36">
              <div className="h-12 border-b border-slate-400 mb-1.5" />
              <div className="font-semibold">Client Signature</div><br></br>
            </div>
            {/* Right — Authorized */}
            <div className="text-center w-36">
              <div className="h-12 border-b border-slate-400 mb-1.5" />
              <div className="font-semibold">Authorised Stamp &amp; Signature</div>
            </div>
          </div>
          {/* Bottom center — Thank you */}
          <div className="text-center">
            <div>For Queries:</div>
            <div className="font-semibold text-slate-700"> 9922404258 / 9922919053</div>
            <div className="text-slate-500 mt-0.5">Thank You for Being a Valued Customer.</div>
          </div>
        </div>

      </div>

      {/* Print CSS */}
      <style>{`
          @media print {
            .min-h-screen,
  .h-screen {
    min-height: auto !important;
    height: auto !important;
  }
}
            body { background: white !important; }
            @page { margin: 6mm; size: A4 portrait; }
            .print-area {
              font-size: 9.5px !important;
              line-height: 1.3 !important;
            }
            .print-area th,
            .print-area td { padding: 2px 6px !important; }
            .print-area .sig-gap { height: 28px !important; }
          }
      `}</style>
    </>
  );
}
