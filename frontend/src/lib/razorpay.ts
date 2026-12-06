import { documentsService } from '@/services/documents.service';
import { paymentsService } from '@/services/payments.service';
import { getAuth } from '@/lib/api';

/** Razorpay's checkout script is loaded only when the user starts a payment. */
export function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Pay for a saved document order.
 *  1. the server creates the Razorpay order from the plan price in the database
 *  2. the customer pays in the Razorpay window
 *  3. the server verifies the signature and only then marks the order paid
 * Resolves 'paid' or 'dismissed' (window closed); rejects when payment or verification fails.
 */
export async function payDocumentOrder(order: { id: number; orderNo: string; serviceName: string; contactEmail?: string; contactPhone?: string }): Promise<'paid' | 'dismissed'> {
  const rzp = await documentsService.pay(order.id);
  const ready = await loadRazorpay();
  if (!ready || !window.Razorpay) {
    throw new Error('The payment window could not load. Please check your connection and try again.');
  }
  const user = getAuth().user;

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay!({
      key: rzp.keyId,
      amount: rzp.amount,
      currency: rzp.currency || 'INR',
      name: 'Expotrade Live',
      description: `${order.serviceName} (${order.orderNo})`,
      order_id: rzp.orderId,
      prefill: { email: order.contactEmail || user?.email || '', contact: order.contactPhone || user?.phone || '' },
      notes: { docOrderId: String(order.id), source: 'web' },
      theme: { color: '#206644' },
      handler: async (response: any) => {
        try {
          await paymentsService.verify({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve('paid');
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => resolve('dismissed') },
    });
    checkout.on('payment.failed', (response: any) => {
      reject(new Error(response?.error?.description || 'Razorpay declined the payment. No money was deducted.'));
    });
    checkout.open();
  });
}
