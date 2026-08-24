import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Provider } from 'react-redux';

import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { prefetchBootstrapData, store } from '@/store';

import '@/global.css';

SplashScreen.preventAutoHideAsync();

function Bootstrap() {
  useEffect(() => {
    prefetchBootstrapData();
    SplashScreen.hideAsync();
  }, []);
  return null;
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <AuthProvider>
          <Bootstrap />
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth" />
            <Stack.Screen name="product/[id]" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="orders/index" />
            <Stack.Screen name="orders/[id]" />
            <Stack.Screen name="addresses" />
            <Stack.Screen name="edit-profile" />
          </Stack>
        </AuthProvider>
      </ThemeProvider>
    </Provider>
  );
}
