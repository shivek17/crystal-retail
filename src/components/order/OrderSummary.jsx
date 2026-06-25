import { formatINR } from '../../utils/currency';

import { useState } from 'react';

const INPUT = 'w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 outline-none focus:border-blue-400 transition-colors';
const ROW = 'flex justify-between items-center text-sm';

export function OrderSummary({
  items,
  subtotal,
  orderDiscount,
  orderDiscountAmount,
  grandTotal,
  baseAmount,
  taxAmount,
  payment,
  transportAmount,
  installationAmount,
  finalTotal,
  advancePaid,
  balanceAmount,
  onDiscountChange,
  onPaymentChange,
  onSubmit,
  onReset,
  submitting,
}) {
  const unitCount = items.reduce((sum, i) => sum + i.qty, 0);
  const hasItems = items.length > 0;
  const showRef = payment.advanceMode === 'Cheque' || payment.advanceMode === 'UPI' || payment.advanceMode === 'NEFT';

  const [advanceError, setAdvanceError] = useState('');
  const [refError,     setRefError]     = useState('');

  const refLabel = payment.advanceMode === 'Cheque' ? 'Cheque Number'
    : payment.advanceMode === 'UPI'  ? 'UPI Transaction ID'
    : 'UTR / Reference No.';

  const refPlaceholder = payment.advanceMode === 'Cheque' ? 'Enter cheque number'
    : payment.advanceMode === 'UPI'  ? 'Enter UPI transaction ID'
    : 'Enter UTR / reference no.';

  function handleSubmit() {
    const advance = parseFloat(payment.advanceAmount) || 0;
    if (showRef && advance > 0 && !payment.advanceRef.trim()) {
      setRefError(`${refLabel} is required for ${payment.advanceMode} payment`);
      return;
    }
    setRefError('');
    onSubmit();
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
      <h2 className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">
        Order Summary
      </h2>

      {/* Items count */}
      <div className={`${ROW} pb-3 border-b border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-400`}>
        <span>{items.length} item{items.length !== 1 ? 's' : ''} ({unitCount} unit{unitCount !== 1 ? 's' : ''})</span>
        <span className="font-medium">{formatINR(subtotal)}</span>
      </div>

      {/* Order-level discount */}
      {/* <div className="py-3 border-b border-slate-100 dark:border-slate-700">
        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Order Discount</label>
        <div className="flex gap-2">
          <input
            type="number"
            value={orderDiscount.value}
            onChange={(e) => onDiscountChange({ ...orderDiscount, value: e.target.value })}
            placeholder="0"
            min="0"
            className={`${INPUT} text-center flex-1`}
          />
          <select
            value={orderDiscount.type}
            onChange={(e) => onDiscountChange({ ...orderDiscount, type: e.target.value })}
            className="border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 cursor-pointer"
          >
            <option value="percent">%</option>
            <option value="flat">&#8377; Flat</option>
          </select>
        </div>
        {orderDiscountAmount > 0 && (
          <p className="text-xs text-green-600 dark:text-green-400 mt-1.5 font-medium">
            Saving {formatINR(orderDiscountAmount)} on items
          </p>
        )}
      </div> */}

      {/* Additional charges */}
      <div className="py-3 border-b border-slate-100 dark:border-slate-700 space-y-2">
        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Additional Charges</label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-slate-400 dark:text-slate-500 mb-1">Transport (&#8377;)</label>
            <input
              type="number"
              value={payment.transportCharges}
              onChange={(e) => onPaymentChange('transportCharges', e.target.value)}
              placeholder="0"
              min="0"
              className={`${INPUT} text-center`}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 dark:text-slate-500 mb-1">Installation (&#8377;)</label>
            <input
              type="number"
              value={payment.installationCharges}
              onChange={(e) => onPaymentChange('installationCharges', e.target.value)}
              placeholder="0"
              min="0"
              className={`${INPUT} text-center`}
            />
          </div>
        </div>
      </div>

      {/* Advance payment */}
      <div className="py-3 border-b border-slate-100 dark:border-slate-700 space-y-2">
        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Advance Payment</label>
        <div className="flex gap-2">
          <input
            type="number"
            value={payment.advanceAmount}
            onChange={(e) => {
              onPaymentChange('advanceAmount', e.target.value);
              const val = parseFloat(e.target.value) || 0;
              setAdvanceError(val > finalTotal ? 'Advance cannot exceed the total amount' : '');
            }}
            placeholder="Amount"
            min="0"
            className={`${INPUT} flex-1 text-center ${advanceError ? 'border-red-400 focus:border-red-400' : ''}`}
          />
          <select
            value={payment.advanceMode}
            onChange={(e) => { onPaymentChange('advanceMode', e.target.value); setRefError(''); }}
            className="border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-2 text-sm outline-none focus:border-blue-400 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 cursor-pointer"
          >
            <option>Cash</option>
            <option>Cheque</option>
            <option>UPI</option>
            <option>NEFT</option>
          </select>
        </div>
        {advanceError && <p className="mt-1 text-xs text-red-500">{advanceError}</p>}
        {showRef && (
          <div>
            <label className="block text-xs text-slate-400 dark:text-slate-500 mb-1">
              {refLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={payment.advanceRef}
              onChange={(e) => { onPaymentChange('advanceRef', e.target.value); if (e.target.value.trim()) setRefError(''); }}
              placeholder={refPlaceholder}
              className={`${INPUT} ${refError ? 'border-red-400 focus:border-red-400' : ''}`}
            />
            {refError && <p className="mt-1 text-xs text-red-500">{refError}</p>}
          </div>
        )}
      </div>

      {/* Totals breakdown */}
      <div className="py-3 space-y-1.5">
        <div className={`${ROW} text-slate-500 dark:text-slate-400`}>
          <span>Base Amount</span>
          <span>{formatINR(baseAmount)}</span>
        </div>
        <div className={`${ROW} text-slate-400 dark:text-slate-500 text-xs`}>
          <span>GST 18% (CGST 9% + SGST 9%)</span>
          <span>+{formatINR(taxAmount)}</span>
        </div>
        {transportAmount > 0 && (
          <div className={`${ROW} text-slate-500 dark:text-slate-400`}>
            <span>Transport</span>
            <span>+{formatINR(transportAmount)}</span>
          </div>
        )}
        {installationAmount > 0 && (
          <div className={`${ROW} text-slate-500 dark:text-slate-400`}>
            <span>Installation</span>
            <span>+{formatINR(installationAmount)}</span>
          </div>
        )}
        <div className={`${ROW} font-semibold text-slate-700 dark:text-slate-200 pt-1.5 border-t border-slate-100 dark:border-slate-700`}>
          <span>Total (incl. GST)</span>
          <span>{formatINR(finalTotal)}</span>
        </div>
        {advancePaid > 0 && (
          <div className={`${ROW} text-green-600 dark:text-green-400`}>
            <span>Less Advance ({payment.advanceMode})</span>
            <span>&minus;{formatINR(advancePaid)}</span>
          </div>
        )}
        <div className={`${ROW} text-base font-bold pt-1.5 border-t-2 border-slate-200 dark:border-slate-600 ${balanceAmount > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-green-600 dark:text-green-400'}`}>
          <span>Balance Due</span>
          <span>{formatINR(balanceAmount)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-1">
        <button
          onClick={handleSubmit}
          disabled={!hasItems || submitting}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer"
        >
        {submitting ? 'Placing Order…' : hasItems ? `Place Order · ${formatINR(finalTotal)}` : 'Add items to place order'}
        </button>
        {hasItems && (
          <button
            onClick={onReset}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm transition-colors cursor-pointer"
          >
            Clear Order
          </button>
        )}
      </div>
    </div>
  );
}