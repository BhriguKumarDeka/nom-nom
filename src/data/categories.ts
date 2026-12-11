import type { CategoryId } from '../types/grocery';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  badgeBg: string;
  dotColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'fruits-vegetables',
    label: 'Fruits & Vegetables',
    shortLabel: 'Produce',
    badgeBg: 'bg-[#E9F2E4] text-[#35522B] border-[#B9D4AE]',
    dotColor: '#7EA96C',
  },
  {
    id: 'dairy',
    label: 'Dairy',
    shortLabel: 'Dairy',
    badgeBg: 'bg-[#FFF3CC] text-[#5C4415] border-[#FFE49A]',
    dotColor: '#E5B94C',
  },
  {
    id: 'bakery',
    label: 'Bakery',
    shortLabel: 'Bakery',
    badgeBg: 'bg-[#FCE8DC] text-[#6B3322] border-[#F4C4AE]',
    dotColor: '#E38A67',
  },
  {
    id: 'meat-seafood',
    label: 'Meat & Seafood',
    shortLabel: 'Meat & Fish',
    badgeBg: 'bg-[#FDE4DE] text-[#6E2A1E] border-[#F28B72]',
    dotColor: '#E06B53',
  },
  {
    id: 'snacks',
    label: 'Snacks',
    shortLabel: 'Snacks',
    badgeBg: 'bg-[#F1ECFA] text-[#45356B] border-[#D8CCF2]',
    dotColor: '#9C82D4',
  },
  {
    id: 'beverages',
    label: 'Beverages',
    shortLabel: 'Drinks',
    badgeBg: 'bg-[#E5F2F8] text-[#264B5E] border-[#B7D7E8]',
    dotColor: '#67A4C4',
  },
  {
    id: 'household',
    label: 'Household',
    shortLabel: 'Household',
    badgeBg: 'bg-[#F4EEE6] text-[#493C35] border-[#DFD3C3]',
    dotColor: '#887B70',
  },
  {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    badgeBg: 'bg-[#F7F2EA] text-[#493C35] border-[#EFE6DA]',
    dotColor: '#A6988B',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>,
);

export const VALID_CATEGORY_IDS = new Set<CategoryId>(CATEGORIES.map((c) => c.id));

const CATEGORY_KEYWORDS: Array<{ category: CategoryId; keywords: string[] }> = [
  {
    category: 'dairy',
    keywords: [
      'milk',
      'cheese',
      'butter',
      'yogurt',
      'yoghurt',
      'cream',
      'egg',
      'eggs',
      'paneer',
      'ghee',
      'curd',
      'kefir',
      'mozzarella',
      'cheddar',
      'parmesan',
      'cottage cheese',
      'sour cream',
      'ice cream',
    ],
  },
  {
    category: 'bakery',
    keywords: [
      'bread',
      'loaf',
      'bagel',
      'baguette',
      'croissant',
      'bun',
      'buns',
      'roll',
      'rolls',
      'muffin',
      'pastry',
      'tortilla',
      'pita',
      'naan',
      'brioche',
      'sourdough',
      'donut',
      'cake',
    ],
  },
  {
    category: 'fruits-vegetables',
    keywords: [
      'apple',
      'apples',
      'banana',
      'bananas',
      'orange',
      'oranges',
      'lemon',
      'lime',
      'tomato',
      'tomatoes',
      'potato',
      'potatoes',
      'onion',
      'onions',
      'garlic',
      'ginger',
      'carrot',
      'carrots',
      'broccoli',
      'spinach',
      'lettuce',
      'kale',
      'cucumber',
      'pepper',
      'peppers',
      'avocado',
      'berry',
      'berries',
      'strawberry',
      'strawberries',
      'blueberry',
      'blueberries',
      'grape',
      'grapes',
      'mango',
      'pineapple',
      'watermelon',
      'pear',
      'peach',
      'mushroom',
      'mushrooms',
      'cilantro',
      'coriander',
      'parsley',
      'celery',
      'zucchini',
      'corn',
      'peas',
      'cabbage',
      'cauliflower',
      'fruit',
      'veg',
      'vegetable',
      'salad',
    ],
  },
  {
    category: 'meat-seafood',
    keywords: [
      'chicken',
      'beef',
      'pork',
      'lamb',
      'turkey',
      'bacon',
      'sausage',
      'ham',
      'steak',
      'mince',
      'salmon',
      'tuna',
      'shrimp',
      'prawn',
      'prawns',
      'fish',
      'cod',
      'tilapia',
      'crab',
      'seafood',
      'meat',
    ],
  },
  {
    category: 'beverages',
    keywords: [
      'water',
      'coffee',
      'tea',
      'juice',
      'soda',
      'cola',
      'sparkling',
      'lemonade',
      'oat milk',
      'almond milk',
      'soy milk',
      'smoothie',
      'kombucha',
      'matcha',
      'espresso',
      'drink',
      'beer',
      'wine',
      'cider',
    ],
  },
  {
    category: 'snacks',
    keywords: [
      'chips',
      'crisps',
      'cookie',
      'cookies',
      'biscuit',
      'biscuits',
      'chocolate',
      'candy',
      'popcorn',
      'pretzel',
      'pretzels',
      'cracker',
      'crackers',
      'nuts',
      'almonds',
      'cashews',
      'peanuts',
      'granola bar',
      'snack',
      'gummies',
      'trail mix',
    ],
  },
  {
    category: 'household',
    keywords: [
      'soap',
      'detergent',
      'shampoo',
      'conditioner',
      'toothpaste',
      'toothbrush',
      'tissue',
      'tissues',
      'toilet paper',
      'paper towel',
      'paper towels',
      'napkin',
      'napkins',
      'sponge',
      'sponges',
      'trash bag',
      'garbage bag',
      'bin bag',
      'foil',
      'wrap',
      'bleach',
      'cleaner',
      'dish soap',
      'laundry',
      'batteries',
      'candle',
    ],
  },
];

/**
 * Suggests a category based on keywords in the item name.
 * Falls back to `fallback` (defaulting to 'other') when no match is found.
 */
export function suggestCategory(
  itemName: string,
  fallback: CategoryId = 'other',
): CategoryId {
  const normalized = itemName.trim().toLowerCase();
  if (!normalized) return fallback;

  // Check multi-word phrases first, then word-boundary matches, then substring matches
  for (const group of CATEGORY_KEYWORDS) {
    for (const kw of group.keywords) {
      if (kw.includes(' ') && normalized.includes(kw)) {
        return group.category;
      }
    }
  }

  const words = normalized.split(/[\s,/-]+/).filter(Boolean);
  for (const group of CATEGORY_KEYWORDS) {
    for (const kw of group.keywords) {
      if (!kw.includes(' ') && words.includes(kw)) {
        return group.category;
      }
    }
  }

  for (const group of CATEGORY_KEYWORDS) {
    for (const kw of group.keywords) {
      if (!kw.includes(' ') && kw.length >= 4 && normalized.includes(kw)) {
        return group.category;
      }
    }
  }

  return fallback;
}

export const COMMON_UNITS = [
  'pcs',
  'kg',
  'g',
  'litres',
  'ml',
  'loaf',
  'pack',
  'bunch',
  'dozen',
  'bottle',
  'can',
  'box',
];
