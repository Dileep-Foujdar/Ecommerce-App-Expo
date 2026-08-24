import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import type { Address } from '@/api/types';
import {
  addAddress,
  deleteAddress,
  getProfile,
  lookupPincode,
  setDefaultAddress,
  updateAddress,
} from '@/api/users';
import { Button } from '@/components/kirnya/Button';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { requestAndFetchPlace } from '@/utils/location';

const emptyForm: Address = {
  name: '',
  phone: '',
  houseNo: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'India',
  isDefault: true,
};

export default function AddressesScreen() {
  const { colors } = useAppTheme();
  const { isAuthenticated, user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<Address>({ ...emptyForm, name: user?.name || '', phone: user?.mobile || '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await getProfile();
      setAddresses(res.user?.addresses || []);
    } catch (err) {
      Alert.alert('Addresses', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fillFromLocation = useCallback(async () => {
    setLocating(true);
    setLocationStatus('Requesting location permission...');
    try {
      const result = await requestAndFetchPlace();
      if (!result.ok) {
        setLocationStatus(result.message);
        if (result.denied) {
          Alert.alert('Allow location', result.message, [
            { text: 'Type manually', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]);
        }
        return;
      }

      const { place } = result;
      setForm((current) => ({
        ...current,
        houseNo: place.houseNo || current.houseNo,
        street: place.street || current.street,
        landmark: place.landmark && place.landmark !== place.houseNo ? place.landmark : current.landmark,
        city: place.city || current.city,
        state: place.state || current.state,
        zipCode: place.zipCode || current.zipCode,
        country: place.country || current.country || 'India',
        latitude: place.latitude,
        longitude: place.longitude,
      }));
      setLocationStatus(
        place.houseNo
          ? `Location filled: ${place.houseNo}${place.city ? `, ${place.city}` : ''}`
          : `Location filled: ${[place.city, place.state, place.zipCode].filter(Boolean).join(', ') || 'GPS saved'}`
      );
    } catch (err) {
      setLocationStatus(getApiErrorMessage(err, 'Could not fetch location. Enter address manually.'));
    } finally {
      setLocating(false);
    }
  }, []);

  const fillFromPincode = useCallback(async (pin: string) => {
    if (pin.length !== 6) return;
    try {
      const place = await lookupPincode(pin);
      setForm((current) => ({
        ...current,
        city: place.city || current.city,
        state: place.state || current.state,
        country: place.country || current.country || 'India',
      }));
    } catch {
      // user can type city/state
    }
  }, []);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setShowForm(true);
    setForm({ ...emptyForm, name: user?.name || '', phone: user?.mobile || '' });
    void fillFromLocation();
  }, [fillFromLocation, user?.mobile, user?.name]);

  const openEdit = useCallback((address: Address) => {
    setEditingId(address._id || null);
    setForm({ ...emptyForm, ...address });
    setShowForm(true);
    setLocationStatus('');
  }, []);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditingId(null);
    setLocationStatus('');
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to manage addresses
          </Text>
          <View className="mt-6 w-full">
            <Button label="Sign In" fullWidth onPress={() => router.push('/auth')} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View className="px-4 pt-4">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
            Addresses
          </Text>
          <Button
            label={showForm ? 'Close' : 'Add'}
            size="sm"
            onPress={() => (showForm ? closeForm() : openCreate())}
          />
        </View>

        {loading ? <LoadingBlock label="Loading addresses..." /> : null}

        {addresses.map((address) => (
          <View
            key={address._id || `${address.street}-${address.zipCode}`}
            className="mb-3 rounded-2xl p-4"
            style={{ backgroundColor: colors.card }}>
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="font-bold" style={{ color: colors.text }}>
                  {address.name} · {address.phone}
                </Text>
                <Text className="mt-1" style={{ color: colors.textSecondary }}>
                  {[address.houseNo, address.street, address.landmark, address.city, address.state, address.zipCode]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
                {address.isDefault ? (
                  <Text className="mt-2 text-xs font-bold" style={{ color: colors.success }}>
                    DEFAULT
                  </Text>
                ) : null}
              </View>
            </View>
            {address._id ? (
              <View className="mt-3 flex-row flex-wrap gap-4">
                <Pressable onPress={() => openEdit(address)}>
                  <Text style={{ color: colors.text }}>Edit</Text>
                </Pressable>
                {!address.isDefault ? (
                  <Pressable
                    onPress={async () => {
                      try {
                        await setDefaultAddress(address._id!);
                        await load();
                      } catch (err) {
                        Alert.alert('Addresses', getApiErrorMessage(err));
                      }
                    }}>
                    <Text style={{ color: colors.textSecondary }}>Set default</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={async () => {
                    try {
                      await deleteAddress(address._id!);
                      await load();
                    } catch (err) {
                      Alert.alert('Addresses', getApiErrorMessage(err));
                    }
                  }}>
                  <Text style={{ color: colors.danger }}>Delete</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ))}

        {!loading && addresses.length === 0 && !showForm ? (
          <Text style={{ color: colors.textSecondary }}>No saved addresses.</Text>
        ) : null}

        {showForm ? (
          <View className="mt-2 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
            <Text className="mb-3 font-bold" style={{ color: colors.text }}>
              {editingId ? 'Edit address' : 'New address'}
            </Text>
            <Pressable
              onPress={() => void fillFromLocation()}
              disabled={locating}
              className="mb-3 flex-row items-center justify-center gap-2 rounded-xl px-3 py-3"
              style={{
                backgroundColor: colors.input,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: locating ? 0.7 : 1,
              }}>
              <Ionicons name="locate" size={18} color="#22d3ee" />
              <Text className="font-bold" style={{ color: colors.text }}>
                {locating ? 'Fetching location...' : 'Use current location'}
              </Text>
            </Pressable>
            {locationStatus ? (
              <Text className="mb-3 text-xs" style={{ color: colors.textSecondary }}>
                {locationStatus}
              </Text>
            ) : null}
            {(
              [
                ['name', 'Full name'],
                ['phone', 'Phone'],
                ['houseNo', 'House / Flat'],
                ['street', 'Street'],
                ['landmark', 'Landmark (optional)'],
                ['city', 'City'],
                ['state', 'State'],
                ['zipCode', 'PIN code'],
              ] as const
            ).map(([key, placeholder]) => (
              <TextInput
                key={key}
                value={String(form[key] || '')}
                onChangeText={(value) => {
                  setForm((f) => ({ ...f, [key]: value }));
                  if (key === 'zipCode') void fillFromPincode(value.trim());
                }}
                placeholder={placeholder}
                placeholderTextColor={colors.muted}
                className="mb-2 rounded-xl px-3 py-3"
                style={{ backgroundColor: colors.input, color: colors.text }}
                keyboardType={key === 'phone' || key === 'zipCode' ? 'number-pad' : 'default'}
              />
            ))}
            <Button
              label={saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
              fullWidth
              disabled={saving}
              onPress={async () => {
                if (!form.name || !form.phone || !form.street || !form.city || !form.state || !form.zipCode) {
                  Alert.alert('Addresses', 'Please fill required fields.');
                  return;
                }
                setSaving(true);
                try {
                  if (editingId) {
                    await updateAddress(editingId, form);
                  } else {
                    await addAddress(form);
                  }
                  closeForm();
                  setForm({ ...emptyForm, name: user?.name || '', phone: user?.mobile || '' });
                  await load();
                } catch (err) {
                  Alert.alert('Addresses', getApiErrorMessage(err));
                } finally {
                  setSaving(false);
                }
              }}
            />
          </View>
        ) : null}
      </View>
    </ScreenShell>
  );
}
