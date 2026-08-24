import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { checkEmail, requestOtp, verifyOtp } from "@/api/auth";
import { getApiErrorMessage } from "@/api/client";
import type { UserLocation } from "@/api/types";
import { reverseGeocode } from "@/api/users";
import { BrandLogo } from "@/components/kirnya/BrandLogo";
import { Button } from "@/components/kirnya/Button";
import { ScreenShell } from "@/components/kirnya/ScreenShell";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/context/ThemeContext";

type AuthMode = "signin" | "signup";
type AuthStep = "form" | "otp";

export default function AuthScreen() {
  const { colors, isDark } = useAppTheme();
  const { setSessionUser, isAuthenticated, logout } = useAuth();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [step, setStep] = useState<AuthStep>("form");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [locationStatus, setLocationStatus] = useState(
    "Tap Location to share live GPS, or enter manually if denied.",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmitForm = useMemo(() => {
    if (!email.trim().includes("@")) return false;
    if (mode === "signup") {
      return Boolean(fullName.trim() && mobile.trim().length >= 10);
    }
    return true;
  }, [email, fullName, mobile, mode]);

  const handleShareLocation = async () => {
    try {
      setLocationStatus("Requesting location permission...");
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocation({
          permission: "denied",
          city: city.trim() || undefined,
          address: area.trim() || undefined,
        });
        setLocationStatus("Permission denied. Enter city/area manually below.");
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude, accuracy } = position.coords;

      let resolvedCity = city.trim();
      try {
        const geo = await reverseGeocode(latitude, longitude);
        resolvedCity = geo.address?.city || resolvedCity;
        if (geo.address?.formatted) {
          setArea(geo.address.formatted);
        }
        if (resolvedCity) setCity(resolvedCity);
      } catch {
        // manual fallback still works
      }

      setLocation({
        permission: "granted",
        latitude,
        longitude,
        accuracy: accuracy ?? undefined,
        city: resolvedCity || undefined,
        address: area.trim() || undefined,
      });
      setLocationStatus(
        `Location shared: ${resolvedCity || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`}`,
      );
    } catch (err) {
      setLocation({
        permission: "manual",
        city: city.trim() || undefined,
        address: area.trim() || undefined,
      });
      setLocationStatus(
        getApiErrorMessage(err, "Could not fetch GPS. Enter city manually."),
      );
    }
  };

  const sendOtp = async () => {
    setError(null);
    if (!canSubmitForm) {
      setError(
        mode === "signup"
          ? "Name, mobile and email are required."
          : "Enter a valid email.",
      );
      return;
    }

    setLoading(true);
    try {
      const check = await checkEmail(email.trim().toLowerCase());
      const purpose = mode === "signin" ? "login" : "register";

      if (mode === "signin" && !check.exists) {
        setError("Account not found. Switch to Create Account.");
        setMode("signup");
        return;
      }
      if (mode === "signup" && check.exists) {
        setError("Email already registered. Switch to Sign In.");
        setMode("signin");
        return;
      }

      const locationPayload: UserLocation =
        location ||
        (city.trim()
          ? {
              permission: "manual",
              city: city.trim(),
              address: area.trim() || undefined,
            }
          : { permission: "denied" });

      const res = await requestOtp(
        mode === "signin"
          ? { email: email.trim().toLowerCase(), purpose: "login" }
          : {
              email: email.trim().toLowerCase(),
              purpose: "register",
              name: fullName.trim(),
              mobile: mobile.trim(),
              location: locationPayload,
            },
      );

      setDevOtp(res.otp || null);
      setStep("otp");
      if (res.otp) {
        Alert.alert("Dev OTP", `OTP (dev only): ${res.otp}`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to send OTP"));
    } finally {
      setLoading(false);
    }
  };

  const confirmOtp = async () => {
    setError(null);
    if (otp.trim().length < 4) {
      setError("Enter the OTP sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(email.trim().toLowerCase(), otp.trim());
      setSessionUser(res.user);
      Alert.alert("Welcome", res.message || "Logged in successfully");
      router.replace("/");
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid OTP"));
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <BrandLogo size="md" lightText={isDark} />
          <Text
            className="mt-6 text-center text-lg font-bold"
            style={{ color: colors.text }}
          >
            You are signed in
          </Text>
          <Text
            className="mt-2 text-center"
            style={{ color: colors.textSecondary }}
          >
            Continue shopping or sign out.
          </Text>
          <View className="mt-6 w-full gap-3">
            <Button
              label="Go to Catalog"
              fullWidth
              onPress={() => router.replace("/catalog")}
            />
            <Button
              label="Sign Out"
              fullWidth
              variant="outline"
              onPress={() => logout()}
            />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View className="px-4 pt-4">
        <View
          className="rounded-3xl px-5 py-6"
          style={{
            backgroundColor: isDark ? "#18181b" : "#ffffff",
            borderWidth: isDark ? 0 : 1,
            borderColor: colors.border,
          }}
        >
          <View className="mb-4 items-center">
            <BrandLogo size="sm" showTagline={false} lightText={isDark} />
            <Text
              className="mt-3 text-2xl font-extrabold tracking-widest"
              style={{ color: isDark ? "#f472b6" : "#db2777" }}
            >
              KIRNYA ACCESS
            </Text>
            <Text
              className="mt-1 text-center text-xs"
              style={{ color: colors.textSecondary }}
            >
              Passwordless email OTP authentication
            </Text>
          </View>

          {step === "form" ? (
            <>
              <View
                className="mb-5 flex-row rounded-full p-1"
                style={{ backgroundColor: isDark ? "#0a0a0a" : "#f4f4f5" }}
              >
                {(["signin", "signup"] as AuthMode[]).map((tab) => {
                  const active = mode === tab;
                  return (
                    <Pressable
                      key={tab}
                      onPress={() => {
                        setMode(tab);
                        setError(null);
                      }}
                      className="flex-1 rounded-full py-3"
                      style={{
                        backgroundColor: active
                          ? isDark
                            ? "#2a2a2a"
                            : "#ffffff"
                          : "transparent",
                      }}
                    >
                      <Text
                        className="text-center text-xs font-bold tracking-wide"
                        style={{ color: active ? colors.text : colors.muted }}
                      >
                        {tab === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {mode === "signup" ? (
                <>
                  <FieldLabel label="FULL NAME" color={colors.textSecondary} />
                  <InputRow
                    icon="person-outline"
                    placeholder="Your full name"
                    value={fullName}
                    onChangeText={setFullName}
                    colors={colors}
                  />

                  <FieldLabel
                    label="MOBILE NUMBER"
                    color={colors.textSecondary}
                  />
                  <View
                    className="mb-3 flex-row items-center rounded-xl border px-3"
                    style={{
                      backgroundColor: colors.input,
                      borderColor: colors.border,
                    }}
                  >
                    <Ionicons
                      name="call-outline"
                      size={16}
                      color={colors.muted}
                    />
                    <Text
                      className="ml-2 mr-2 font-semibold"
                      style={{ color: colors.text }}
                    >
                      +91
                    </Text>
                    <TextInput
                      value={mobile}
                      onChangeText={setMobile}
                      placeholder="9876543210"
                      placeholderTextColor={colors.muted}
                      keyboardType="phone-pad"
                      className="flex-1 py-3"
                      style={{ color: colors.text }}
                    />
                  </View>
                </>
              ) : null}

              <FieldLabel label="EMAIL ADDRESS" color={colors.textSecondary} />
              <InputRow
                icon="mail-outline"
                placeholder="name@domain.com"
                value={email}
                onChangeText={setEmail}
                colors={colors}
                keyboardType="email-address"
              />

              {mode === "signup" ? (
                <View
                  className="mb-4 rounded-2xl border p-3"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.input,
                  }}
                >
                  <View className="mb-2 flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <Ionicons
                        name="location-outline"
                        size={16}
                        color={colors.text}
                      />
                      <Text
                        className="text-xs font-bold tracking-wide"
                        style={{ color: colors.text }}
                      >
                        CURRENT LOCATION
                      </Text>
                    </View>
                    <Button
                      label="LOCATION"
                      size="sm"
                      onPress={handleShareLocation}
                    />
                  </View>
                  <Text
                    className="mb-3 text-xs"
                    style={{ color: colors.textSecondary }}
                  >
                    {locationStatus}
                  </Text>
                  <TextInput
                    value={city}
                    onChangeText={(value) => {
                      setCity(value);
                      setLocation((prev) => ({
                        ...(prev || { permission: "manual" }),
                        permission:
                          prev?.permission === "granted" ? "granted" : "manual",
                        city: value,
                      }));
                    }}
                    placeholder="City (manual fallback)"
                    placeholderTextColor={colors.muted}
                    className="mb-2 rounded-xl px-3 py-3"
                    style={{
                      backgroundColor: isDark ? "#0a0a0a" : "#ffffff",
                      color: colors.text,
                    }}
                  />
                  <TextInput
                    value={area}
                    onChangeText={setArea}
                    placeholder="Area / address (optional)"
                    placeholderTextColor={colors.muted}
                    className="rounded-xl px-3 py-3"
                    style={{
                      backgroundColor: isDark ? "#0a0a0a" : "#ffffff",
                      color: colors.text,
                    }}
                  />
                </View>
              ) : null}

              {error ? (
                <Text
                  className="mb-3 text-center text-sm"
                  style={{ color: colors.danger }}
                >
                  {error}
                </Text>
              ) : null}

              <Button
                label={
                  loading
                    ? "Sending OTP..."
                    : mode === "signin"
                      ? "Send Login OTP"
                      : "Continue - Verify Email OTP"
                }
                fullWidth
                size="lg"
                disabled={loading}
                onPress={sendOtp}
              />
            </>
          ) : (
            <>
              <Text
                className="mb-2 text-center text-sm"
                style={{ color: colors.textSecondary }}
              >
                Enter OTP sent to {email}
              </Text>
              <FieldLabel label="OTP CODE" color={colors.textSecondary} />
              <InputRow
                icon="key-outline"
                placeholder="6-digit OTP"
                value={otp}
                onChangeText={setOtp}
                colors={colors}
                keyboardType="phone-pad"
              />
              {error ? (
                <Text
                  className="mb-3 text-center text-sm"
                  style={{ color: colors.danger }}
                >
                  {error}
                </Text>
              ) : null}
              <Button
                label={loading ? "Verifying..." : "Verify OTP & Continue"}
                fullWidth
                size="lg"
                disabled={loading}
                onPress={confirmOtp}
              />
              <Pressable
                className="mt-4"
                onPress={() => {
                  setStep("form");
                  setOtp("");
                  setDevOtp(null);
                  setError(null);
                }}
              >
                <Text
                  className="text-center text-sm"
                  style={{ color: colors.textSecondary }}
                >
                  Change email / go back
                </Text>
              </Pressable>
            </>
          )}

          {loading ? (
            <ActivityIndicator
              className="mt-4"
              color={isDark ? "#fff" : "#000"}
            />
          ) : null}

          <Text
            className="mt-4 text-center text-xs"
            style={{ color: colors.textSecondary }}
          >
            Delivery partner?{" "}
            <Text className="font-bold" style={{ color: colors.text }}>
              Partner login
            </Text>
          </Text>

          <Text
            className="mt-4 text-center text-[11px] leading-4"
            style={{ color: colors.muted }}
          >
            By continuing, you agree to Kirnya&apos;s Terms of Service and
            Privacy Policy. OTP expires in 5 minutes.
          </Text>
        </View>
      </View>
    </ScreenShell>
  );
}

function FieldLabel({ label, color }: { label: string; color: string }) {
  return (
    <Text
      className="mb-2 text-[11px] font-semibold tracking-widest"
      style={{ color }}
    >
      {label}
    </Text>
  );
}

function InputRow({
  icon,
  placeholder,
  value,
  onChangeText,
  colors,
  keyboardType,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  colors: { input: string; border: string; muted: string; text: string };
  keyboardType?: "default" | "email-address" | "phone-pad";
}) {
  return (
    <View
      className="mb-3 flex-row items-center rounded-xl border px-3"
      style={{ backgroundColor: colors.input, borderColor: colors.border }}
    >
      <Ionicons name={icon} size={16} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        autoCapitalize="none"
        className="ml-2 flex-1 py-3"
        style={{ color: colors.text }}
      />
    </View>
  );
}
