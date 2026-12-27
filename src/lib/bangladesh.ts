import type { DeliverySettings, DeliveryZone, DeliveryZoneCode } from '../types/ecommerce.ts';

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  insideDhakaFee: 60,
  outsideDhakaFee: 120,
  freeDeliveryThreshold: 3000,
  currency: 'BDT',
};

export interface DivisionLocationTree {
  [division: string]: {
    [district: string]: string[];
  };
}

/**
 * Bangladesh administrative hierarchy used in checkout and saved address forms.
 * Note: Suburbs inside Dhaka District (Savar, Keraniganj, Dhamrai, Dohar,
 * Nawabganj, Ashulia) are intentionally flagged isInsideDhaka: false in the
 * delivery zones list below so they are NOT automatically Inside Dhaka City.
 */
export const BANGLADESH_LOCATIONS: DivisionLocationTree = {
  Dhaka: {
    Dhaka: [
      'Dhanmondi',
      'Gulshan',
      'Banani',
      'Uttara',
      'Mirpur',
      'Mohammadpur',
      'Motijheel',
      'Badda',
      'Rampura',
      'Khilgaon',
      'Farmgate',
      'Baridhara',
      'Bashundhara R/A',
      'Tejgaon',
      'Lalbagh',
      'Wari',
      'Shahbagh',
      'Moghbazar',
      'Jatrabari',
      'Savar',
      'Keraniganj',
      'Dhamrai',
      'Ashulia',
      'Dohar',
      'Nawabganj',
    ],
    Gazipur: ['Gazipur Sadar', 'Tongi', 'Kaliakair', 'Sreepur'],
    Narayanganj: ['Narayanganj Sadar', 'Fatullah', 'Siddhirganj', 'Rupganj'],
    Tangail: ['Tangail Sadar', 'Mirzapur', 'Kalihati'],
    Manikganj: ['Manikganj Sadar', 'Singair'],
  },
  Chattogram: {
    Chattogram: ['Agrabad', 'Nasirabad', 'Panchlaish', 'GEC Circle', 'Halishahar', 'Patenga'],
    "Cox's Bazar": ["Cox's Bazar Sadar", 'Teknaf', 'Chakaria'],
    Cumilla: ['Cumilla Sadar', 'Daudkandi', 'Laksam'],
  },
  Rajshahi: {
    Rajshahi: ['Boalia', 'Rajpara', 'Motihar', 'Shah Makhdum'],
    Bogura: ['Bogura Sadar', 'Sherpur'],
  },
  Khulna: {
    Khulna: ['Sonadanga', 'Khalishpur', 'Khulna Sadar'],
    Jashore: ['Jashore Sadar', 'Benapole'],
  },
  Sylhet: {
    Sylhet: ['Zindabazar', 'Amberkhana', 'Shahjalal Upashahar', 'Sylhet Sadar'],
    Moulvibazar: ['Moulvibazar Sadar', 'Sreemangal'],
  },
  Barishal: {
    Barishal: ['Barishal Sadar', 'Nathullabad'],
  },
  Rangpur: {
    Rangpur: ['Rangpur Sadar', 'Pairaband'],
  },
  Mymensingh: {
    Mymensingh: ['Mymensingh Sadar', 'Trishal'],
  },
};

export const DESIGNATED_DHAKA_CITY_AREAS = new Set<string>([
  'Dhanmondi',
  'Gulshan',
  'Banani',
  'Uttara',
  'Mirpur',
  'Mohammadpur',
  'Motijheel',
  'Badda',
  'Rampura',
  'Khilgaon',
  'Farmgate',
  'Baridhara',
  'Bashundhara R/A',
  'Tejgaon',
  'Lalbagh',
  'Wari',
  'Shahbagh',
  'Moghbazar',
  'Jatrabari',
]);

export interface DeliveryCalculationResult {
  zone: DeliveryZoneCode;
  zoneLabel: string;
  deliveryCharge: number;
  isFreeDelivery: boolean;
  amountToFreeDelivery: number;
}

/**
 * Pure delivery calculation logic used across Cart, Checkout, and automated tests.
 * Priority:
 *   1. If subtotal >= freeDeliveryThreshold -> FREE (৳0) for BOTH zones.
 *   2. Look up explicit admin-configured zone record (case-insensitive match on division/district/area).
 *   3. Otherwise fall back strictly to designated Dhaka City areas (suburbs remain Outside Dhaka).
 */
export function calculateDeliveryCharge(
  subtotal: number,
  division: string,
  district: string,
  area: string,
  settings: DeliverySettings,
  zones: DeliveryZone[] = [],
): DeliveryCalculationResult {
  const safeSubtotal = Math.max(0, subtotal);

  if (safeSubtotal >= settings.freeDeliveryThreshold) {
    return {
      zone: 'FREE',
      zoneLabel: 'Free delivery',
      deliveryCharge: 0,
      isFreeDelivery: true,
      amountToFreeDelivery: 0,
    };
  }

  const normDiv = division.trim().toLowerCase();
  const normDist = district.trim().toLowerCase();
  const normArea = area.trim().toLowerCase();

  let isInsideDhaka = false;

  if (normArea) {
    const matchedZone = zones.find(
      (z) =>
        z.isActive &&
        z.division.trim().toLowerCase() === normDiv &&
        z.district.trim().toLowerCase() === normDist &&
        z.area.trim().toLowerCase() === normArea,
    );

    if (matchedZone) {
      isInsideDhaka = matchedZone.isInsideDhaka;
    } else if (zones.length === 0 && normDiv === 'dhaka' && normDist === 'dhaka') {
      isInsideDhaka = [...DESIGNATED_DHAKA_CITY_AREAS].some(
        (cityArea) => cityArea.toLowerCase() === normArea,
      );
    }
  }

  const deliveryCharge = isInsideDhaka ? settings.insideDhakaFee : settings.outsideDhakaFee;
  return {
    zone: isInsideDhaka ? 'INSIDE_DHAKA' : 'OUTSIDE_DHAKA',
    zoneLabel: isInsideDhaka ? 'Inside Dhaka City' : 'Outside Dhaka',
    deliveryCharge,
    isFreeDelivery: false,
    amountToFreeDelivery: Math.max(0, settings.freeDeliveryThreshold - safeSubtotal),
  };
}
