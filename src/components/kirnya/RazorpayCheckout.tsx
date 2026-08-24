import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { RazorpaySession } from '@/api/payments';

export type RazorpayPrefill = {
  name?: string;
  email?: string;
  contact?: string;
};

export type RazorpaySuccess = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type CheckoutRequest = RazorpaySession & {
  name?: string;
  description?: string;
  prefill?: RazorpayPrefill;
};

type RazorpayWindow = {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
  };
};

function buildCheckoutHtml(request: CheckoutRequest) {
  const options = {
    key: request.key,
    amount: String(request.amountPaise),
    currency: request.currency || 'INR',
    name: request.name || 'Kirnya',
    description: request.description || 'Order payment',
    order_id: request.razorpayOrderId,
    prefill: request.prefill || {},
    theme: { color: '#22d3ee' },
    modal: { ondismiss: null },
  };
  const payload = JSON.stringify(options).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>html,body{margin:0;background:#0c0c0c;height:100%;}</style>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  </head>
  <body>
    <script>
      var options = ${payload};
      options.handler = function (response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'success', ...response }));
      };
      options.modal = {
        ondismiss: function () {
          window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'dismissed' }));
        }
      };
      var rzp = new Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          event: 'failed',
          message: resp && resp.error && resp.error.description ? resp.error.description : 'Payment failed'
        }));
      });
      rzp.open();
    </script>
  </body>
</html>`;
}

function loadWebCheckout(request: CheckoutRequest) {
  return new Promise<RazorpaySuccess>((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Razorpay is unavailable on this platform'));
      return;
    }

    const start = () => {
      const Razorpay = (window as unknown as RazorpayWindow).Razorpay;
      if (!Razorpay) {
        reject(new Error('Razorpay failed to load'));
        return;
      }

      const checkout = new Razorpay({
        key: request.key,
        amount: String(request.amountPaise),
        currency: request.currency || 'INR',
        name: request.name || 'Kirnya',
        description: request.description || 'Order payment',
        order_id: request.razorpayOrderId,
        prefill: request.prefill || {},
        theme: { color: '#22d3ee' },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled')),
        },
        handler: (response: RazorpaySuccess) => resolve(response),
      });

      checkout.on('payment.failed', (resp) => {
        reject(new Error(resp.error?.description || 'Payment failed'));
      });
      checkout.open();
    };

    if ((window as unknown as RazorpayWindow).Razorpay) {
      start();
      return;
    }

    const existing = document.querySelector('script[data-kirnya-razorpay="1"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', start, { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.kirnyaRazorpay = '1';
    script.onload = start;
    script.onerror = () => reject(new Error('Failed to load Razorpay'));
    document.body.appendChild(script);
  });
}

function RazorpayCheckoutModal({
  request,
  onSuccess,
  onCancel,
}: {
  request: CheckoutRequest;
  onSuccess: (payload: RazorpaySuccess) => void;
  onCancel: (reason?: string) => void;
}) {
  const finished = useRef(false);

  const finishSuccess = useCallback(
    (payload: RazorpaySuccess) => {
      if (finished.current) return;
      finished.current = true;
      onSuccess(payload);
    },
    [onSuccess]
  );

  const finishCancel = useCallback(
    (reason?: string) => {
      if (finished.current) return;
      finished.current = true;
      onCancel(reason);
    },
    [onCancel]
  );

  const onMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as {
        event?: string;
        message?: string;
        razorpay_payment_id?: string;
        razorpay_order_id?: string;
        razorpay_signature?: string;
      };
      if (data.event === 'success' && data.razorpay_payment_id && data.razorpay_signature) {
        finishSuccess({
          razorpay_payment_id: data.razorpay_payment_id,
          razorpay_order_id: data.razorpay_order_id || request.razorpayOrderId,
          razorpay_signature: data.razorpay_signature,
        });
        return;
      }
      if (data.event === 'failed') {
        finishCancel(data.message || 'Payment failed');
        return;
      }
      finishCancel('Payment cancelled');
    } catch {
      finishCancel('Payment cancelled');
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={() => finishCancel('Payment cancelled')}>
      <View className="flex-1" style={{ backgroundColor: '#0c0c0c' }}>
        <View className="flex-row items-center justify-between px-4 pt-12 pb-3">
          <Text className="text-base font-bold text-white">Razorpay</Text>
          <Pressable onPress={() => finishCancel('Payment cancelled')} hitSlop={8}>
            <Text className="font-semibold text-white">Close</Text>
          </Pressable>
        </View>
        <WebView
          originWhitelist={['*']}
          source={{ html: buildCheckoutHtml(request), baseUrl: 'https://checkout.razorpay.com' }}
          onMessage={onMessage}
          javaScriptEnabled
          startInLoadingState
          renderLoading={() => (
            <View className="absolute inset-0 items-center justify-center bg-black">
              <ActivityIndicator color="#22d3ee" />
            </View>
          )}
        />
      </View>
    </Modal>
  );
}

export function useRazorpayCheckout() {
  const [request, setRequest] = useState<CheckoutRequest | null>(null);
  const pending = useRef<{
    resolve: (value: RazorpaySuccess) => void;
    reject: (reason: Error) => void;
  } | null>(null);

  useEffect(() => {
    return () => {
      pending.current?.reject(new Error('Payment cancelled'));
      pending.current = null;
    };
  }, []);

  const open = useCallback((next: CheckoutRequest) => {
    return new Promise<RazorpaySuccess>((resolve, reject) => {
      if (Platform.OS === 'web') {
        loadWebCheckout(next).then(resolve).catch(reject);
        return;
      }
      pending.current = { resolve, reject };
      setRequest(next);
    });
  }, []);

  const handleSuccess = useCallback((payload: RazorpaySuccess) => {
    pending.current?.resolve(payload);
    pending.current = null;
    setRequest(null);
  }, []);

  const handleCancel = useCallback((reason?: string) => {
    pending.current?.reject(new Error(reason || 'Payment cancelled'));
    pending.current = null;
    setRequest(null);
  }, []);

  return {
    open,
    CheckoutUI:
      request && Platform.OS !== 'web' ? (
        <RazorpayCheckoutModal request={request} onSuccess={handleSuccess} onCancel={handleCancel} />
      ) : null,
  };
}
