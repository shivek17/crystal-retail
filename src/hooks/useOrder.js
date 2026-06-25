import { useState, useCallback, useMemo, useEffect } from 'react';

const INITIAL_CUSTOMER = {
  name: '',
  phone: '',
  altPhone: '',
  email: '',
  gstNo: '',
  address: '',
  notes: '',
  deliveryDate: '',
};

const INITIAL_DISCOUNT = { value: '', type: 'percent' };

const INITIAL_PAYMENT = {
  advanceAmount: '',
  advanceMode: 'Cash',   // Cash | Cheque | UPI | NEFT
  advanceRef: '',         // cheque no or UPI ref
  transportCharges: '',
  installationCharges: '',
};

const DRAFT_KEY = 'order_draft';
  
// store the details in draft 
function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } 
  catch{
    return null;
  }

}


export function useOrder(isEditMode = false) {
  const [items,         setItems]         = useState(() => isEditMode ? [] : (loadDraft()?.items?.map(i => ({ ...i, file: null })) ?? []));
  const [customer,      setCustomerState] = useState(() => isEditMode ? INITIAL_CUSTOMER  : (loadDraft()?.customer      ?? INITIAL_CUSTOMER));
  const [orderDiscount, setOrderDiscount] = useState(() => isEditMode ? INITIAL_DISCOUNT  : (loadDraft()?.orderDiscount ?? INITIAL_DISCOUNT));
  const [salesExecutive,setSalesExecutive]= useState(() => isEditMode ? ''                : (loadDraft()?.salesExecutive ?? ''));
  const [payment,       setPayment]       = useState(() => isEditMode ? INITIAL_PAYMENT   : (loadDraft()?.payment        ?? INITIAL_PAYMENT));

  useEffect(() => {
    if (isEditMode) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
          items: items.map(i => ({ ...i, file: null })),
          customer,
          orderDiscount,
          salesExecutive,
          payment,
        }));
      } catch {}
    }, 600);
    return () => clearTimeout(timer);
  }, [isEditMode, items, customer, orderDiscount, salesExecutive, payment])


  const addItem = useCallback((product) => {
    setItems((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1, discountValue: '', discountType: 'percent', customization: {}, description: product.description ?? '', file: null }];
    });
  }, []);

  const updateQty = useCallback((productId, qty) => {
    if (qty < 1) return;
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, qty } : i))
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateItemDiscount = useCallback((productId, discountValue, discountType) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, discountValue, discountType } : i
      )
    );
  }, []);

  const updateItemPrice = useCallback((productId, price) => {
    const newPrice = parseFloat(price) || 0;
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, product: { ...i.product, price: newPrice } }
          : i
      )
    );
  }, []);


  const updateItemFile = useCallback((productId, file) => {
    setItems((prev) =>
      prev.map((i) => i.product.id === productId ? { ...i, file } : i)
    );
  }, []);

  const updateItemCustomization = useCallback((productId, field, value) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, customization: { ...i.customization, [field]: value } }
          : i
      )
    );
  }, []);

  const updateItemDescription = useCallback((productId, description) => {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, description } : i))
    );
  }, []);

  const updateCustomer = useCallback((field, value) => {
    setCustomerState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const updatePayment = useCallback((field, value) => {
    setPayment((prev) => ({ ...prev, [field]: value }));
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => {
      const linePrice = i.product.price * i.qty;
      const discVal   = parseFloat(i.discountValue) || 0;
      return sum + linePrice * (1 - discVal / 100);
    }, 0),
    [items]
  );

  const orderDiscountAmount = useMemo(() => {
    const val = parseFloat(orderDiscount.value) || 0;
    return orderDiscount.type === 'percent'
      ? subtotal * (val / 100)
      : Math.min(val, subtotal);
  }, [subtotal, orderDiscount]);

  const grandTotal = useMemo(() => subtotal - orderDiscountAmount, [subtotal, orderDiscountAmount]);

  // Prices are GST-inclusive — extract base and GST portion
  const baseAmount = useMemo(
    () => parseFloat((grandTotal / 1.18).toFixed(2)),
    [grandTotal]
  );

  const taxAmount = useMemo(
    () => parseFloat((grandTotal - grandTotal / 1.18).toFixed(2)),
    [grandTotal]
  );

  const transportAmount = useMemo(
    () => parseFloat(payment.transportCharges) || 0,
    [payment.transportCharges]
  );

  const installationAmount = useMemo(
    () => parseFloat(payment.installationCharges) || 0,
    [payment.installationCharges]
  );

  const finalTotal = useMemo(
    () => grandTotal + transportAmount + installationAmount,
    [grandTotal, transportAmount, installationAmount]
  );

  const advancePaid = useMemo(
    () => parseFloat(payment.advanceAmount) || 0,
    [payment.advanceAmount]
  );

  const balanceAmount = useMemo(() => finalTotal - advancePaid, [finalTotal, advancePaid]);

  const resetOrder = useCallback(() => {
    setItems([]);
    setCustomerState(INITIAL_CUSTOMER);
    setOrderDiscount(INITIAL_DISCOUNT);
    setSalesExecutive('');
    setPayment(INITIAL_PAYMENT);
    sessionStorage.removeItem(DRAFT_KEY); 
  }, []);

  return {
    items,
    customer,
    orderDiscount,
    salesExecutive,
    payment,
    subtotal,
    orderDiscountAmount,
    grandTotal,
    baseAmount,
    taxAmount,
    transportAmount,
    installationAmount,
    finalTotal,
    advancePaid,
    balanceAmount,
    addItem,
    updateQty,
    removeItem,
    updateItemDiscount,
    updateItemPrice,
    updateItemFile,
    updateItemCustomization,
    updateItemDescription,
    updateCustomer,
    setOrderDiscount,
    setSalesExecutive,
    updatePayment,
    resetOrder,
  };
}
