export interface SubscriptionReceipt {
  id: string;
  inmobiliaria_nombre: string;
  vencimiento: string | null;
  moneda: string;
  monto: string;
  conceptos: { nombre: string; importe: string }[] | null;
  mercadopago_id: string;
  pagado_en: string;
}

export function formatReceiptAmount(amount: string, currency: string) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency }).format(Number(amount));
}

export function formatReceiptDate(date: string) {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(date));
}

export async function downloadSubscriptionReceipt(receipt: SubscriptionReceipt) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const document = new jsPDF();
  document.setFontSize(21);
  document.text('Zonatia', 15, 23);
  document.setFontSize(14);
  document.text('Recibo de suscripción', 15, 33);
  document.setFontSize(10);
  document.text([
    `Referencia: ${receipt.id}`,
    ...document.splitTextToSize(`Inmobiliaria: ${receipt.inmobiliaria_nombre}`, 178),
    `Fecha de pago: ${formatReceiptDate(receipt.pagado_en)}`,
    ...(receipt.vencimiento ? [`Vencimiento del abono pagado: ${formatReceiptDate(receipt.vencimiento)}`] : []),
    `Operación de Mercado Pago: ${receipt.mercadopago_id}`,
    'Comprobante interno de pago',
  ], 15, 44);

  autoTable(document, {
    startY: 78 + Math.max(0, document.splitTextToSize(receipt.inmobiliaria_nombre, 155).length - 1) * 5,
    head: [['Concepto', `Importe (${receipt.moneda})`]],
    body: (receipt.conceptos ?? [{ nombre: 'Abono registrado sin desglose', importe: receipt.monto }])
      .map(item => [item.nombre, formatReceiptAmount(item.importe, receipt.moneda)]),
    foot: [['Total pagado', formatReceiptAmount(receipt.monto, receipt.moneda)]],
    showFoot: 'lastPage',
    columnStyles: { 1: { halign: 'right' } },
  });
  document.save(`zonatia-recibo-${receipt.id}.pdf`);
}
