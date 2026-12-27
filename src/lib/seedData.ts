import { BANGLADESH_LOCATIONS, DESIGNATED_DHAKA_CITY_AREAS } from './bangladesh.ts';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_project_alpha_1798401099754.jpg';

export interface SeedCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SeedProduct {
  id: string;
  title: string;
  slug: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
}

export interface SeedZone {
  id: string;
  division: string;
  district: string;
  area: string;
  isInsideDhaka: boolean;
  isActive: boolean;
}

export const STARTER_CATEGORIES: SeedCategory[] = [
  {
    id: 'cat-electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Clean everyday audio, desk power, and minimalist personal hardware.',
    imageUrl: '/src/assets/images/cat_electronics_1798401099119.jpg',
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-fashion',
    name: 'Fashion',
    slug: 'fashion',
    description: 'Heavyweight cotton staples, tailored overshirts, and enduring silhouettes.',
    imageUrl: '/src/assets/images/cat_fashion_1798401099508.jpg',
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-home-living',
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Tactile ceramic vessels, architectural lighting, and serene table objects.',
    imageUrl: '/src/assets/images/cat_home_living_1798401100817.jpg',
    displayOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-beauty',
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    description: 'Fragrance-free daily skincare essentials bottled in recyclable amber glass.',
    imageUrl: '/src/assets/images/cat_beauty_1798401101532.jpg',
    displayOrder: 4,
    isActive: true,
  },
  {
    id: 'cat-accessories',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Full-grain leather carry goods and restrained stainless steel timepieces.',
    imageUrl: '/src/assets/images/cat_accessories_1798401099317.jpg',
    displayOrder: 5,
    isActive: true,
  },
  {
    id: 'cat-sports',
    name: 'Sports & Lifestyle',
    slug: 'sports-lifestyle',
    description: 'Insulated bottles, training mats, and dependable everyday movement gear.',
    imageUrl: '',
    displayOrder: 6,
    isActive: true,
  },
];

