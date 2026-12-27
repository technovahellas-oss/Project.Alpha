import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateDeliveryCharge, DEFAULT_DELIVERY_SETTINGS } from '../src/lib/bangladesh.ts';
import {
  canAdminCancelOrder,
  canCustomerCancelOrder,
  generateOrderNumber,
  isValidBdPhone,
  isValidSafeImageUrl,
  slugify,
  validateAddressInput,
} from '../src/lib/validation.ts';
import type { DeliveryZone } from '../src/types/ecommerce.ts';

test('validates Bangladesh 11-digit mobile numbers', () => {
  assert.equal(isValidBdPhone('01712345678'), true);
  assert.equal(isValidBdPhone('01911223344'), true);
  assert.equal(isValidBdPhone('01300000000'), true);
  assert.equal(isValidBdPhone('01012345678'), false);
  assert.equal(isValidBdPhone('0171234567'), false);
  assert.equal(isValidBdPhone('12345'), false);
  assert.equal(isValidBdPhone('017123456789'), false);
});

test('charges 60 BDT inside designated Dhaka City areas and 120 BDT for suburbs/outside', () => {
  const dhanmondi = calculateDeliveryCharge(
    1200,
    'Dhaka',
    'Dhaka',
    'Dhanmondi',
    DEFAULT_DELIVERY_SETTINGS,
  );
  assert.equal(dhanmondi.zone, 'INSIDE_DHAKA');
  assert.equal(dhanmondi.deliveryCharge, 60);

  for (const suburb of ['Savar', 'Keraniganj', 'Dhamrai', 'Ashulia']) {
    const res = calculateDeliveryCharge(1200, 'Dhaka', 'Dhaka', suburb, DEFAULT_DELIVERY_SETTINGS);
    assert.equal(res.zone, 'OUTSIDE_DHAKA', `${suburb} must not automatically be Inside Dhaka`);
    assert.equal(res.deliveryCharge, 120);
  }

  const ctg = calculateDeliveryCharge(
    1200,
    'Chattogram',
    'Chattogram',
    'Agrabad',
    DEFAULT_DELIVERY_SETTINGS,
  );
  assert.equal(ctg.zone, 'OUTSIDE_DHAKA');
  assert.equal(ctg.deliveryCharge, 120);
});

test('applies free delivery at subtotal >= 3000 for both Inside and Outside Dhaka', () => {
  const below = calculateDeliveryCharge(2999, 'Dhaka', 'Dhaka', 'Gulshan', DEFAULT_DELIVERY_SETTINGS);
  assert.equal(below.isFreeDelivery, false);
  assert.equal(below.deliveryCharge, 60);

  const exactInside = calculateDeliveryCharge(
    3000,
    'Dhaka',
    'Dhaka',
    'Gulshan',
    DEFAULT_DELIVERY_SETTINGS,
  );
  assert.equal(exactInside.isFreeDelivery, true);
  assert.equal(exactInside.deliveryCharge, 0);

  const exactOutside = calculateDeliveryCharge(
    3000,
    'Sylhet',
    'Sylhet',
    'Zindabazar',
    DEFAULT_DELIVERY_SETTINGS,
  );
  assert.equal(exactOutside.isFreeDelivery, true);
  assert.equal(exactOutside.deliveryCharge, 0);
});

test('honors Admin-reassigned delivery zones and custom rates', () => {
  const customZones: DeliveryZone[] = [
    {
      id: 'zone-savar',
      division: 'Dhaka',
      district: 'Dhaka',
      area: 'Savar',
      isInsideDhaka: true,
      isActive: true,
    },
  ];
  const res = calculateDeliveryCharge(
    1500,
    'Dhaka',
    'Dhaka',
    'Savar',
    { insideDhakaFee: 75, outsideDhakaFee: 140, freeDeliveryThreshold: 4000, currency: 'BDT' },
    customZones,
  );
  assert.equal(res.zone, 'INSIDE_DHAKA');
  assert.equal(res.deliveryCharge, 75);
});

test('enforces customer and admin order cancellation eligibility rules', () => {
  assert.equal(canCustomerCancelOrder('PENDING'), true);
  assert.equal(canCustomerCancelOrder('CONFIRMED'), false);
  assert.equal(canCustomerCancelOrder('PACKED'), false);
  assert.equal(canCustomerCancelOrder('SHIPPED'), false);
  assert.equal(canCustomerCancelOrder('DELIVERED'), false);
  assert.equal(canCustomerCancelOrder('CANCELLED'), false);

  assert.equal(canAdminCancelOrder('PENDING'), true);
  assert.equal(canAdminCancelOrder('CONFIRMED'), true);
  assert.equal(canAdminCancelOrder('PACKED'), true);
  assert.equal(canAdminCancelOrder('SHIPPED'), true);
  assert.equal(canAdminCancelOrder('DELIVERED'), false);
  assert.equal(canAdminCancelOrder('CANCELLED'), false);
});

test('validates safe image URLs and blocks javascript/data schemes', () => {
  assert.equal(isValidSafeImageUrl(''), true);
  assert.equal(isValidSafeImageUrl('/src/assets/images/hero_123.jpg'), true);
  assert.equal(isValidSafeImageUrl('https://example.com/item.webp'), true);
  assert.equal(isValidSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('validates Bangladesh address form inputs and generates compliant order numbers', () => {
  const invalid = validateAddressInput({
    label: '',
    recipientName: 'A',
    phone: '01234',
    division: '',
    district: 'Dhaka',
    area: 'Mirpur',
    fullAddress: '12',
    deliveryNote: '',
    isDefault: true,
  });
  assert.ok(invalid.label);
  assert.ok(invalid.recipientName);
  assert.ok(invalid.phone);
  assert.ok(invalid.fullAddress);

  assert.match(generateOrderNumber(), /^PA-[0-9]{6}-[A-Z0-9]{4}$/);
  assert.equal(slugify('Home & Living!'), 'home-living');
});
