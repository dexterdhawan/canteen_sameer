export type UserRole = 'student' | 'admin';

export type MenuCategory = 'Breakfast' | 'Snacks' | 'Meals' | 'Beverages' | 'Combos';

export type OrderStatus =
  | 'Placed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Paid';

export type InquiryStatus = 'New' | 'Resolved';

export type PageRoute =
  | 'home'
  | 'studio'
  | 'orders'
  | 'admin'
  | 'login'
  | 'signup'
  | 'about'
  | 'contact'
  | 'terms'
  | 'privacy';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  rollNumber: string;
  department: string;
  semester: string;
  phone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  priceInr: number;
  isVeg: boolean;
  prepMinutes: number;
  isAvailable: boolean;
  isFeatured: boolean;
  imageUrl: string;
  updatedAt?: unknown;
}

export interface CartItem {
  item: MenuItem;
  qty: number;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  priceInr: number;
  qty: number;
}

export interface Order {
  id: string;
  tokenNumber: string;
  userId: string;
  customerName: string;
  rollNumber: string;
  items: OrderLineItem[];
  totalAmount: number;
  paymentMethod: 'Pay at Counter';
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  userId: string;
  status: InquiryStatus;
  createdAt?: unknown;
}

export const BLUEPRINT_LIMITS = {
  displayName: { min: 2, max: 80 },
  email: { min: 5, max: 160 },
  rollNumber: { min: 2, max: 32, pattern: /^[A-Za-z0-9/\- ]+$/ },
  department: { min: 2, max: 60 },
  semester: { min: 1, max: 24 },
  phone: { min: 7, max: 20, pattern: /^[0-9+\-() ]+$/ },
  menuName: { min: 2, max: 80 },
  menuDesc: { min: 5, max: 240 },
  menuPrice: { min: 1, max: 5000 },
  menuPrep: { min: 1, max: 120 },
  orderMaxItems: 15,
  orderNotesMax: 200,
  inquirySubject: { min: 3, max: 120 },
  inquiryMessage: { min: 10, max: 1000 },
} as const;
