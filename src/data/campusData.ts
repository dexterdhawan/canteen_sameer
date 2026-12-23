import type { MenuCategory, MenuItem } from '../types';

export const HERO_CAFE_IMAGE = '/src/assets/images/hero_campus_cafe_1798025903886.jpg';

export const CAMPUS_INFO = {
  brandName: 'SSU Canteen',
  university: 'Sri Sai University, Palampur',
  addressLine1: 'Pathankot–Mandi National Highway (NH-154), Baijnath Road',
  addressLine2: 'VPO Sungal, Tehsil Palampur, District Kangra',
  regionPin: 'Himachal Pradesh – 176061, India',
  hoursWeekday: 'Monday – Saturday: 8:00 AM – 6:30 PM',
  hoursSunday: 'Sunday & University Holidays: 9:30 AM – 4:00 PM',
  phone: '+91 1894 233 010',
  email: 'canteen.desk@srisaiuniversity.edu.in',
  creatorName: 'Sameer',
  creatorProgram: 'BCA Final Year, School of Computer Applications',
  established: '2010',
};

export const MENU_CATEGORIES: Array<'All' | MenuCategory> = [
  'All',
  'Breakfast',
  'Snacks',
  'Meals',
  'Beverages',
  'Combos',
];

export const UNIVERSITY_DEPARTMENTS = [
  'Computer Applications (BCA / MCA)',
  'Engineering & Technology (B.Tech / M.Tech)',
  'Pharmacy (B.Pharm / D.Pharm)',
  'Management & Commerce (BBA / MBA / B.Com)',
  'Basic & Applied Sciences (B.Sc / M.Sc)',
  'Arts & Humanities (B.A / M.A)',
  'Faculty & Staff',
];

export const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
  'Faculty / Staff',
];

export const SAMPLE_MENU_SEED: Omit<MenuItem, 'id' | 'updatedAt'>[] = [
  {
    name: 'Kulhad Masala Chai & Samosa Plate',
    category: 'Snacks',
    description:
      'Two crisp golden potato samosas paired with cardamom-ginger chai in clay kulhad, mint chutney, and tamarind dip.',
    priceInr: 45,
    isVeg: true,
    prepMinutes: 6,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_chai_samosa_1798025904339.jpg',
  },
  {
    name: 'Himachali Rajma Chawal Bowl',
    category: 'Meals',
    description:
      'Slow-simmered Kangra-style red kidney beans over fragrant basmati rice with crisp onion rings and lime.',
    priceInr: 85,
    isVeg: true,
    prepMinutes: 10,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_rajma_chawal_1798025905261.jpg',
  },
  {
    name: 'Steamed Veg Momos (8 pcs)',
    category: 'Snacks',
    description:
      'Hand-pleated Himalayan vegetable dumplings steamed fresh in bamboo baskets with fiery red tomato-garlic chutney.',
    priceInr: 60,
    isVeg: true,
    prepMinutes: 12,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_veg_momos_1798025904308.jpg',
  },
  {
    name: 'Grilled Paneer Kathi Roll',
    category: 'Meals',
    description:
      'Char-grilled spiced paneer cubes, crunchy bell peppers, and mint-yogurt dressing tucked inside flaky paratha.',
    priceInr: 95,
    isVeg: true,
    prepMinutes: 10,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_paneer_roll_1798025906162.jpg',
  },
  {
    name: 'Crisp Masala Dosa',
    category: 'Breakfast',
    description:
      'Golden fermented crepe stuffed with tempered potato masala, served alongside coconut chutney and hot sambar.',
    priceInr: 90,
    isVeg: true,
    prepMinutes: 12,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_masala_dosa_1798025905787.jpg',
  },
  {
    name: 'Kangra Valley Cold Coffee',
    category: 'Beverages',
    description:
      'Chilled hand-beaten espresso blended with creamy milk, raw cane sugar, and a light dusting of cocoa.',
    priceInr: 65,
    isVeg: true,
    prepMinutes: 5,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_cold_coffee_1798027022904.jpg',
  },
  {
    name: 'Aloo Paratha with Curd & Pickle',
    category: 'Breakfast',
    description:
      'Two whole-wheat stuffed flatbreads toasted in butter, accompanied by cool dahi and homemade mango pickle.',
    priceInr: 70,
    isVeg: true,
    prepMinutes: 11,
    isAvailable: true,
    isFeatured: false,
    imageUrl: '/src/assets/images/dish_aloo_paratha_1798027021987.jpg',
  },
  {
    name: 'Lecture Break Study Combo',
    category: 'Combos',
    description:
      'Half plate steamed veg momos, toasted cheese sandwich, and one iced lemon tea or hot masala chai.',
    priceInr: 120,
    isVeg: true,
    prepMinutes: 12,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_study_combo_1798027022470.jpg',
  },
  {
    name: 'Punjabi Chole Bhature Plate',
    category: 'Meals',
    description:
      'Two puffy golden bhature served with slow-cooked spiced chickpeas, pickled green chili, red onions, and lime.',
    priceInr: 105,
    isVeg: true,
    prepMinutes: 12,
    isAvailable: true,
    isFeatured: true,
    imageUrl: '/src/assets/images/dish_chole_bhature_1798027024178.jpg',
  },
  {
    name: 'Bombay Grilled Veg Sandwich',
    category: 'Snacks',
    description:
      'Crisp butter-toasted sandwich layered with spiced potato, cucumber, tomato, bell pepper, cheese, and mint chutney.',
    priceInr: 75,
    isVeg: true,
    prepMinutes: 8,
    isAvailable: true,
    isFeatured: false,
    imageUrl: '/src/assets/images/dish_veg_sandwich_1798027024690.jpg',
  },
  {
    name: 'Thick Himachali Mango Lassi',
    category: 'Beverages',
    description:
      'Rich chilled yogurt blended with ripe mango pulp, finished with crushed green pistachios and saffron strands.',
    priceInr: 60,
    isVeg: true,
    prepMinutes: 4,
    isAvailable: true,
    isFeatured: false,
    imageUrl: '/src/assets/images/dish_mango_lassi_1798027024684.jpg',
  },
];

export const DISH_IMAGE_BY_NAME: Record<string, string> = Object.fromEntries(
  SAMPLE_MENU_SEED.map((dish) => [dish.name.toLowerCase(), dish.imageUrl]),
);

export function resolveDishImage(name: string, imageUrl: string): string {
  if (imageUrl && imageUrl.trim().length > 0) return imageUrl;
  return DISH_IMAGE_BY_NAME[name.trim().toLowerCase()] ?? '';
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatDateTime(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const d = (value as { toDate: () => Date }).toDate();
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  if (value instanceof Date) {
    return value.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return 'Just now';
}
