export const SIDEBAR_CATEGORIES = [
  { label: 'Dresses & Gowns', href: '/catalog' },
  { label: 'Tops & Tees', href: '/catalog' },
  { label: 'Ethnic & Sarees', href: '/catalog' },
  { label: 'Bottoms & Jeans', href: '/catalog' },
  { label: 'Jackets & Shrugs', href: '/catalog' },
  { label: 'Footwear & Heels', href: '/catalog' },
  { label: 'Bags & Accessories', href: '/catalog' },
  { label: 'Jewellery & Beauty', href: '/catalog' },
] as const;

export const HERO_SLIDES = [
  {
    id: '1',
    brandLabel: 'KIRNYA FASHION BRAND',
    title: 'KIRNYA WOMEN HAUTE COUTURE',
    subtitle: 'Exclusive 50% Off On Selected Designer Dresses & Gowns',
    ctaText: 'SHOP COLLECTION',
    backgroundImage:
      'https://images.unsplash.com/photo-1558171813-4c088753af8f?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: '2',
    brandLabel: 'KIRNYA FASHION BRAND',
    title: 'NEW SEASON ESSENTIALS',
    subtitle: 'Curated luxury apparel and accessories from our finest collections',
    ctaText: 'EXPLORE NOW',
    backgroundImage:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
  },
] as const;

export const CATALOG_CATEGORIES = [
  'ALL',
  'BAGS & ACCESSORIES',
  'DRESSES & GOWNS',
  'TOPS & TEES',
  'FOOTWEAR',
] as const;

export const SORT_OPTIONS = [
  'Featured',
  'Newest',
  'Price: Low to High',
  'Price: High to Low',
  'Highest Rated',
  'Most Popular',
  'Best Selling',
] as const;

export type Product = {
  id: string;
  image: string;
  brand: string;
  category: string;
  name: string;
  rating: number;
  reviewCount: number;
  soldCount: number;
  colors: string[];
  sizes: string[];
  price: number;
  originalPrice: number;
  inStock: boolean;
  badges: { label: string; color: string }[];
};

export const PRODUCTS: Product[] = [
  {
    id: 'p1',
    image:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    brand: 'MICHAEL KORS',
    category: 'Bags & Acc...',
    name: 'Michael Kors Small Leather Chain Crossbody',
    rating: 4.9,
    reviewCount: 210,
    soldCount: 0,
    colors: ['Soft Pink', 'Black'],
    sizes: ['S', 'M', 'L'],
    price: 3299,
    originalPrice: 5499,
    inStock: true,
    badges: [
      { label: 'NEW', color: '#000000' },
      { label: 'SALE', color: '#ef4444' },
      { label: 'TRENDING', color: '#3b82f6' },
    ],
  },
  {
    id: 'p2',
    image:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
    brand: 'VERO MODA',
    category: 'Dresses & ...',
    name: 'Vero Moda Off-Shoulder Velvet Midi Dress',
    rating: 4.8,
    reviewCount: 95,
    soldCount: 0,
    colors: ['Royal Navy', 'Ruby Red'],
    sizes: ['S', 'M', 'L'],
    price: 3999,
    originalPrice: 8999,
    inStock: true,
    badges: [
      { label: 'NEW', color: '#000000' },
      { label: 'BEST SELLER', color: '#f97316' },
      { label: 'FEATURED', color: '#6366f1' },
    ],
  },
  {
    id: 'p3',
    image:
      'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80',
    brand: 'ZARA',
    category: 'Tops & Tees',
    name: 'Zara Soft Satin Wrap Blouse',
    rating: 4.6,
    reviewCount: 128,
    soldCount: 12,
    colors: ['Ivory', 'Black'],
    sizes: ['S', 'M', 'L'],
    price: 2499,
    originalPrice: 3999,
    inStock: true,
    badges: [
      { label: 'SALE', color: '#ef4444' },
      { label: 'TRENDING', color: '#3b82f6' },
    ],
  },
  {
    id: 'p4',
    image:
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=80',
    brand: 'ALDO',
    category: 'Footwear',
    name: 'Aldo Pointed Toe Stiletto Heels',
    rating: 4.7,
    reviewCount: 64,
    soldCount: 5,
    colors: ['Nude', 'Black'],
    sizes: ['S', 'M', 'L'],
    price: 4599,
    originalPrice: 6999,
    inStock: true,
    badges: [{ label: 'BEST SELLER', color: '#f97316' }],
  },
];

export const formatINR = (amount: number) =>
  `₹${amount.toLocaleString('en-IN')}`;
