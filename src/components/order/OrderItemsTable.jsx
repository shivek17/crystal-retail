import { useState, useEffect, memo } from 'react';
import { formatINR } from '../../utils/currency';
import { getItemImageUrl } from '../../services/api';

function ProductThumb({ imagePath, name, onClick}) {
  const [broken, setBroken] = useState(false);
  const url = getItemImageUrl(imagePath);
  if (!url || broken) {
    return (
      <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-500 text-lg font-bold uppercase border border-slate-200 dark:border-slate-600">
        {name?.[0] ?? '?'}
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={name}
      onError={() => setBroken(true)}
      onClick={onClick}
      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-600 bg-slate-100"
    />
  );
}

function ImageModal({url, name, onClose}){
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}>
      <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-9 right-0 text-white text-sm font-semibold flex items-center gap-1.5 hover:text-slate-300 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Close
        </button>
        <img
          src={url}
          alt={name}
          className="w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
        />
        <p className="text-center text-white/70 text-xs mt-3 truncate">{name}</p>
      </div>
    </div>
  );
}
// ── Sofa customization field definitions ─────────────────────────────────────
const CUSTOM_SECTIONS = [

  {
    id: 'dimensions',
    title: 'Dimensions',
    fields: [
      { key: 'sofaLength',        label: 'Sofa Length',         span: 1 },
      { key: 'sofaDepth',         label: 'Sofa Depth',          span: 1 },
      { key: 'sofaHeight',        label: 'Sofa Height',         span: 1 },
      { key: 'sofaSeatingHeight', label: 'Sofa Seating Height', span: 1 },
    ],
  },
  {
    id: 'upholstery',
    title: 'Upholstery Details',
    fields: [
      { key: 'sofaFabric1',   label: 'Sofa Fabric 1',   span: 1 },
      { key: 'sofaFabric2',   label: 'Sofa Fabric 2',   span: 1 },
      { key: 'pillowFabric1', label: 'Pillow Fabric 1', span: 1 },
      { key: 'pillowFabric2', label: 'Pillow Fabric 2', span: 1 },
    ],
  },
  // {
  //   id: 'design',
  //   title: 'Design Details',
  //   fields: [
  //     { key: 'armStyle',      label: 'Arm Style',          span: 1 },
  //     { key: 'backrestStyle', label: 'Backrest Style',      span: 1 },
  //     { key: 'legDesign',     label: 'Leg Design / Polish', span: 2 },
  //   ],
  // },
  // {
  //   id: 'special',
  //   title: 'Special Instructions',
  //   fields: [
  //     { key: 'specialInstructions', label: 'Special Instructions', span: 2, multiline: true },
  //   ],
  // },
];

// ── Controlled qty input ──────────────────────────────────────────────────────
function QtyInput({ value, onChange }) {
  const [display, setDisplay] = useState(String(value));
  useEffect(() => { setDisplay(String(value)); }, [value]);
  return (
    <input
      type="number"
      value={display}
      onChange={(e) => {
        setDisplay(e.target.value);
        const n = parseInt(e.target.value, 10);
        if (!isNaN(n) && n >= 1) onChange(n);
      }}
      onBlur={() => {
        const n = parseInt(display, 10);
        if (!isNaN(n) && n >= 1) onChange(n);
        else setDisplay(String(value));
      }}
      className="w-12 text-center border border-slate-200 dark:border-slate-600 rounded-md py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400"
      min="1"
    />
  );
}

