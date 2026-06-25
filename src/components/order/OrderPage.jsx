import { useState, useEffect  } from 'react';
import { useOrder } from '../../hooks/useOrder';
import { api } from '../../services/api';
import { ProductSearchBar } from './ProductSearchBar';
import { OrderItemsTable }  from './OrderItemsTable';
import { CustomerForm }     from './CustomerForm';
import { OrderSummary }     from './OrderSummary';

export function OrderPage({ onOrderPlaced, editOrderId = null,  executiveName = '' }) {
  const [errors,        setErrors]        = useState([]);
  const [apiError,      setApiError]      = useState('');
  const [submitting,    setSubmitting]    = useState(false);
  const [existingFiles, setExistingFiles] = useState([]);
  const [nameError,     setNameError]     = useState('');
  const [emailError,    setEmailError]    = useState('');
  const [phoneError,    setPhoneError]    = useState('');

  const {
    items, customer, orderDiscount, salesExecutive, payment,
    subtotal, orderDiscountAmount, grandTotal, baseAmount, taxAmount,
    transportAmount, installationAmount, finalTotal, advancePaid, balanceAmount,
    addItem, updateQty, removeItem, updateItemDiscount, updateItemCustomization, updateItemDescription, updateItemPrice, updateItemFile,
    updateCustomer, setOrderDiscount, setSalesExecutive, updatePayment, resetOrder,
  } = useOrder(!!editOrderId);


  useEffect(() => {
    if (!editOrderId) return;
    resetOrder();
    setExistingFiles([]);

    api.getOrderById(editOrderId).then((res) => {
      updateCustomer('name',         res.CustomerName            ?? '');
      updateCustomer('phone',        res.CustomerLedgerPhone     ?? '');
      updateCustomer('altPhone',     res.CustomerLedgerAltPhone  ?? '');
      updateCustomer('email',        res.CustomerEmail           ?? '');
      updateCustomer('gstNo',        res.CustomerGst             ?? '');
      updateCustomer('address',      res.CustomerAddress1        ?? '');
      updateCustomer('notes',        res.CustomerNarration       ?? '');
      updateCustomer('deliveryDate', res.orderDeliveryDate ? String(res.orderDeliveryDate).split('T')[0].split(' ')[0] : '');
      setOrderDiscount({ value: parseFloat(res.order_discount) || 0, type: res.order_discount_type ?? 'flat' });
      updatePayment('advanceMode',         res.advance_mode         ?? 'Cash');
      updatePayment('advanceRef',          res.payment_reference    ?? '');
      updatePayment('transportCharges',    res.transport_charges    ?? '');
      updatePayment('installationCharges', res.installation_charges ?? '');
      updatePayment('advanceAmount',       res.advance_paid         ?? '');

      (res.order_details ?? []).forEach((d) => {
        const product = {
          id:    String(d.order_details_id),
          name:  d.product_name  ?? '',
          price: parseFloat(d.product_price) || 0,
          unit:  d.product_unit  ?? 'PCS',
        };
        addItem(product);
        updateQty(product.id,              parseInt(d.product_quantity)   || 1);
        updateItemDiscount(product.id,     parseFloat(d.ProductDiscount)  || '', 'percent');
        updateItemDescription(product.id,  d.ProductDescription           ?? '');
      });
    }).catch(() => {});

    api.getOrderFiles(editOrderId)
      .then(setExistingFiles)
      .catch(() => {});
  }, [editOrderId]);


  function validateEmailFormat(val) {
    if (!val) return '';
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? '' : 'Enter a valid email address (e.g. name@example.com)';
  }

  function validate() {
    const errs = [];
    if (items.length === 0) errs.push('Add at least one product to the order');
    return errs;
  }

  async function handleSubmit() {
    const errs = validate();
    const nameErr  = !customer.name.trim() ? 'Customer name is required' : '';
    const phoneErr = !customer.phone.trim()
      ? 'Phone number is required'
      : /^[6-9]\d{9}$/.test(customer.phone.replace(/\D/g, '')) ? '' : 'Enter valid 10-digit mobile number';
    const emailErr = validateEmailFormat(customer.email);

    if (nameErr) {
      setNameError(nameErr);
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (phoneErr) {
      setPhoneError(phoneErr);
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (emailErr) {
      setEmailError(emailErr);
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (errs.length > 0) {
      setErrors(errs);
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrors([]);
    setNameError('');
    setPhoneError('');
    setEmailError('');
    setApiError('');
    setSubmitting(true);

    try {
      const payload = {
        customer: {
          CustomerName:         customer.name,
          CustomerLedgerMobile: customer.phone,
          CustomerAltMobile:    customer.altPhone   || '',
          CustomerGst:          customer.gstNo      || '',
          CustomerAddress1:     customer.address    || '',
          CustomerState:        '',
          CustomerEmail:        customer.email      || '',
          CustomerExecutive:    executiveName       || '',
        },

        items: items.map((item) => {
          const c = item.customization ?? {};
          const dims    = [c.sofaLength, c.sofaDepth, c.sofaHeight, c.sofaSeatingHeight];
          const fabrics = [c.sofaFabric1, c.sofaFabric2, c.pillowFabric1, c.pillowFabric2];
          const productSize  = dims.filter((v)    => String(v ?? '').trim()).map((v) => String(v).trim()).join(' x ');
          const productColor = fabrics.filter((v) => String(v ?? '').trim()).map((v) => String(v).trim()).join(' / ');
          const linePrice    = item.product.price * item.qty;
          const discVal      = parseFloat(item.discountValue) || 0;
          const lineTotal    = linePrice * (1 - discVal / 100);
          return {
            product_name:        item.product.name,
            product_price:       item.product.price,
            product_quantity:    item.qty,
            product_unit:        item.product.unit || 'PCS',
            ProductDiscount:     item.discountValue || 0,
            line_total:          lineTotal,
            ProductDescription:  item.description  || '',
            ProductSize:         productSize,
            ProductColor:        productColor,
            product_image:       item.product.ItemImage || '',
          };
        }),

        CustomerNarration:    customer.notes        || '',
        CustomerDeliveryDate: customer.deliveryDate || '',
        order_discount:       orderDiscountAmount,
        order_discount_type:  orderDiscount.type,
        transport_charges:    transportAmount,
        installation_charges: installationAmount,
        tax_amount:           taxAmount,  
        advance_paid:         advancePaid,
        advance_mode:         payment.advanceMode   || 'Cash',
        payment_reference:    payment.advanceRef    || '',
      };

      let orderId;
      if(editOrderId){
        await api.updateOrder(editOrderId, payload);
        orderId = editOrderId;
      }else{
        const res = await api.createOrder(payload);
        orderId = res.order.order_id;
      }

      // Upload any files attached to items (one by one, ignore failures silently)
      const itemsWithFiles = items.filter((i) => i.file);
      for (const item of itemsWithFiles) {
        try {
          await api.uploadOrderFile(orderId, item.file, () => {});
        } catch { /* file upload failure should not block order completion */ }
      }

      resetOrder();
      onOrderPlaced(orderId);

    } catch (err) {
      setApiError(err.message || 'Failed to create order. Please try again.');
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* ── Full-screen overlay while order is being placed ── */}
{submitting && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
    <div className="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl px-10 py-10 mx-4 w-full max-w-xs flex flex-col items-center gap-7 overflow-hidden">

      {/* Decorative glow blobs */}
      <div className="absolute top-[-40px] right-[-40px] w-40 h-40 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
      <div className="absolute bottom-[-30px] left-[-30px] w-32 h-32 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />

      {/* Dual-ring spinner with center dot */}
      <div className="relative flex items-center justify-center w-20 h-20">
        <div className="absolute inset-0 rounded-full border-[3px] border-blue-100 dark:border-slate-700" />
        <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-blue-500 animate-spin" style={{ animationDuration: '1.4s' }} />
        <div className="absolute inset-3 rounded-full border-[3px] border-transparent border-t-indigo-400 animate-spin" style={{ animationDuration: '0.8s', animationDirection: 'reverse' }} />
        <div className="w-3 h-3 rounded-full bg-blue-600 animate-pulse" />
      </div>

      {/* Text */}
      <div className="text-center space-y-2">
        <h1 className="text-base font-bold text-slate-800 dark:text-white leading-tight">
          {editOrderId ? 'Edit Order' : 'New Order'}
        </h1>
        <p className="text-sm text-slate-400 dark:text-slate-500 leading-relaxed">
          Please wait — do not go back<br />or refresh this page
        </p>
      </div>

      {/* Bouncing dots */}
      <div className="flex items-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-blue-500"
            style={{ animation: 'bounce 1.2s ease-in-out infinite', animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </div>

    </div>
    <style>{`
      @keyframes bounce {
        0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
        40%            { transform: translateY(-8px); opacity: 1; }
      }
    `}</style>
  </div>
)}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-3 sticky top-0 z-10 shadow-sm">
        <h1 className="text-base font-bold text-slate-800 dark:text-white leading-tight">
          {editOrderId ? 'Edit Order' : 'New Order'}
        </h1>
        <p className="text-xs text-slate-400 dark:text-slate-500">Create and manage customer orders seamlessly</p>
      </header>

      {errors.length > 0 && (
        <div className="mx-4 sm:mx-6 mt-4 sm:mt-5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="text-sm font-semibold text-red-700 mb-1">Please fix the following:</p>
          <ul className="text-sm text-red-600 list-disc list-inside space-y-0.5">
            {errors.map((err) => <li key={err}>{err}</li>)}
          </ul>
        </div>
      )}

      {apiError && (
        <div className="mx-4 sm:mx-6 mt-4 sm:mt-5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="text-sm font-semibold text-red-700">{apiError}</p>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
        <div className="lg:col-span-2 space-y-5">
          <ProductSearchBar onAddItem={addItem} />

          {/* Previously uploaded files (edit mode only) */}
          {editOrderId && existingFiles.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Previously Uploaded Files</p>
              <div className="flex flex-wrap gap-2">
                {existingFiles.map((f) => (
                  <span key={f.id} className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    {f.file_name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <OrderItemsTable
            items={items}
            onUpdateQty={updateQty}
            onRemoveItem={removeItem}
            onUpdateItemDiscount={updateItemDiscount}
            onUpdateCustomization={updateItemCustomization}
            onUpdateDescription={updateItemDescription}
            onUpdateItemPrice={updateItemPrice}
            onUpdateItemFile={updateItemFile}
          />
        </div>
        <div className="space-y-5">
          <CustomerForm
            customer={customer}
            onChange={(field, val) => {
              updateCustomer(field, val);
              if (field === 'name')  setNameError('');
              if (field === 'phone') setPhoneError('');
              if (field === 'email') setEmailError('');
            }}
            nameError={nameError}
            phoneError={phoneError}
            emailError={emailError}
          />
          <OrderSummary
            items={items} subtotal={subtotal} orderDiscount={orderDiscount}
            orderDiscountAmount={orderDiscountAmount} grandTotal={grandTotal}
            baseAmount={baseAmount} taxAmount={taxAmount} payment={payment}
            transportAmount={transportAmount} installationAmount={installationAmount}
            finalTotal={finalTotal} advancePaid={advancePaid} balanceAmount={balanceAmount}
            onDiscountChange={setOrderDiscount} onPaymentChange={updatePayment}
            onSubmit={handleSubmit} onReset={resetOrder}
            submitting={submitting}
          />
        </div>
      </div>
    </>
  );
}
