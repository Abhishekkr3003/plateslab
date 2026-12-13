import {LICENSE_API_BASE, PRICE_DISPLAY} from './config.js';

const $ = id => document.getElementById(id);
const base = LICENSE_API_BASE.replace(/\/+$/, '');
const buy = $('buy-button');
const recover = $('recover-button');
document.querySelectorAll('[data-price]').forEach(node => { node.textContent = PRICE_DISPLAY; });
buy.textContent = `Buy Pro — ${PRICE_DISPLAY}`;
let checkoutScript;

async function api(path, body) {
  const response = await fetch(`${base}/api/${path}`, {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body), credentials: 'omit', cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again or email support.');
  return result;
}

function showLicense(license) {
  if (typeof license !== 'string' || !license.startsWith('PLPRO1.')) {
    throw new Error('Key delivery failed. Please recover your key or contact support.');
  }
  $('license-key').value = license;
  $('license-result').hidden = false;
  $('license-heading').focus();
}

function loadCheckout() {
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => {
      checkoutScript = undefined;
      script.remove();
      reject(new Error('Checkout could not load. Check your connection and try again.'));
    };
    document.head.append(script);
  });
  return checkoutScript;
}

if (base) {
  buy.disabled = false;
  recover.disabled = false;
  $('availability').textContent = 'Secure payment via Razorpay. Your license works offline afterwards.';
}

$('purchase-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!base || buy.disabled) return;
  buy.disabled = true;
  $('purchase-status').textContent = 'Opening secure checkout…';
  try {
    await loadCheckout();
    const order = await api('order', {currency: 'INR'});
    const checkout = new window.Razorpay({
      key: order.key_id, order_id: order.order_id, amount: order.amount,
      currency: order.currency, name: 'Plates Lab Pro', description: 'Pro — one-time license',
      prefill: {email: $('purchase-email').value.trim()},
      readonly: {email: true},
      modal: {ondismiss() {
        buy.disabled = false;
        $('purchase-status').textContent = 'Checkout closed. If charged, use Recover my key before paying again.';
      }},
      async handler(result) {
        const paymentId = result.razorpay_payment_id;
        $('purchase-status').textContent = `Verifying payment ${paymentId}…`;
        try {
          const response = await api('verify', {
            razorpay_order_id: result.razorpay_order_id,
            razorpay_payment_id: paymentId,
            razorpay_signature: result.razorpay_signature,
          });
          showLicense(response.license);
          $('purchase-status').textContent = `Payment ${paymentId} verified. Keep your receipt and key.`;
        } catch {
          $('payment-id').value = paymentId;
          $('purchase-status').textContent =
            `Payment ${paymentId} received, but key delivery needs another attempt. Use Recover my key or email support; do not pay again.`;
        } finally {
          buy.disabled = false;
        }
      },
    });
    checkout.on('payment.failed', () => {
      $('purchase-status').textContent = 'Payment was not completed. If charged, recover your key or contact support before retrying.';
      buy.disabled = false;
    });
    checkout.open();
  } catch (error) {
    $('purchase-status').textContent = error.message || 'Checkout unavailable. Please email support.';
    buy.disabled = false;
  }
});

$('recovery-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!base || recover.disabled) return;
  recover.disabled = true;
  $('recovery-status').textContent = 'Checking your payment…';
  try {
    const response = await api('recover', {
      payment_id: $('payment-id').value.trim(),
      email: $('recovery-email').value.trim(),
    });
    showLicense(response.license);
    $('recovery-status').textContent = 'Your key is ready. Keep a private copy.';
  } catch {
    $('recovery-status').textContent = 'Unable to recover a key. Check your payment ID and receipt email, or contact heykabhi@gmail.com.';
  } finally {
    recover.disabled = false;
  }
});

$('copy-button').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('license-key').value);
    $('purchase-status').textContent = 'Key copied.';
  } catch {
    $('license-key').focus();
    $('license-key').select();
    $('purchase-status').textContent = 'Select and copy the key above using your browser.';
  }
});