// ── Single item card ──────────────────────────────────────────────────────────
const ItemCard = memo(function ItemCard({ item, idx, onUpdateQty, onRemoveItem, onUpdateItemDiscount, onUpdateCustomization, onUpdateDescription, onUpdateItemPrice, onUpdateItemFile }) {
  const [customOpen,         setCustomOpen]         = useState(false);
  const [imageModal,         setImageModal]         = useState(false);
  const [localDesc,          setLocalDesc]          = useState(item.description ?? '');
  const [localDisc,          setLocalDisc]          = useState(String(item.discountValue ?? ''));
  const [localPrice,         setLocalPrice]         = useState(item.product.price);
  const [localCustomization, setLocalCustomization] = useState(item.customization ?? {});

  // Sync from parent when edit-mode data loads
  useEffect(() => { setLocalDesc(item.description ?? ''); }, [item.description]);
  useEffect(() => { setLocalDisc(String(item.discountValue ?? '')); }, [item.discountValue]);
  useEffect(() => { setLocalPrice(item.product.price); }, [item.product.price]);
  useEffect(() => { setLocalCustomization(item.customization ?? {}); }, [item.customization]);

  // Compute line totals locally — no need to receive from parent
  const linePrice  = localPrice * item.qty;
  const discAmount = linePrice * (parseFloat(localDisc) || 0) / 100;
  const lineTotal  = linePrice - discAmount;

  const hasCustomization = Object.values(localCustomization).some((v) => String(v ?? '').trim() !== '');
  const imageUrl = getItemImageUrl(item.product.ItemImage);

  return (
    <>
      {imageModal && imageUrl && (
        <ImageModal 
          url={imageUrl}
          name={item.product.name}
          onClose={() => setImageModal(false)}
        />
      )}

      <div className={`rounded-xl border overflow-hidden bg-white dark:bg-slate-800 transition-shadow ${
        hasCustomization
          ? 'border-blue-200 dark:border-blue-800 shadow-sm shadow-blue-50 dark:shadow-none'
          : 'border-slate-200 dark:border-slate-700'
      }`}>

        {/* ── Top: item info + controls ── */}
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-start gap-3">
            {/* Product image */}
            <ProductThumb imagePath={item.product.ItemImage} name={item.product.name} onClick={() => setImageModal(true)} />

            <div className="flex-1 min-w-0">
            {/* Index badge */}
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">{idx + 1}.</span>
              {/* Product name + remove */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-white text-sm leading-snug truncate">{item.product.name}</p>
                  {item.product.itemAlias && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{item.product.itemAlias}</p>
                  )}
                </div>

                <button
                  onClick={() => onRemoveItem(item.product.id)}
                  title="Remove item"
                  className="w-6 h-6 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 transition-colors flex items-center justify-center text-lg font-light shrink-0"
                >
                  &times;
                </button>
              </div>

              {/* Description */}
              <input
                type="text"
                value={localDesc}
                onChange={(e) => setLocalDesc(e.target.value)}
                onBlur={() => onUpdateDescription(item.product.id, localDesc)}
                placeholder="Add description or change notes…"
                className="mt-2 w-full px-3 py-2 text-sm border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-lg outline-none focus:border-blue-400 focus:border-solid focus:bg-blue-50 dark:focus:bg-blue-900/20 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />

              {/* Controls row */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">

              {/* Unit price */}
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs text-slate-400 dark:text-slate-500">₹</span>
                <input
                  type="number"
                  value={localPrice}
                  onChange={(e) => setLocalPrice(e.target.value)}
                  onBlur={() => {
                    const v = parseFloat(localPrice) || 0;
                    setLocalPrice(v);
                    onUpdateItemPrice(item.product.id, v);
                  }}
                  className="w-24 text-center border border-slate-200 dark:border-slate-600 rounded-md py-1 text-xs bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-200"
                  min="0"
                  step="1"
                />
                <span className="text-xs text-slate-400 dark:text-slate-500">/unit</span>
              </div>

                {/* Qty stepper */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onUpdateQty(item.product.id, item.qty - 1)}
                    disabled={item.qty <= 1}
                    className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 font-bold text-sm flex items-center justify-center transition-colors"
                  >
                    &minus;
                  </button>
                  <QtyInput value={item.qty} onChange={(q) => onUpdateQty(item.product.id, q)} />
                  <button
                    onClick={() => onUpdateQty(item.product.id, item.qty + 1)}
                    className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold text-sm flex items-center justify-center transition-colors"
                  >
                    +
                  </button>
                </div>

                {/* Discount */}
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs text-slate-400 dark:text-slate-500">Disc:</span>
                  <input
                    type="number"
                    value={localDisc}
                    onChange={(e) => setLocalDisc(e.target.value)}
                    onBlur={() => onUpdateItemDiscount(item.product.id, localDisc, 'percent')}
                    placeholder="0"
                    className="w-14 text-center border border-slate-200 dark:border-slate-600 rounded-md py-1 text-xs bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400"
                    min="0"
                  />

                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">%</span>

                  {discAmount > 0 && (
                    <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                      &minus;{formatINR(discAmount)}
                    </span>
                  )}
                </div>

                {/* Line total */}
                <span className="ml-auto font-bold text-slate-800 dark:text-white text-sm shrink-0">
                  {formatINR(lineTotal)}
                </span>
              </div>

              {/* File attachment */}
              <div className="mt-2.5 flex items-center gap-2">
                <label className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  item.file
                    ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                    : 'border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400'
                }`}>
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                  <span className="truncate max-w-[160px]">
                    {item.file ? item.file.name : 'Attach PDF / Image'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                    className="hidden"
                    onChange={(e) => onUpdateItemFile(item.product.id, e.target.files[0] ?? null)}
                  />
                </label>
                {item.file && (
                  <button
                    type="button"
                    onClick={() => onUpdateItemFile(item.product.id, null)}
                    className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer text-xs"
                    title="Remove file"
                  >
                    &times; Remove
                  </button>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* ── Customization toggle ── */}
        {item.product.category?.toLowerCase() === 'sofa' && (
          <div className="border-t border-slate-100 dark:border-slate-700">
            <button
              onClick={() => setCustomOpen((o) => !o)}
              className={`w-full flex items-center gap-2.5 px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                hasCustomization
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30'
                  : 'bg-orange-50 dark:bg-orange-900/10 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/20'
              }`}
            >
              {hasCustomization ? (
                /* Checkmark icon */
                <svg className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                /* Sliders icon */
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              )}

              <span>{hasCustomization ? '✓ Customization Added' : '+ Add Sofa Customization'}</span>

              {hasCustomization && (
                <span className="bg-blue-100 dark:bg-blue-800 text-blue-600 dark:text-blue-300 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none">
                  {Object.values(localCustomization).filter((v) => String(v ?? '').trim() !== '').length} fields
                </span>
              )}

              {/* Chevron */}
              <svg
                className={`w-3.5 h-3.5 ml-auto transition-transform duration-200 ${customOpen ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* ── Customization form (expands) ── */}
            {customOpen && (
              <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-5">
                {CUSTOM_SECTIONS.map((section) => (
                  <div key={section.id}>
                    {/* Section header */}
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      {section.title}
                      <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </p>

                    {/* 2-column grid — no horizontal scroll */}
                    <div className="grid grid-cols-2 gap-2">
                      {section.fields.map((field) => (
                        <div key={field.key} className={field.span === 2 ? 'col-span-2' : 'col-span-1'}>
                          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1 font-medium">
                            {field.label}
                          </label>
                          {field.multiline ? (
                            <textarea
                              value={localCustomization[field.key] ?? ''}
                              onChange={(e) => setLocalCustomization((prev) => ({ ...prev, [field.key]: e.target.value }))}
                              onBlur={(e) => onUpdateCustomization(item.product.id, field.key, e.target.value)}
                              rows={2}
                              placeholder={`Enter ${field.label.toLowerCase()}…`}
                              className="w-full px-2.5 py-1.5 text-sm border border-slate-200 dark:border-slate-600 rounded-lg outline-none focus:border-blue-400 bg-white dark:bg-slate-800 text-slate-800 dark:text-white resize-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                            />
                          ) : (
                            <input
                              type="text"
                              value={localCustomization[field.key] ?? ''}
                              onChange={(e) => setLocalCustomization((prev) => ({ ...prev, [field.key]: e.target.value }))}
                              onBlur={(e) => onUpdateCustomization(item.product.id, field.key, e.target.value)}
                              placeholder={`Enter ${field.label.toLowerCase()}…`}
                              className="w-full px-2.5 py-1.5 text-sm border border-slate-200 dark:border-slate-600 rounded-lg outline-none focus:border-blue-400 bg-white dark:bg-slate-800 text-slate-800 dark:text-white transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
});

// ── Main export ───────────────────────────────────────────────────────────────
export function OrderItemsTable({ items, onUpdateQty, onRemoveItem, onUpdateItemDiscount, onUpdateCustomization, onUpdateDescription, onUpdateItemPrice, onUpdateItemFile }) {
  if (items.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
        <div className="text-5xl mb-3">&#128722;</div>
        <p className="text-slate-600 dark:text-slate-400 font-medium">No items in this order yet</p>
        <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Use the scanner or search above to add products</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <ItemCard
          key={item.product.id}
          item={item}
          idx={idx}
          onUpdateQty={onUpdateQty}
          onRemoveItem={onRemoveItem}
          onUpdateItemDiscount={onUpdateItemDiscount}
          onUpdateCustomization={onUpdateCustomization}
          onUpdateDescription={onUpdateDescription}
          onUpdateItemPrice={onUpdateItemPrice}
          onUpdateItemFile={onUpdateItemFile}
        />
      ))}

      {/* Footer summary */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 flex justify-end">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {items.length} product{items.length !== 1 ? 's' : ''}
          &nbsp;&middot;&nbsp;
          {items.reduce((s, i) => s + i.qty, 0)} unit{items.reduce((s, i) => s + i.qty, 0) !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}