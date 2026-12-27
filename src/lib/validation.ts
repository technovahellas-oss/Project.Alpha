import type { AddressInput, OrderStatus } from '../types/ecommerce.ts';

/**
 * Validation constants mirrored verbatim from /firebase-blueprint.json
 * and /firestore.rules to keep frontend validation strictly synchronized.
 */
export const VALIDATION_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  bdPhonePattern: /^01[3-9][0-9]{8}$/,
  bdOptionalPhonePattern: /^$|^01[3-9][0-9]{8}$/,
  displayNameMin: 1,
  displayNameMax: 80,
  labelMin: 1,
  labelMax: 30,
  recipientMin: 2,
  recipientMax: 80,
  divisionMax: 40,
  districtMax: 60,
  areaMax: 80,
  fullAddressMin: 5,
  fullAddressMax: 300,
  deliveryNoteMax: 200,
  categoryNameMin: 2,
  categoryNameMax: 60,
  categoryDescMax: 300,
  productTitleMin: 2,
  productTitleMax: 120,
  productDescMin: 10,
  productDescMax: 2000,
  skuMin: 2,
  skuMax: 40,
  cancellationReasonMin: 3,
  cancellationReasonMax: 300,
  maxQtyPerItem: 99,
} as const;

export const ADMIN_EMAIL = 'technovahellas@gmail.com';

export function isValidBdPhone(phone: string): boolean {
  return VALIDATION_LIMITS.bdPhonePattern.test(phone.trim());
}

export function isValidSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > 400) return false;
  return (
    /^\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(trimmed) ||
    /^https:\/\/[a-zA-Z0-9.-]+\/.*$/.test(trimmed)
  );
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function formatBDT(amount: number): string {
  const rounded = Math.round(amount);
  return `৳${rounded.toLocaleString('en-BD')}`;
}

export function generateOrderNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PA-${yy}${mm}${dd}-${suffix}`;
}

export function validateAddressInput(input: AddressInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const label = input.label.trim();
  const recipient = input.recipientName.trim();
  const phone = input.phone.trim();
  const division = input.division.trim();
  const district = input.district.trim();
  const area = input.area.trim();
  const fullAddress = input.fullAddress.trim();
  const note = input.deliveryNote.trim();

  if (label.length < VALIDATION_LIMITS.labelMin || label.length > VALIDATION_LIMITS.labelMax) {
    errors.label = 'Label must be between 1 and 30 characters.';
  }
  if (recipient.length < VALIDATION_LIMITS.recipientMin || recipient.length > VALIDATION_LIMITS.recipientMax) {
    errors.recipientName = 'Enter the recipient full name.';
  }
  if (!isValidBdPhone(phone)) {
    errors.phone = 'Use a valid 11-digit Bangladesh mobile number (e.g., 01712345678).';
  }
  if (!division || division.length > VALIDATION_LIMITS.divisionMax) {
    errors.division = 'Select a division.';
  }
  if (!district || district.length > VALIDATION_LIMITS.districtMax) {
    errors.district = 'Select a district.';
  }
  if (!area || area.length > VALIDATION_LIMITS.areaMax) {
    errors.area = 'Select or enter an area / thana.';
  }
  if (fullAddress.length < VALIDATION_LIMITS.fullAddressMin || fullAddress.length > VALIDATION_LIMITS.fullAddressMax) {
    errors.fullAddress = 'Enter a detailed street address (house, road, block).';
  }
  if (note.length > VALIDATION_LIMITS.deliveryNoteMax) {
    errors.deliveryNote = 'Delivery note must be 200 characters or fewer.';
  }
  return errors;
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === 'PENDING';
}

export function canAdminCancelOrder(status: OrderStatus): boolean {
  return status !== 'CANCELLED' && status !== 'DELIVERED';
}
