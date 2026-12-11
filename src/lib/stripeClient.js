import { loadStripe } from '@stripe/stripe-js';
import { supabase, isSupabaseConfigured } from './supabaseClient';

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim() || '';

export const isStripeConfigured = Boolean(publishableKey);

let stripePromiseCache = null;

export function getStripePromise() {
  if (!publishableKey) return null;
  if (!stripePromiseCache) {
    stripePromiseCache = loadStripe(publishableKey);
  }
  return stripePromiseCache;
}

export async function createStripePaymentIntent({
  reservationId,
  customerId = null,
  paymentType = 'Deposit',
  channel = 'website',
  payerName = '',
  payerEmail = '',
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured for Stripe payments.');
  }

  const { data, error } = await supabase.functions.invoke('create-payment-intent', {
    body: {
      reservationId,
      customerId,
      paymentType,
      channel,
      payerName,
      payerEmail,
    },
  });

  if (error) {
    throw new Error(error.message || 'Unable to initialize Stripe checkout.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  if (!data?.clientSecret) {
    throw new Error('Stripe client secret was not returned by the server.');
  }

  return data;
}

export async function confirmStripePayment({ paymentIntentId }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('confirm-stripe-payment', {
    body: { paymentIntentId },
  });

  if (error) {
    throw new Error(error.message || 'Unable to verify Stripe payment.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}
