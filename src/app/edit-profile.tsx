import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { updateProfile } from '@/api/users';
import { Button } from '@/components/kirnya/Button';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function EditProfileScreen() {
  const { colors } = useAppTheme();
  const { user, isAuthenticated, loading, refreshProfile, setSessionUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setMobile(user.mobile || '');
    }
  }, [user]);

  if (loading) {
    return (
      <ScreenShell>
        <LoadingBlock label="Loading profile..." />
      </ScreenShell>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to edit profile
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
        <Text className="text-2xl font-bold" style={{ color: colors.text }}>
          Edit Profile
        </Text>
        <Text className="mt-1 text-sm" style={{ color: colors.textSecondary }}>
          Update your account details
        </Text>

        <View className="mt-5 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <FieldLabel label="FULL NAME" color={colors.textSecondary} />
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            placeholderTextColor={colors.muted}
            className="mb-3 rounded-xl px-3 py-3"
            style={{ backgroundColor: colors.input, color: colors.text }}
          />

          <FieldLabel label="EMAIL ADDRESS" color={colors.textSecondary} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@domain.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            keyboardType="email-address"
            className="mb-3 rounded-xl px-3 py-3"
            style={{ backgroundColor: colors.input, color: colors.text }}
          />

          <FieldLabel label="MOBILE NUMBER" color={colors.textSecondary} />
          <TextInput
            value={mobile}
            onChangeText={setMobile}
            placeholder="9876543210"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            className="mb-2 rounded-xl px-3 py-3"
            style={{ backgroundColor: colors.input, color: colors.text }}
          />
        </View>

        <View className="mt-6 gap-3">
          <Button
            label={saving ? 'Saving...' : 'Save Changes'}
            fullWidth
            disabled={saving}
            onPress={async () => {
              if (!name.trim() || !email.trim()) {
                Alert.alert('Profile', 'Name and email are required.');
                return;
              }
              setSaving(true);
              try {
                const res = await updateProfile({
                  name: name.trim(),
                  email: email.trim().toLowerCase(),
                  mobile: mobile.trim() || undefined,
                });
                if (res?.user) {
                  setSessionUser(res.user);
                } else {
                  await refreshProfile();
                }
                Alert.alert('Profile', 'Details updated successfully.');
                router.back();
              } catch (err) {
                Alert.alert('Profile', getApiErrorMessage(err));
              } finally {
                setSaving(false);
              }
            }}
          />
          <Button label="Cancel" variant="outline" fullWidth onPress={() => router.back()} />
        </View>
      </View>
    </ScreenShell>
  );
}

function FieldLabel({ label, color }: { label: string; color: string }) {
  return (
    <Text
      style={{
        color,
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 1.2,
        marginBottom: 8,
      }}>
      {label}
    </Text>
  );
}
