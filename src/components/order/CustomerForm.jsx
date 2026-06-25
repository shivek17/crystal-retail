import { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';

const INPUT = 'w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:focus:ring-blue-900 transition-colors';
const LABEL = 'block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5';

function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}
const today = new Date().toISOString().split('T')[0];
const QUICK_DAYS = [2, 5, 10, 20];

export function CustomerForm({ customer, onChange, nameError = '', emailError: externalEmailError = '', phoneError: externalPhoneError = '' }) {
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [showExtra,      setShowExtra]      = useState(!!(customer.gstNo || customer.notes));

  // Search state
  const [searchQuery,    setSearchQuery]    = useState('');
  const [searchResults,  setSearchResults]  = useState([]);
  const [searching,      setSearching]      = useState(false);
  const [showDropdown,   setShowDropdown]   = useState(false);
  const [selectedExisting, setSelectedExisting] = useState(false);
  const searchRef = useRef(null);
  const timerRef  = useRef(null);

  // handle errors for required fields and validation
  const [internalPhoneError,    setInternalPhoneError]    = useState('');
  const [altPhoneError,         setAltPhoneError]         = useState('');
  const [gstError,              setGstError]              = useState('');
  const [dateError,             setDateError]             = useState('');
  const [internalEmailError,    setInternalEmailError]    = useState('');

  const phoneError = externalPhoneError || internalPhoneError;

  // Debounced customer search
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSearching(true);
      api.searchCustomers(searchQuery)
        .then((results) => { setSearchResults(results); setShowDropdown(true); setSearching(false); })
        .catch(() => setSearching(false));
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [searchQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowDropdown(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectCustomer = (c) => {
    setSelectedExisting(true);
    setShowDropdown(false);
    setSearchQuery('');
    onChange('name',    c.CustomerName         ?? '');
    onChange('phone',   c.CustomerLedgerMobile  ?? '');
    onChange('email',   c.CustomerEmail         ?? '');
    onChange('gstNo',   c.CustomerGst           ?? '');
    onChange('address', c.CustomerAddress1      ?? '');
  };

  const handleClearSelected = () => {
    setSelectedExisting(false);
    onChange('name',    '');
    onChange('phone',   '');
    onChange('email',   '');
    onChange('gstNo',   '');
    onChange('address', '');
  };

  const quickValues   = QUICK_DAYS.map(addDays);
  const isQuickMatch  = quickValues.includes(customer.deliveryDate);
  const showDateInput = showCustomDate || (!isQuickMatch && !!customer.deliveryDate);

  const deliveryPreview = customer.deliveryDate
    ? new Date(customer.deliveryDate + 'T00:00:00').toLocaleDateString('en-IN', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      })
    : null;

  const handleQuick = (days) => {
    onChange('deliveryDate', addDays(days));
    setShowCustomDate(false);
    setDateError('');
  };

  const twoMonthsMax = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d.toISOString().split('T')[0];
  })();

  // Validate Phone numbe 
  function validatePhone(val) {
    if (!val) return '';

    const phone = val.replace(/\D/g, '');

    if (phone.length !== 10) {
      return 'Mobile number must be 10 digits';
    }

    if (!/^[6-9]/.test(phone)) {
      return 'Invalid mobile number';
    }

    return '';
  }

  // validate GST Number 
  function validateGst(val) {
    if (!val) return '';
    return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val.toUpperCase())
      ? '' : 'Invalid GST (e.g. 29AAAAA0000A1Z5)';
  }

  function validateEmail(val) {
    if (!val) return '';
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? '' : 'Enter a valid email address (e.g. name@example.com)';
  }

  const emailErr = externalEmailError || internalEmailError;

  // Validate delivery date (not in past, not more than 2 months ahead)
  function validateDate(val) {
    if (!val) return '';
    const max = new Date();
    max.setMonth(max.getMonth() + 2);
    return new Date(val) <= max ? '' : 'Delivery date cannot exceed 2 months from today';
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">

      {/* Header */}
      <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
        <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">Customer Details</h2>
        <span className="ml-auto text-[10px] text-slate-400 dark:text-slate-500 font-medium">* required</span>
      </div>

      <div className="px-5 py-4 space-y-3">

        {/* ── Search existing customer ── */}
        <div ref={searchRef} className="relative">
          <label className={LABEL}>Search Existing Customer</label>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSelectedExisting(false); }}
              placeholder="Type name or mobile number…"
              className={`${INPUT} pl-9`}
            />
            {searching && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            )}
          </div>

          {/* Results dropdown */}
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-xl overflow-hidden">
              {searchResults.map((c) => (
                <button
                  key={c.CustomerId}
                  type="button"
                  onMouseDown={() => handleSelectCustomer(c)}
                  className="w-full text-left px-4 py-2.5 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0 cursor-pointer"
                >
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{c.CustomerName}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 flex gap-3 mt-0.5">
                    <span>{c.CustomerLedgerMobile || '—'}</span>
                    {c.CustomerEmail && <span>{c.CustomerEmail}</span>}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* No results message */}
          {showDropdown && searchResults.length === 0 && searchQuery.length >= 2 && !searching && (
            <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-xl px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              No customer found — fill the details below to add new.
            </div>
          )}
        </div>

        {/* Selected customer badge */}
        {selectedExisting && customer.name && (
          <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
            <svg className="w-3.5 h-3.5 text-green-500 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-xs font-semibold text-green-700 dark:text-green-400 flex-1">
              {customer.name} — existing customer loaded
            </span>
            <button
              type="button"
              onClick={handleClearSelected}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
              title="Clear and enter new customer"
            >
              ✕ New
            </button>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-2">
          <span className="flex-1 h-px bg-slate-100 dark:bg-slate-700" />
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {selectedExisting ? 'Customer Info' : 'Or fill in manually'}
          </span>
          <span className="flex-1 h-px bg-slate-100 dark:bg-slate-700" />
        </div>

        {/* Full Name */}
        <div>
          <label className={LABEL}>Full Name <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={customer.name}
            onChange={(e) => onChange('name', e.target.value)}
            onBlur={(e) => onChange('name', e.target.value.trim())}
            placeholder="Customer full name"
            className={`${INPUT} ${nameError ? 'border-red-400 focus:border-red-400 focus:ring-red-50 dark:focus:ring-red-900' : ''}`}
          />
          {nameError && <p className="mt-1 text-xs text-red-500">{nameError}</p>}
        </div>

        {/* Phone | Alt Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={LABEL}>Phone <span className="text-red-400">*</span></label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={customer.phone}
              onChange={(e) => { onChange('phone', e.target.value.replace(/\D/g, '')); setInternalPhoneError(''); }}
              onBlur={(e) => { const v = e.target.value.trim(); onChange('phone', v); setInternalPhoneError(validatePhone(v)); }}
              onKeyDown={(e) => {
                if (!/[0-9]/.test(e.key) && !['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'].includes(e.key) && !e.ctrlKey && !e.metaKey)
                  e.preventDefault();
              }}
              placeholder="10-digit mobile number"
              className={`${INPUT} ${phoneError ? 'border-red-400 focus:border-red-400 focus:ring-red-50 dark:focus:ring-red-900' : ''}`}
            />
            {phoneError && <p className="mt-1 text-xs text-red-500">{phoneError}</p>}
          </div>
          <div>
            <label className={LABEL}>Alt. Phone</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={customer.altPhone}
              onChange={(e) => { onChange('altPhone', e.target.value.replace(/\D/g, '')); setAltPhoneError(''); }}
              onBlur={(e) => { const v = e.target.value.trim(); onChange('altPhone', v); setAltPhoneError(v ? validatePhone(v) : ''); }}
              onKeyDown={(e) => {
                if (!/[0-9]/.test(e.key) && !['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'].includes(e.key) && !e.ctrlKey && !e.metaKey)
                  e.preventDefault();
              }}
              placeholder="Alternate number"
              className={`${INPUT} ${altPhoneError ? 'border-red-400 focus:border-red-400 focus:ring-red-50 dark:focus:ring-red-900' : ''}`}
            />
            {altPhoneError && <p className="mt-1 text-xs text-red-500">{altPhoneError}</p>}
          </div>
        </div>

        {/* Email | Delivery Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={LABEL}>Email <span className="text-red-400">*</span></label>
            <input
              type="email"
              value={customer.email}
              onChange={(e) => { onChange('email', e.target.value); setInternalEmailError(''); }}
              onBlur={(e) => { const v = e.target.value.trim(); onChange('email', v); setInternalEmailError(validateEmail(v)); }}
              placeholder="email@example.com"
              className={`${INPUT} ${emailErr ? 'border-red-400 focus:border-red-400 focus:ring-red-50 dark:focus:ring-red-900' : ''}`}
            />
            {emailErr && <p className="mt-1 text-xs text-red-500">{emailErr}</p>}
          </div>

          {/* Estimated Delivery Date quick-pick */}
          <div>
            <label className={LABEL}>Estimated Delivery Date</label>
            <div className="flex gap-1.5 flex-wrap">
              {QUICK_DAYS.map((days) => {
                const val    = addDays(days);
                const active = customer.deliveryDate === val;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleQuick(days)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400'
                    }`}
                  >
                    {days}d
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowCustomDate((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  showDateInput && !isQuickMatch
                    ? 'bg-slate-700 dark:bg-slate-200 text-white dark:text-slate-800 border-slate-700 dark:border-slate-200'
                    : 'border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-700 hover:border-slate-400 dark:hover:border-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                Custom
              </button>
              {customer.deliveryDate && (
                <button
                  type="button"
                  onClick={() => { onChange('deliveryDate', ''); setShowCustomDate(false); }}
                  className="px-2 py-1.5 rounded-lg text-xs text-slate-400 dark:text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
                  title="Clear date"
                >
                  ✕
                </button>
              )}
            </div>
            {showDateInput && (
              <input
                type="date"
                value={customer.deliveryDate}
                onChange={(e) => { onChange('deliveryDate', e.target.value); setDateError(validateDate(e.target.value)); }}
                min={today}
                max={twoMonthsMax}
                className={`mt-2 ${INPUT} [color-scheme:light] dark:[color-scheme:dark] ${dateError ? 'border-red-400 focus:border-red-400' : ''}`}
              />
            )}
            {dateError && <p className="mt-1 text-xs text-red-500">{dateError}</p>}
            
            {deliveryPreview && (
              <p className="mt-1.5 text-[11px] font-semibold text-blue-500 dark:text-blue-400 flex items-center gap-1">
                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {deliveryPreview}
              </p>
            )}
          </div>
        </div>

        {/* Delivery Address */}
        <div>
          <label className={LABEL}>Delivery Address</label>
          <textarea
            value={customer.address}
            onChange={(e) => onChange('address', e.target.value)}
            onBlur={(e) => onChange('address', e.target.value.trim())}
            placeholder="Plot no., Street, City, State, PIN"
            rows={2}
            className={`${INPUT} resize-none`}
          />
        </div>

        {/* ── More details toggle ── */}
        <button
          type="button"
          onClick={() => setShowExtra((v) => !v)}
          className="w-full flex items-center gap-2 py-1.5 text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer group"
        >
          <span className="flex-1 h-px bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600 transition-colors" />
          <span className="flex items-center gap-1 shrink-0 font-semibold">
            {showExtra ? (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                </svg>
                Hide extra fields
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
                GST · Notes
              </>
            )}
          </span>
          <span className="flex-1 h-px bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600 transition-colors" />
        </button>

        {/* ── Optional fields ── */}
        {showExtra && (
          <div className="space-y-2.5">
            <div>
              <label className={LABEL}>GST No.</label>
              <input
                type="text"
                value={customer.gstNo}
                onChange={(e) => { const v = e.target.value.toUpperCase(); onChange('gstNo', v); setGstError(validateGst(v)); }}
                onBlur={(e) => { const v = e.target.value.trim().toUpperCase(); onChange('gstNo', v); setGstError(validateGst(v)); }}
                placeholder="27AXXXXX1Z5"
                className={`${INPUT} ${gstError ? 'border-red-400 focus:border-red-400 focus:ring-red-50 dark:focus:ring-red-900' : ''}`}
              />
              {gstError && <p className="mt-1 text-xs text-red-500">{gstError}</p>}
            </div>
            <div>
              <label className={LABEL}>Instructions / Notes</label>
              <textarea
                value={customer.notes}
                onChange={(e) => onChange('notes', e.target.value)}
                placeholder="Fitting instructions, special requirements…"
                rows={2}
                className={`${INPUT} resize-none`}
              />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}