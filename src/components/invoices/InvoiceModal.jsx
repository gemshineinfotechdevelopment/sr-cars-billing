import React, { useState, useEffect } from 'react';
import { useBilling } from '../../context/useBilling';
import { 
  Plus, 
  Trash2, 
  User, 
  Car, 
  ReceiptText, 
  Wrench, 
  Package, 
  Check, 
  Calculator,
  ArrowLeft,
  Lock
} from 'lucide-react';

export default function InvoiceModal() {
  const { 
    isInvoiceModalOpen, 
    setIsInvoiceModalOpen, 
    invoiceToEdit, 
    customers, 
    invoices,
    services, 
    spareParts, 
    addInvoice, 
    updateInvoice, 
    setSelectedInvoiceForView, 
    formatCurrency 
  } = useBilling();

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const normalizePhone10 = (val) => {
    const digits = String(val || '').replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('91')) {
      return digits.slice(-10);
    }
    return digits.slice(0, 10);
  };

  // Default state initialization
  const [formData, setFormData] = useState(() => {
    if (invoiceToEdit) {
      const inferredTax =
        invoiceToEdit.taxPercentage !== undefined
          ? invoiceToEdit.taxPercentage
          : invoiceToEdit.taxableAmount > 0
            ? Math.round((((Number(invoiceToEdit.cgst) || 0) + (Number(invoiceToEdit.sgst) || 0)) / invoiceToEdit.taxableAmount) * 100)
            : 18;

      return {
        ...invoiceToEdit,
        customer: {
          ...invoiceToEdit.customer,
          phone: normalizePhone10(invoiceToEdit.customer?.phone)
        },
        taxPercentage: inferredTax,
        discountAmount: Number(invoiceToEdit.discountAmount) || 0,
        services: (invoiceToEdit.services || []).map((s) => {
          const q = Number(s.quantity) || 1;
          const r = Number(s.rate) || 0;
          return { ...s, quantity: q, rate: r, amount: q * r };
        }),
        spareParts: (invoiceToEdit.spareParts || []).map((p) => {
          const q = Number(p.quantity) || 1;
          const up = Number(p.unitPrice) || 0;
          return { ...p, quantity: q, unitPrice: up, amount: q * up };
        })
      };
    }

    const maxInvNum = invoices.reduce((max, inv) => {
      const match = String(inv.invoiceNumber || '').match(/(\d+)$/);
      const num = match ? parseInt(match[1], 10) : 0;
      return num > max ? num : max;
    }, 0);
    const autoNumber = String(maxInvNum + 1).padStart(3, '0');

    return {
      // Section A: Invoice Information
      invoiceNumber: autoNumber,
      date: todayStr,

      // Section B: Customer Information
      customerId: '',
      customer: {
        name: '',
        phone: '',
        email: '',
        address: '',
        gstin: ''
      },

      // Section C: Vehicle Information (Manual Entry)
      vehicle: {
        regNumber: '',
        brand: '',
        model: '',
        odometer: ''
      },

      // Section D: Service Details
      services: [
        {
          id: 'srv-' + Date.now(),
          serviceId: '',
          name: '',
          quantity: 1,
          rate: 0,
          amount: 0
        }
      ],

      // Section E: Products & Materials Details
      spareParts: [
        {
          id: 'part-' + Date.now(),
          partId: '',
          name: '',
          partNumber: '',
          quantity: 1,
          unitPrice: 0,
          amount: 0
        }
      ],

      // Section F: Billing Summary
      serviceSubtotal: 0,
      sparePartsSubtotal: 0,
      grossTotal: 0,
      discountAmount: 0,
      taxableAmount: 0,
      taxPercentage: 18,
      cgst: 0,
      sgst: 0,
      igst: 0,
      roundOff: 0,
      grandTotal: 0,
      amountPaid: 0,
      balanceAmount: 0,
      status: 'Paid',
      paymentStatus: 'Paid'
    };
  });

  const [openServiceDropdownIndex, setOpenServiceDropdownIndex] = useState(null);
  const [serviceSearchQuery, setServiceSearchQuery] = useState('');

  const [openPartDropdownIndex, setOpenPartDropdownIndex] = useState(null);
  const [partSearchQuery, setPartSearchQuery] = useState('');

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest?.('[data-service-dropdown]')) {
        setOpenServiceDropdownIndex(null);
      }
      if (!event.target.closest?.('[data-part-dropdown]')) {
        setOpenPartDropdownIndex(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Typing mobile number automatically matches & fills existing customer details
  const handleCustomerPhoneChange = (rawPhone) => {
    const phone10 = normalizePhone10(rawPhone);

    if (phone10.length === 10) {
      const matchedCustomer = customers.find((c) => normalizePhone10(c.phone) === phone10);
      if (matchedCustomer) {
        setFormData((prev) => ({
          ...prev,
          customerId: matchedCustomer.id,
          customer: {
            name: matchedCustomer.name,
            phone: phone10,
            email: matchedCustomer.email || '',
            address: matchedCustomer.address || '',
            gstin: matchedCustomer.gstin || ''
          }
        }));
        return;
      }
    }

    setFormData((prev) => ({
      ...prev,
      customerId: '',
      customer: prev.customerId
        ? {
            name: '',
            phone: phone10,
            email: '',
            address: '',
            gstin: ''
          }
        : {
            ...prev.customer,
            phone: phone10
          }
    }));
  };

  // Section D: Service Handlers
  const handleAddServiceRow = (insertAfterIndex = null) => {
    const newRow = {
      id: 'srv-' + Date.now() + Math.random().toString().slice(-3),
      serviceId: '',
      name: '',
      quantity: 1,
      rate: 0,
      amount: 0
    };
    setFormData((prev) => {
      const next = [...prev.services];
      if (typeof insertAfterIndex === 'number') {
        next.splice(insertAfterIndex + 1, 0, newRow);
      } else {
        next.push(newRow);
      }
      return { ...prev, services: next };
    });
  };

  const handleRemoveServiceRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }));
  };

  const handleServiceSelect = (index, srvId) => {
    const srv = services.find((s) => s.id === srvId);
    if (!srv) return;

    setFormData((prev) => {
      const nextServices = [...prev.services];
      const qty = Number(nextServices[index].quantity) || 1;
      const rate = Number(srv.price) || 0;
      const amount = Math.round(qty * rate);

      nextServices[index] = {
        ...nextServices[index],
        serviceId: srv.id,
        name: srv.name,
        rate,
        amount
      };
      return { ...prev, services: nextServices };
    });
    setOpenServiceDropdownIndex(null);
    setServiceSearchQuery('');
  };

  const handleServiceFieldChange = (index, field, value) => {
    setFormData((prev) => {
      const nextServices = [...prev.services];
      const updatedRow = { ...nextServices[index], [field]: value };
      const qty = Number(field === 'quantity' ? value : updatedRow.quantity) || 1;
      const rate = Number(field === 'rate' ? value : updatedRow.rate) || 0;

      updatedRow.amount = Math.round(qty * rate);
      nextServices[index] = updatedRow;
      return { ...prev, services: nextServices };
    });
  };

  // Section E: Products & Materials Handlers
  const handleAddSparePartRow = (insertAfterIndex = null) => {
    const newRow = {
      id: 'part-' + Date.now() + Math.random().toString().slice(-3),
      partId: '',
      name: '',
      partNumber: '',
      quantity: 1,
      unitPrice: 0,
      amount: 0
    };
    setFormData((prev) => {
      const next = [...prev.spareParts];
      if (typeof insertAfterIndex === 'number') {
        next.splice(insertAfterIndex + 1, 0, newRow);
      } else {
        next.push(newRow);
      }
      return { ...prev, spareParts: next };
    });
  };

  const handleRemoveSparePartRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      spareParts: prev.spareParts.filter((_, i) => i !== index)
    }));
  };

  const handleSparePartSelect = (index, partId) => {
    const part = spareParts.find((p) => p.id === partId);
    if (!part) return;

    setFormData((prev) => {
      const nextParts = [...prev.spareParts];
      const qty = Number(nextParts[index].quantity) || 1;
      const unitPrice = Number(part.sellingPrice) || 0;
      const amount = Math.round(qty * unitPrice);

      nextParts[index] = {
        ...nextParts[index],
        partId: part.id,
        name: part.name,
        partNumber: part.partNumber,
        unitPrice,
        amount
      };
      return { ...prev, spareParts: nextParts };
    });
    setOpenPartDropdownIndex(null);
    setPartSearchQuery('');
  };

  const handleSparePartFieldChange = (index, field, value) => {
    setFormData((prev) => {
      const nextParts = [...prev.spareParts];
      const updatedRow = { ...nextParts[index], [field]: value };
      const qty = Number(field === 'quantity' ? value : updatedRow.quantity) || 1;
      const unitPrice = Number(field === 'unitPrice' ? value : updatedRow.unitPrice) || 0;

      updatedRow.amount = Math.round(qty * unitPrice);
      nextParts[index] = updatedRow;
      return { ...prev, spareParts: nextParts };
    });
  };

  // Section F: Billing Summary Automatic Recalculation
  // Automatically calculate subtotals, discount, tax and grand total!
  useEffect(() => {
    let sSubtotal = 0;
    formData.services.forEach((s) => {
      const q = Number(s.quantity) || 1;
      const r = Number(s.rate) || 0;
      sSubtotal += q * r;
    });

    let pSubtotal = 0;
    formData.spareParts.forEach((p) => {
      const q = Number(p.quantity) || 1;
      const up = Number(p.unitPrice) || 0;
      pSubtotal += q * up;
    });

    const grossTotal = sSubtotal + pSubtotal;
    const discount = Math.max(0, Number(formData.discountAmount) || 0);
    const taxableAmount = Math.max(0, grossTotal - discount);
    const taxRate = Math.max(0, Number(formData.taxPercentage ?? 18) || 0);
    const totalTax = taxableAmount * (taxRate / 100);

    const cgst = Math.round((totalTax / 2) * 100) / 100;
    const sgst = Math.round((totalTax / 2) * 100) / 100;
    const igst = 0;

    const rawGrandTotal = taxableAmount + totalTax;
    const roundedGrandTotal = Math.round(rawGrandTotal);
    const roundOff = Math.round((roundedGrandTotal - rawGrandTotal) * 100) / 100;

    setFormData((prev) => ({
      ...prev,
      serviceSubtotal: sSubtotal,
      sparePartsSubtotal: pSubtotal,
      grossTotal,
      taxableAmount,
      cgst,
      sgst,
      igst,
      roundOff,
      grandTotal: roundedGrandTotal,
      totalAmount: roundedGrandTotal,
      amountPaid: roundedGrandTotal,
      balanceAmount: 0
    }));
  }, [formData.services, formData.spareParts, formData.discountAmount, formData.taxPercentage]);

  // Handle Save / Confirm Invoice
  const handleConfirmInvoice = (e) => {
    e.preventDefault();
    if (!formData.customer?.name?.trim() || !formData.customer?.phone?.trim()) {
      alert('Please fill in Mobile Number and Customer Name.');
      return;
    }
    if (formData.customer.phone.replace(/\D/g, '').length !== 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!formData.vehicle?.regNumber?.trim()) {
      alert('Please fill in Vehicle Number (e.g. TS 09 EA 4589).');
      return;
    }

    const cleanServices = formData.services.filter((s) => s.serviceId || s.name?.trim());
    const cleanParts = formData.spareParts.filter((p) => p.partId || p.name?.trim());

    if (cleanServices.length === 0 && cleanParts.length === 0) {
      alert('Please select at least one service or product item.');
      return;
    }

    const payload = {
      ...formData,
      services: cleanServices,
      spareParts: cleanParts
    };

    // Save
    let finalizedInvoice;
    if (invoiceToEdit) {
      updateInvoice(invoiceToEdit.id, payload);
      finalizedInvoice = { ...payload, id: invoiceToEdit.id };
    } else {
      finalizedInvoice = addInvoice(payload);
    }

    setIsInvoiceModalOpen(false);

    // Also open the printable view modal for direct viewing / printing!
    setSelectedInvoiceForView(finalizedInvoice);
  };

  const isExistingCustomerSelected = Boolean(formData.customerId);

  const filteredServiceList = services.filter((s) => {
    const q = serviceSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.id && s.id.toLowerCase().includes(q))
    );
  });

  const filteredPartList = spareParts.filter((p) => {
    const q = partSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.brand && p.brand.toLowerCase().includes(q)) ||
      (p.partNumber && p.partNumber.toLowerCase().includes(q))
    );
  });

  if (!isInvoiceModalOpen) return null;

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', padding: '24px 32px 64px' }}>
      {/* Top Navigation & Breadcrumbs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <button
          type="button"
          onClick={() => setIsInvoiceModalOpen(false)}
          className="btn-outline"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 18px',
            fontSize: '0.86rem',
            fontWeight: 700,
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#ffffff'
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Invoices List</span>
        </button>

        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.74rem', color: 'var(--gold-600)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Luxury Billing System • Sections A to F
          </span>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-primary)' }}>
            {invoiceToEdit ? `Edit Invoice #${formData.invoiceNumber}` : 'Create New Invoice'}
          </h2>
        </div>
      </div>

      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 'var(--radius-lg)',
          border: '1.5px solid var(--border-gold)',
          boxShadow: 'var(--shadow-md)',
          overflow: 'visible'
        }}
      >
        {/* Form Header Banner */}
        <div
          style={{
            padding: '18px 28px',
            borderBottom: '1.5px solid var(--border-gold)',
            borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #ffffff 0%, #fdfbf7 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ReceiptText size={22} color="var(--gold-500)" />
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                {invoiceToEdit ? `Modify Invoice #${formData.invoiceNumber}` : 'New Customer Work Order & Tax Invoice'}
              </h3>
              <span style={{ fontSize: '0.74rem', color: 'var(--gold-600)', fontWeight: 700 }}>
                Automatic tax calculations, product catalog sync & multi-service billing
              </span>
            </div>
          </div>
        </div>

        {/* Invoice Form */}
        <form onSubmit={handleConfirmInvoice}>
          <div style={{ padding: '28px 32px' }}>
            {/* SECTION A: INVOICE INFORMATION */}
          <div style={{ marginBottom: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                A. Invoice Information
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>
                  Invoice Number (Auto-generated) *
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.invoiceNumber}
                  onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>
                  Invoice Date *
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>

          {/* SECTION B & C: CUSTOMER & VEHICLE INFORMATION */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '22px', marginBottom: '24px' }}>
            {/* Section B: Customer Information */}
            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#fdfbf7', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                    B. Customer Information
                  </span>
                  {isExistingCustomerSelected && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: '#d1fae5',
                        color: '#065f46'
                      }}
                    >
                      Existing Customer
                    </span>
                  )}
                </div>
                <User size={16} color="var(--gold-500)" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="form-input"
                    value={formData.customer.phone}
                    onChange={(e) => handleCustomerPhoneChange(e.target.value)}
                    placeholder="Enter 10-digit mobile no..."
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    <span>Customer Name *</span>
                    {isExistingCustomerSelected && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.66rem', color: 'var(--gold-600)', fontWeight: 700 }}>
                        <Lock size={10} />
                        <span>Locked</span>
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.customer.name}
                    readOnly={isExistingCustomerSelected}
                    onChange={(e) => {
                      if (!isExistingCustomerSelected) {
                        setFormData({ ...formData, customer: { ...formData.customer, name: e.target.value } });
                      }
                    }}
                    placeholder="Full Name"
                    title={isExistingCustomerSelected ? 'Existing customer name is locked' : ''}
                    style={{
                      backgroundColor: isExistingCustomerSelected ? '#f1f5f9' : undefined,
                      cursor: isExistingCustomerSelected ? 'not-allowed' : undefined,
                      color: isExistingCustomerSelected ? 'var(--text-secondary)' : undefined
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                  Billing Address
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.customer.address}
                  onChange={(e) => setFormData({ ...formData, customer: { ...formData.customer, address: e.target.value } })}
                  placeholder="Address"
                />
              </div>
            </div>

            {/* Section C: Vehicle Information (Manual Entry) */}
            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#fdfbf7', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                  C. Vehicle Information
                </span>
                <Car size={16} color="var(--gold-500)" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    Vehicle Number (Reg) *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.vehicle.regNumber}
                    onChange={(e) => setFormData({ ...formData, vehicle: { ...formData.vehicle, regNumber: e.target.value.toUpperCase() } })}
                    placeholder="TS 09 EA 4589"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    Brand / Make
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.vehicle.brand}
                    onChange={(e) => setFormData({ ...formData, vehicle: { ...formData.vehicle, brand: e.target.value } })}
                    placeholder="e.g. Mercedes-Benz"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    Model
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.vehicle.model}
                    onChange={(e) => setFormData({ ...formData, vehicle: { ...formData.vehicle, model: e.target.value } })}
                    placeholder="e.g. E-Class E 220d"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>
                    Current Odometer Reading
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.vehicle.odometer}
                    onChange={(e) => setFormData({ ...formData, vehicle: { ...formData.vehicle, odometer: e.target.value } })}
                    placeholder="e.g. 34,500 km"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION D: SERVICE DETAILS (Dynamic Multi-Row) */}
          <div style={{ marginBottom: '24px', borderTop: '1.5px solid var(--border-subtle)', paddingTop: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wrench size={18} color="var(--gold-500)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                  D. Service Details (Labor & Operations)
                </span>
              </div>

              {formData.services.length === 0 && (
                <button
                  type="button"
                  onClick={() => handleAddServiceRow()}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-gold)',
                    backgroundColor: 'var(--gold-100)',
                    color: 'var(--gold-600)',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Plus size={14} />
                  <span>Add Service</span>
                </button>
              )}
            </div>

            <div style={{ overflow: 'visible' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fbf9f5', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 12px', minWidth: '300px' }}>Service Name</th>
                    <th style={{ padding: '10px 12px', width: '90px' }}>Quantity</th>
                    <th style={{ padding: '10px 12px', width: '130px' }}>Rate (₹)</th>
                    <th style={{ padding: '10px 12px', width: '190px' }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.services.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        No services added yet. Click &quot;Add Service&quot; above to select a service.
                      </td>
                    </tr>
                  ) : (
                    formData.services.map((row, index) => {
                      const isDropdownOpen = openServiceDropdownIndex === index;
                      return (
                        <tr key={row.id || index} style={{ borderBottom: '1px solid #f5f3ed' }}>
                          <td style={{ padding: '8px 10px', position: 'relative' }}>
                            <div data-service-dropdown="true" style={{ position: 'relative' }}>
                              <div
                                onClick={() => {
                                  setOpenPartDropdownIndex(null);
                                  if (!isDropdownOpen) setServiceSearchQuery('');
                                  setOpenServiceDropdownIndex(index);
                                }}
                                style={{
                                  backgroundColor: '#ffffff',
                                  borderRadius: '8px',
                                  border: isDropdownOpen ? '2px solid #2563eb' : '1px solid var(--border-subtle)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  height: '38px',
                                  padding: '0 10px',
                                  gap: '6px'
                                }}
                              >
                                <input
                                  type="text"
                                  value={
                                    isDropdownOpen
                                      ? serviceSearchQuery
                                      : row.name
                                        ? `${row.name} (₹${Number(row.rate || 0).toLocaleString('en-IN')})`
                                        : ''
                                  }
                                  onFocus={() => {
                                    setOpenPartDropdownIndex(null);
                                    setServiceSearchQuery('');
                                    setOpenServiceDropdownIndex(index);
                                  }}
                                  onChange={(e) => {
                                    setServiceSearchQuery(e.target.value);
                                    if (!isDropdownOpen) setOpenServiceDropdownIndex(index);
                                  }}
                                  placeholder="Type service name..."
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    border: 'none',
                                    outline: 'none',
                                    backgroundColor: 'transparent',
                                    fontSize: '0.84rem',
                                    fontFamily: 'var(--font-sans)',
                                    color: 'var(--text-primary)',
                                    fontWeight: row.name && !isDropdownOpen ? 600 : 400
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenPartDropdownIndex(null);
                                    if (!isDropdownOpen) setServiceSearchQuery('');
                                    setOpenServiceDropdownIndex(isDropdownOpen ? null : index);
                                  }}
                                  aria-label="Toggle service list"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 0,
                                      height: 0,
                                      borderLeft: '4.5px solid transparent',
                                      borderRight: '4.5px solid transparent',
                                      borderBottom: isDropdownOpen ? '5.5px solid #64748b' : 'none',
                                      borderTop: isDropdownOpen ? 'none' : '5.5px solid #64748b'
                                    }}
                                  />
                                </button>
                              </div>

                              {isDropdownOpen && (
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: 'calc(100% + 4px)',
                                    left: 0,
                                    right: 0,
                                    zIndex: 130,
                                    backgroundColor: '#ffffff',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                                    overflow: 'hidden'
                                  }}
                                >
                                  {/* Exactly 7 rows visible (7 * 42px = 294px); remaining items scroll below */}
                                  <div style={{ maxHeight: '294px', overflowY: 'auto' }}>
                                    {filteredServiceList.length === 0 ? (
                                      <div style={{ padding: '14px 16px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                                        No matching services found.
                                      </div>
                                    ) : (
                                      filteredServiceList.map((s) => {
                                        const isSelected = s.id === row.serviceId;
                                        return (
                                          <div
                                            key={s.id}
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleServiceSelect(index, s.id);
                                            }}
                                            style={{
                                              height: '42px',
                                              boxSizing: 'border-box',
                                              padding: '0 14px',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'space-between',
                                              gap: '8px',
                                              cursor: 'pointer',
                                              backgroundColor: isSelected ? '#f1f5f9' : '#ffffff'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.backgroundColor = '#f3f4f6';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.backgroundColor = isSelected ? '#f1f5f9' : '#ffffff';
                                            }}
                                          >
                                            <span
                                              style={{
                                                fontWeight: isSelected ? 600 : 400,
                                                fontSize: '0.86rem',
                                                color: '#1e293b',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace: 'nowrap'
                                              }}
                                            >
                                              {s.name}
                                            </span>
                                            <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--gold-600)', whiteSpace: 'nowrap' }}>
                                              ₹{Number(s.price || 0).toLocaleString('en-IN')}
                                            </span>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              className="form-input table-input no-spinner"
                              value={row.quantity}
                              onChange={(e) => handleServiceFieldChange(index, 'quantity', e.target.value)}
                              min="1"
                              style={{ height: '38px', padding: '6px 8px', fontSize: '0.85rem', textAlign: 'center' }}
                            />
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              className="form-input table-input no-spinner"
                              value={row.rate}
                              onChange={(e) => handleServiceFieldChange(index, 'rate', e.target.value)}
                              min="0"
                              style={{ height: '38px', padding: '6px 8px', fontSize: '0.85rem', textAlign: 'right' }}
                            />
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span style={{ fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                {formatCurrency(row.amount)}
                              </span>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleAddServiceRow(index)}
                                  title="Add New Service Row"
                                  style={{
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--border-gold)',
                                    backgroundColor: 'var(--gold-100)',
                                    color: 'var(--gold-600)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Plus size={15} />
                                </button>
                                {formData.services.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveServiceRow(index)}
                                    title="Remove Service Row"
                                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION E: PRODUCT DETAILS (Dynamic Multi-Row) */}
          <div style={{ marginBottom: '24px', borderTop: '1.5px solid var(--border-subtle)', paddingTop: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={18} color="var(--gold-500)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                  E. Products & Materials Details
                </span>
              </div>

              {formData.spareParts.length === 0 && (
                <button
                  type="button"
                  onClick={() => handleAddSparePartRow()}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-gold)',
                    backgroundColor: 'var(--gold-100)',
                    color: 'var(--gold-600)',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Plus size={14} />
                  <span>Add Product</span>
                </button>
              )}
            </div>

            <div style={{ overflow: 'visible' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fbf9f5', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 12px', minWidth: '280px' }}>Product Details</th>
                    <th style={{ padding: '10px 12px', width: '140px' }}>Part Number</th>
                    <th style={{ padding: '10px 12px', width: '90px' }}>Quantity</th>
                    <th style={{ padding: '10px 12px', width: '130px' }}>Unit Price (₹)</th>
                    <th style={{ padding: '10px 12px', width: '190px' }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.spareParts.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        No products added yet. Click &quot;Add Product&quot; above to select from inventory.
                      </td>
                    </tr>
                  ) : (
                    formData.spareParts.map((row, index) => {
                      const matchedPart = spareParts.find((p) => p.id === row.partId);
                      const isDropdownOpen = openPartDropdownIndex === index;
                      return (
                        <tr key={row.id || index} style={{ borderBottom: '1px solid #f5f3ed' }}>
                          <td style={{ padding: '8px 10px', position: 'relative' }}>
                            <div data-part-dropdown="true" style={{ position: 'relative' }}>
                              <div
                                onClick={() => {
                                  setOpenServiceDropdownIndex(null);
                                  if (!isDropdownOpen) setPartSearchQuery('');
                                  setOpenPartDropdownIndex(index);
                                }}
                                style={{
                                  backgroundColor: '#ffffff',
                                  borderRadius: '8px',
                                  border: isDropdownOpen ? '2px solid #2563eb' : '1px solid var(--border-subtle)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  height: '38px',
                                  padding: '0 10px',
                                  gap: '6px'
                                }}
                              >
                                <input
                                  type="text"
                                  value={
                                    isDropdownOpen
                                      ? partSearchQuery
                                      : row.name
                                        ? `${row.name}${matchedPart ? ` (${matchedPart.brand})` : ''}`
                                        : ''
                                  }
                                  onFocus={() => {
                                    setOpenServiceDropdownIndex(null);
                                    setPartSearchQuery('');
                                    setOpenPartDropdownIndex(index);
                                  }}
                                  onChange={(e) => {
                                    setPartSearchQuery(e.target.value);
                                    if (!isDropdownOpen) setOpenPartDropdownIndex(index);
                                  }}
                                  placeholder="Type product name..."
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    border: 'none',
                                    outline: 'none',
                                    backgroundColor: 'transparent',
                                    fontSize: '0.84rem',
                                    fontFamily: 'var(--font-sans)',
                                    color: 'var(--text-primary)',
                                    fontWeight: row.name && !isDropdownOpen ? 600 : 400
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenServiceDropdownIndex(null);
                                    if (!isDropdownOpen) setPartSearchQuery('');
                                    setOpenPartDropdownIndex(isDropdownOpen ? null : index);
                                  }}
                                  aria-label="Toggle product list"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 0,
                                      height: 0,
                                      borderLeft: '4.5px solid transparent',
                                      borderRight: '4.5px solid transparent',
                                      borderBottom: isDropdownOpen ? '5.5px solid #64748b' : 'none',
                                      borderTop: isDropdownOpen ? 'none' : '5.5px solid #64748b'
                                    }}
                                  />
                                </button>
                              </div>

                              {isDropdownOpen && (
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: 'calc(100% + 4px)',
                                    left: 0,
                                    right: 0,
                                    zIndex: 130,
                                    backgroundColor: '#ffffff',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                                    overflow: 'hidden'
                                  }}
                                >
                                  {/* Exactly 7 rows visible (7 * 42px = 294px); remaining items scroll below */}
                                  <div style={{ maxHeight: '294px', overflowY: 'auto' }}>
                                    {filteredPartList.length === 0 ? (
                                      <div style={{ padding: '14px 16px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                                        No matching products found.
                                      </div>
                                    ) : (
                                      filteredPartList.map((p) => {
                                        const isSelected = p.id === row.partId;
                                        return (
                                          <div
                                            key={p.id}
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleSparePartSelect(index, p.id);
                                            }}
                                            style={{
                                              height: '42px',
                                              boxSizing: 'border-box',
                                              padding: '0 14px',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'space-between',
                                              gap: '8px',
                                              cursor: 'pointer',
                                              backgroundColor: isSelected ? '#f1f5f9' : '#ffffff'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.backgroundColor = '#f3f4f6';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.backgroundColor = isSelected ? '#f1f5f9' : '#ffffff';
                                            }}
                                          >
                                            <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span
                                                style={{
                                                  fontWeight: isSelected ? 600 : 400,
                                                  fontSize: '0.85rem',
                                                  color: '#1e293b',
                                                  overflow: 'hidden',
                                                  textOverflow: 'ellipsis',
                                                  whiteSpace: 'nowrap'
                                                }}
                                              >
                                                {p.name}
                                              </span>
                                              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                ({p.brand})
                                              </span>
                                            </div>
                                            <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--gold-600)', whiteSpace: 'nowrap' }}>
                                              ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN')}
                                            </span>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>

                            {matchedPart && (
                              <div style={{ fontSize: '0.7rem', color: matchedPart.availableQuantity <= 5 ? '#dc2626' : '#059669', marginTop: '3px', fontWeight: 600 }}>
                                Available Stock: {matchedPart.availableQuantity} units
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="text"
                              className="form-input table-input"
                              value={row.partNumber}
                              onChange={(e) => handleSparePartFieldChange(index, 'partNumber', e.target.value)}
                              placeholder="PN-1234"
                              style={{ height: '38px', padding: '6px 8px', fontSize: '0.85rem' }}
                            />
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              className="form-input table-input no-spinner"
                              value={row.quantity}
                              onChange={(e) => handleSparePartFieldChange(index, 'quantity', e.target.value)}
                              min="1"
                              style={{ height: '38px', padding: '6px 8px', fontSize: '0.85rem', textAlign: 'center' }}
                            />
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              className="form-input table-input no-spinner"
                              value={row.unitPrice}
                              onChange={(e) => handleSparePartFieldChange(index, 'unitPrice', e.target.value)}
                              min="0"
                              style={{ height: '38px', padding: '6px 8px', fontSize: '0.85rem', textAlign: 'right' }}
                            />
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span style={{ fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                {formatCurrency(row.amount)}
                              </span>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleAddSparePartRow(index)}
                                  title="Add New Product Row"
                                  style={{
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--border-gold)',
                                    backgroundColor: 'var(--gold-100)',
                                    color: 'var(--gold-600)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Plus size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSparePartRow(index)}
                                  title="Remove Product Row"
                                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION F: BILLING SUMMARY (Discount & Tax Applied Here) */}
          <div style={{ borderTop: '1.5px solid var(--border-subtle)', paddingTop: '20px' }}>
            <div style={{ padding: '20px 24px', borderRadius: '10px', backgroundColor: '#fdfbf7', border: '1.5px solid var(--border-gold)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Calculator size={18} color="var(--gold-500)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--gold-600)', letterSpacing: '1px' }}>
                  F. Billing Summary
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', alignItems: 'start' }}>
                {/* Discount & Tax Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                      Overall Discount (₹)
                    </label>
                    <input
                      type="number"
                      className="form-input no-spinner"
                      value={formData.discountAmount}
                      onChange={(e) => setFormData({ ...formData, discountAmount: e.target.value })}
                      min="0"
                      placeholder="0"
                      style={{ height: '38px', fontSize: '0.86rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                      Tax / GST Charge (%)
                    </label>
                    <select
                      className="form-input"
                      value={formData.taxPercentage ?? 18}
                      onChange={(e) => setFormData({ ...formData, taxPercentage: Number(e.target.value) })}
                      style={{ height: '38px', fontSize: '0.86rem', backgroundColor: '#ffffff' }}
                    >
                      <option value={0}>0% (No Tax)</option>
                      <option value={5}>5% GST (2.5% CGST + 2.5% SGST)</option>
                      <option value={12}>12% GST (6% CGST + 6% SGST)</option>
                      <option value={18}>18% GST (9% CGST + 9% SGST)</option>
                      <option value={28}>28% GST (14% CGST + 14% SGST)</option>
                    </select>
                  </div>
                </div>

                {/* Calculated Totals */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.86rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Service Subtotal:</span>
                    <strong>{formatCurrency(formData.serviceSubtotal)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Products Subtotal:</span>
                    <strong>{formatCurrency(formData.sparePartsSubtotal)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-primary)', borderTop: '1px dashed #e5e0d4', paddingTop: '6px' }}>
                    <span>Gross Total:</span>
                    <strong>{formatCurrency(formData.grossTotal)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                    <span>Discount Allowed:</span>
                    <strong>- {formatCurrency(Number(formData.discountAmount) || 0)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', borderTop: '1px dashed #e5e0d4', paddingTop: '6px' }}>
                    <span>Taxable Amount:</span>
                    <strong>{formatCurrency(formData.taxableAmount)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <span>CGST ({(Number(formData.taxPercentage ?? 18)) / 2}%):</span>
                    <span>{formatCurrency(formData.cgst)}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <span>SGST ({(Number(formData.taxPercentage ?? 18)) / 2}%):</span>
                    <span>{formatCurrency(formData.sgst)}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <span>Round Off:</span>
                    <span>{formatCurrency(formData.roundOff)}</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '2px solid var(--gold-500)',
                      paddingTop: '10px',
                      marginTop: '6px'
                    }}
                  >
                    <span style={{ fontSize: '1.08rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                      Grand Total:
                    </span>
                    <span style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--gold-600)', fontFamily: 'var(--font-display)' }}>
                      {formatCurrency(formData.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

          {/* Action Bar at the bottom */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '18px 32px',
              backgroundColor: '#fdfbf7',
              borderTop: '1.5px solid var(--border-gold)',
              borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
              boxShadow: '0 -2px 10px rgba(0, 0, 0, 0.03)'
            }}
          >
            <button
              type="button"
              onClick={() => setIsInvoiceModalOpen(false)}
              className="btn-outline"
              style={{ padding: '10px 24px', fontSize: '0.88rem' }}
            >
              Cancel & Discard
            </button>

            <button
              type="submit"
              className="btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 28px',
                fontSize: '0.9rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-md)',
                background: 'var(--gold-shimmer)',
                color: '#ffffff',
                border: 'none',
                boxShadow: 'var(--shadow-gold)',
                cursor: 'pointer'
              }}
            >
              <Check size={18} />
              <span>Save & Generate Invoice</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