export const STARTER_PRODUCTS: SeedProduct[] = [
  {
    id: 'prod-alpha-anc-headphones',
    title: 'Studio Wireless ANC Headphones',
    slug: 'studio-wireless-anc-headphones',
    sku: 'PA-EL-001',
    categoryId: 'cat-electronics',
    categoryName: 'Electronics',
    description:
      'Matte charcoal over-ear headphones engineered with balanced acoustic drivers, memory-foam breathable ear cushions, USB-C fast charging, and up to 40 hours of listening time.',
    price: 6800,
    stock: 18,
    imageUrl: '/src/assets/images/cat_electronics_1798401099119.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-cotton-overshirt',
    title: 'Heavyweight Cotton Twill Overshirt',
    slug: 'heavyweight-cotton-twill-overshirt',
    sku: 'PA-FA-001',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    description:
      'Structured unisex overshirt cut from breathable 310 GSM combed cotton twill in deep charcoal. Finished with matte tonal buttons and a clean single chest pocket.',
    price: 2450,
    stock: 32,
    imageUrl: '/src/assets/images/cat_fashion_1798401099508.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-steel-table-lamp',
    title: 'Brushed Steel Cordless Table Lamp',
    slug: 'brushed-steel-cordless-table-lamp',
    sku: 'PA-HL-001',
    categoryId: 'cat-home-living',
    categoryName: 'Home & Living',
    description:
      'Warm ambient LED desk and bedside lamp milled in brushed stainless steel with rotary stepless dimming and rechargeable internal battery.',
    price: 3900,
    stock: 14,
    imageUrl: '/src/assets/images/cat_home_living_1798401100817.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-botanical-serum',
    title: 'Hydrating Botanical Barrier Serum',
    slug: 'hydrating-botanical-barrier-serum',
    sku: 'PA-BP-001',
    categoryId: 'cat-beauty',
    categoryName: 'Beauty & Personal Care',
    description:
      'Lightweight fragrance-free facial serum formulated with niacinamide and multi-weight hyaluronic acid, protected inside UV-filtering amber glass.',
    price: 1250,
    stock: 45,
    imageUrl: '/src/assets/images/cat_beauty_1798401101532.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-leather-wallet-watch',
    title: 'Minimal Steel Field Watch',
    slug: 'minimal-steel-field-watch',
    sku: 'PA-AC-001',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    description:
      'Brushed 316L stainless steel 38mm timepiece with sunburst charcoal dial, sapphire-coated crystal, Japanese quartz movement, and quick-release links.',
    price: 4200,
    stock: 20,
    imageUrl: '/src/assets/images/cat_accessories_1798401099317.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-ceramic-pour-over',
    title: 'Stoneware Pour-Over Coffee Carafe',
    slug: 'stoneware-pour-over-coffee-carafe',
    sku: 'PA-HL-002',
    categoryId: 'cat-home-living',
    categoryName: 'Home & Living',
    description:
      'Wheel-thrown matte bone stoneware pitcher paired with a reusable fine brass mesh dripper and oiled timber handle. Capacity 500 ml.',
    price: 1850,
    stock: 24,
    imageUrl: '/src/assets/images/cat_home_living_1798401100817.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod-fullgrain-wallet',
    title: 'Full-Grain Leather Bifold Wallet',
    slug: 'full-grain-leather-bifold-wallet',
    sku: 'PA-AC-002',
    categoryId: 'cat-accessories',
    categoryName: 'Accessories',
    description:
      'Slim vegetable-tanned black leather bifold engineered for flat front-pocket carry. Six card slots and divided BDT note compartment.',
    price: 1450,
    stock: 40,
    imageUrl: '/src/assets/images/cat_accessories_1798401099317.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod-everyday-tee',
    title: 'Organic Bone Crewneck Tee',
    slug: 'organic-bone-crewneck-tee',
    sku: 'PA-FA-002',
    categoryId: 'cat-fashion',
    categoryName: 'Fashion',
    description:
      'Pre-shrunk 220 GSM ring-spun organic cotton tee with a refined ribbed collar tailored for humid coastal climates and layering.',
    price: 890,
    stock: 60,
    imageUrl: '/src/assets/images/cat_fashion_1798401099508.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod-travel-bottle',
    title: 'Double-Wall Insulated Steel Flask 750ml',
    slug: 'double-wall-insulated-steel-flask-750ml',
    sku: 'PA-SL-001',
    categoryId: 'cat-sports',
    categoryName: 'Sports & Lifestyle',
    description:
      'Leak-proof powder-coated stainless steel flask that keeps water chilled for 24 hours. Wide mouth opening for ice and easy rinsing.',
    price: 1150,
    stock: 35,
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod-training-mat',
    title: 'Natural Rubber Alignment Mat',
    slug: 'natural-rubber-alignment-mat',
    sku: 'PA-SL-002',
    categoryId: 'cat-sports',
    categoryName: 'Sports & Lifestyle',
    description:
      'High-grip 5mm dense exercise and yoga mat crafted with low-odor natural rubber base and sweat-resistant matte surface.',
    price: 2650,
    stock: 16,
    imageUrl: '',
    featured: false,
    isActive: true,
  },
];

function slugZoneId(division: string, district: string, area: string): string {
  return `${division}-${district}-${area}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function buildDefaultDeliveryZones(): SeedZone[] {
  const zones: SeedZone[] = [];
  for (const [division, districts] of Object.entries(BANGLADESH_LOCATIONS)) {
    for (const [district, areas] of Object.entries(districts)) {
      for (const area of areas) {
        const isInsideDhaka =
          division === 'Dhaka' &&
          district === 'Dhaka' &&
          DESIGNATED_DHAKA_CITY_AREAS.has(area);
        zones.push({
          id: slugZoneId(division, district, area),
          division,
          district,
          area,
          isInsideDhaka,
          isActive: true,
        });
      }
    }
  }
  return zones;
}
