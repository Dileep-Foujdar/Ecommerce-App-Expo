import * as Location from 'expo-location';

import { reverseGeocode } from '@/api/users';

export type ResolvedPlace = {
  houseNo?: string;
  street?: string;
  landmark?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  latitude: number;
  longitude: number;
};

const HOUSE_LABEL =
  /(?:flat|flt|apt|apartment|house|h\.?\s?no\.?|plot|villa|block|wing|door|unit|shop|#)\s*[:\-]?\s*([a-z0-9\/\-]+)/i;
const LEADING_HOUSE = /^(\d+[a-z]?(?:\s*[\-\/]\s*\d+[a-z]?)?)\b/i;

function firstUsefulPart(formatted?: string | null) {
  if (!formatted) return '';
  return formatted
    .split(',')
    .map((part) => part.trim())
    .find(Boolean) || '';
}

function looksLikeHouse(value?: string | null) {
  if (!value) return false;
  const text = value.trim();
  if (!text) return false;
  return HOUSE_LABEL.test(text) || LEADING_HOUSE.test(text);
}

function extractHouseNo(
  place: Location.LocationGeocodedAddress | null,
  formatted?: string
) {
  if (place?.streetNumber?.trim()) return place.streetNumber.trim();

  const candidates = [
    place?.name,
    firstUsefulPart(place?.formattedAddress),
    firstUsefulPart(formatted),
    formatted,
    place?.formattedAddress,
  ].filter((value): value is string => Boolean(value?.trim()));

  for (const candidate of candidates) {
    const labeled = candidate.match(HOUSE_LABEL);
    if (labeled?.[0]) return labeled[0].replace(/\s+/g, ' ').trim();

    const leading = candidate.trim().match(LEADING_HOUSE);
    if (leading?.[1]) return leading[1].trim();

    const first = firstUsefulPart(candidate);
    if (looksLikeHouse(first) && first !== place?.street && first !== place?.city) {
      return first;
    }
  }

  if (
    place?.name &&
    place.name !== place.street &&
    place.name !== place.city &&
    place.name !== place.district &&
    place.name !== place.subregion
  ) {
    return place.name.trim();
  }

  return '';
}

function extractStreet(
  place: Location.LocationGeocodedAddress | null,
  houseNo: string,
  formatted?: string
) {
  const parts = [place?.street, place?.district].filter((part) => {
    if (!part) return false;
    return part.trim() !== houseNo;
  });

  if (parts.length) return parts.join(', ');

  const source = place?.formattedAddress || formatted || '';
  const leftover = source
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && part !== houseNo && !LEADING_HOUSE.test(part) && !HOUSE_LABEL.test(part));

  return leftover.slice(0, 2).join(', ');
}

export async function requestAndFetchPlace(): Promise<
  { ok: true; place: ResolvedPlace } | { ok: false; denied: boolean; message: string }
> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return {
      ok: false,
      denied: true,
      message: 'Location permission denied. You can type the address or enable location in Settings.',
    };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  const { latitude, longitude } = position.coords;

  let houseNo = '';
  let street = '';
  let landmark = '';
  let city = '';
  let state = '';
  let zipCode = '';
  let country = 'India';
  let expoPlace: Location.LocationGeocodedAddress | null = null;
  let apiFormatted = '';

  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    expoPlace = places[0] || null;
    if (expoPlace) {
      city = expoPlace.city || expoPlace.subregion || '';
      state = expoPlace.region || '';
      zipCode = expoPlace.postalCode || '';
      country = expoPlace.country || 'India';
      landmark =
        expoPlace.name && expoPlace.name !== expoPlace.street && expoPlace.name !== expoPlace.streetNumber
          ? expoPlace.name
          : '';
    }
  } catch {
    // API fallback below
  }

  try {
    const geo = await reverseGeocode(latitude, longitude);
    const address = geo.address;
    houseNo = address?.houseNo || houseNo;
    street = address?.street || street;
    landmark = address?.landmark || landmark;
    city = address?.city || city;
    state = address?.state || state;
    zipCode = address?.zipCode || zipCode;
    country = address?.country || country;
    apiFormatted = address?.formatted || address?.displayName || '';
  } catch {
    // local reverse geocode may already be enough
  }

  if (!houseNo) houseNo = extractHouseNo(expoPlace, apiFormatted);
  if (!street) street = extractStreet(expoPlace, houseNo, apiFormatted);

  if (landmark && (landmark === houseNo || landmark === street)) {
    landmark = '';
  }

  if (!street && !city && !houseNo) {
    return {
      ok: false,
      denied: false,
      message: 'Location found, but address details were empty. Please fill the form.',
    };
  }

  return {
    ok: true,
    place: {
      houseNo,
      street,
      landmark,
      city,
      state,
      zipCode,
      country,
      latitude,
      longitude,
    },
  };
}
