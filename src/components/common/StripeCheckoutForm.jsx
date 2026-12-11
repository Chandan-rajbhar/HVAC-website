import React, { useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Lock, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { getStripePromise, isStripeConfigured } from '../../lib/stripeClient';

const InnerPaymentForm = ({
  submitLabel = 'Pay $200.00 Reservation Deposit',
  processingLabel = 'Confirming payment...',
  billingName = '',
  billingEmail = '',
  onSuccess,
  onError,
  disabled = false,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || submitting || disabled) return;

    setSubmitting(true);
    setLocalError('');
    onError?.('');

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.href,
          ...(billingName || billingEmail
            ? {
                payment_method_data: {
                  billing_details: {
                    ...(billingName ? { name: billingName } : {}),
                    ...(billingEmail ? { email: billingEmail } : {}),
                  },
                },
              }
            : {}),
        },
        redirect: 'if_required',
      });

      if (error) {
        const msg = error.message || 'Payment could not be completed.';
        setLocalError(msg);
        onError?.(msg);
        setSubmitting(false);
        return;
      }

      if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing')) {
        await onSuccess?.(paymentIntent);
        return;
      }

      const fallbackMsg = 'Payment authorization was not completed. Please try again.';
      setLocalError(fallbackMsg);
      onError?.(fallbackMsg);
    } catch (err) {
      const msg = err?.message || 'Unexpected Stripe checkout error.';
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-slate-200 dark:border-white/10 p-3.5">
        <PaymentElement
          options={{
            layout: 'tabs',
            wallets: {
              applePay: 'auto',
              googlePay: 'auto',
              link: 'never',
            },
          }}
        />
      </div>

      {localError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>Secured by Stripe · 256-bit TLS encryption</span>
        </span>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!stripe || !elements || submitting || disabled}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-60 disabled:cursor-not-allowed active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{processingLabel}</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5" />
              <span>{submitLabel}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
  
export const StripeCheckoutForm = ({
  clientSecret,
  submitLabel,
  processingLabel,
  billingName,
  billingEmail,
  onSuccess,
  onError,
  disabled,
}) => {
  const stripePromise = getStripePromise();

  if (!isStripeConfigured || !stripePromise) {
    return (
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300">
        Stripe publishable key (<code>VITE_STRIPE_PUBLISHABLE_KEY</code>) is not configured in <code>website/.env</code>.
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="p-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Initializing secure Stripe session...</span>
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: 'stripe',
          variables: {
            colorPrimary: '#7E8056',
            borderRadius: '10px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          },
        },
      }}
    >
      <InnerPaymentForm
        submitLabel={submitLabel}
        processingLabel={processingLabel}
        billingName={billingName}
        billingEmail={billingEmail}
        onSuccess={onSuccess}
        onError={onError}
        disabled={disabled}
      />
    </Elements>
  );
};
