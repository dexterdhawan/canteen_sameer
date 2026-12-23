import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { SAMPLE_MENU_SEED } from '../data/campusData';
import {
  BLUEPRINT_LIMITS,
  type CartItem,
  type InquiryStatus,
  type MenuCategory,
  type MenuItem,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type UserProfile,
} from '../types';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function fetchMenuItems(): Promise<MenuItem[]> {
  const path = 'menuItems';
  try {
    const q = query(collection(db, path), orderBy('name', 'asc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncSampleMenu(): Promise<{ added: number; updated: number }> {
  const path = 'menuItems';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(60)));
    const existingByName = new Map<string, { id: string; imageUrl: string }>();
    existingSnap.docs.forEach((snapDoc) => {
      const data = snapDoc.data() as Partial<MenuItem>;
      if (data.name) {
        existingByName.set(data.name.trim().toLowerCase(), {
          id: snapDoc.id,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
        });
      }
    });

    const batch = writeBatch(db);
    let added = 0;
    let updated = 0;

    SAMPLE_MENU_SEED.forEach((dish) => {
      const key = dish.name.trim().toLowerCase();
      const found = existingByName.get(key);
      if (!found) {
        const ref = doc(collection(db, path));
        batch.set(ref, {
          ...dish,
          updatedAt: serverTimestamp(),
        });
        added += 1;
      } else if (!found.imageUrl && dish.imageUrl) {
        batch.update(doc(db, path, found.id), {
          imageUrl: dish.imageUrl,
          updatedAt: serverTimestamp(),
        });
        updated += 1;
      }
    });

    if (added > 0 || updated > 0) {
      await batch.commit();
    }
    return { added, updated };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleMenuOnce(): Promise<number> {
  const result = await syncSampleMenu();
  return result.added;
}

export interface MenuItemInput {
  name: string;
  category: MenuCategory;
  description: string;
  priceInr: number;
  isVeg: boolean;
  prepMinutes: number;
  isAvailable: boolean;
  isFeatured: boolean;
  imageUrl: string;
}

function validateMenuItemInput(input: MenuItemInput): MenuItemInput {
  const name = input.name.trim().slice(0, BLUEPRINT_LIMITS.menuName.max);
  const description = input.description.trim().slice(0, BLUEPRINT_LIMITS.menuDesc.max);
  const priceInr = Number(input.priceInr);
  const prepMinutes = Number(input.prepMinutes);
  const imageUrl = input.imageUrl.trim().slice(0, 300);

  if (name.length < BLUEPRINT_LIMITS.menuName.min) {
    throw new Error('Dish name must be at least 2 characters.');
  }
  if (description.length < BLUEPRINT_LIMITS.menuDesc.min) {
    throw new Error('Description must be at least 5 characters.');
  }
  if (
    !Number.isFinite(priceInr) ||
    priceInr < BLUEPRINT_LIMITS.menuPrice.min ||
    priceInr > BLUEPRINT_LIMITS.menuPrice.max
  ) {
    throw new Error('Price must be between ₹1 and ₹5,000.');
  }
  if (
    !Number.isFinite(prepMinutes) ||
    prepMinutes < BLUEPRINT_LIMITS.menuPrep.min ||
    prepMinutes > BLUEPRINT_LIMITS.menuPrep.max
  ) {
    throw new Error('Preparation time must be between 1 and 120 minutes.');
  }
  if (
    imageUrl !== '' &&
    !/^\/src\/assets\/images\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp)$/.test(imageUrl) &&
    !/^https:\/\/.*$/.test(imageUrl)
  ) {
    throw new Error('Image URL must be an https:// link or leave it blank.');
  }

  return {
    ...input,
    name,
    description,
    priceInr,
    prepMinutes,
    imageUrl,
  };
}

export async function createMenuItem(input: MenuItemInput): Promise<void> {
  const clean = validateMenuItemInput(input);
  const path = 'menuItems';
  try {
    await addDoc(collection(db, path), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMenuItem(itemId: string, input: MenuItemInput): Promise<void> {
  const clean = validateMenuItemInput(input);
  const path = `menuItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'menuItems', itemId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMenuAvailability(
  item: MenuItem,
  isAvailable: boolean,
): Promise<void> {
  const path = `menuItems/${item.id}`;
  try {
    await updateDoc(doc(db, 'menuItems', item.id), {
      isAvailable,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  const path = `menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function placeOrderWithToken(
  profile: UserProfile,
  cartItems: CartItem[],
  notes: string,
): Promise<Order> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== profile.uid) {
    throw new Error('Please sign in to place your order.');
  }
  if (cartItems.length === 0) {
    throw new Error('Your cart is empty.');
  }
  if (cartItems.length > BLUEPRINT_LIMITS.orderMaxItems) {
    throw new Error(`Orders can contain at most ${BLUEPRINT_LIMITS.orderMaxItems} unique dishes.`);
  }

  const sanitizedItems = cartItems.map(({ item, qty }) => ({
    itemId: item.id,
    name: item.name.slice(0, BLUEPRINT_LIMITS.menuName.max),
    priceInr: Number(item.priceInr),
    qty: Math.max(1, Math.min(25, Math.round(qty))),
  }));

  const totalAmount = sanitizedItems.reduce((sum, entry) => sum + entry.priceInr * entry.qty, 0);
  const cleanNotes = notes.trim().slice(0, BLUEPRINT_LIMITS.orderNotesMax);
  const todayKey = getTodayDateKey();
  const counterRef = doc(db, 'counters', 'dailyToken');
  const orderRef = doc(collection(db, 'orders'));

  try {
    const tokenNumber = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      let nextNum = 101;
      if (counterSnap.exists()) {
        const data = counterSnap.data() as { dateKey?: string; lastNumber?: number };
        if (data.dateKey === todayKey && typeof data.lastNumber === 'number') {
          nextNum = data.lastNumber + 1;
        }
      }
      const generatedToken = `SSU-${nextNum}`;

      tx.set(counterRef, {
        dateKey: todayKey,
        lastNumber: nextNum,
      });

      tx.set(orderRef, {
        tokenNumber: generatedToken,
        userId: uid,
        customerName: profile.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
        rollNumber: profile.rollNumber.slice(0, BLUEPRINT_LIMITS.rollNumber.max),
        items: sanitizedItems,
        totalAmount,
        paymentMethod: 'Pay at Counter',
        paymentStatus: 'Unpaid',
        status: 'Placed',
        notes: cleanNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return generatedToken;
    });

    return {
      id: orderRef.id,
      tokenNumber,
      userId: uid,
      customerName: profile.displayName,
      rollNumber: profile.rollNumber,
      items: sanitizedItems,
      totalAmount,
      paymentMethod: 'Pay at Counter',
      paymentStatus: 'Unpaid',
      status: 'Placed',
      notes: cleanNotes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
}

export async function cancelStudentOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  status: OrderStatus,
  paymentStatus: PaymentStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface InquiryInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function submitContactInquiry(input: InquiryInput): Promise<void> {
  const name = input.name.trim().slice(0, BLUEPRINT_LIMITS.displayName.max);
  const email = input.email.trim().slice(0, BLUEPRINT_LIMITS.email.max);
  const subject = input.subject.trim().slice(0, BLUEPRINT_LIMITS.inquirySubject.max);
  const message = input.message.trim().slice(0, BLUEPRINT_LIMITS.inquiryMessage.max);

  if (name.length < BLUEPRINT_LIMITS.displayName.min) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (email.length < BLUEPRINT_LIMITS.email.min || !email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (subject.length < BLUEPRINT_LIMITS.inquirySubject.min) {
    throw new Error('Please add a brief subject.');
  }
  if (message.length < BLUEPRINT_LIMITS.inquiryMessage.min) {
    throw new Error('Please share at least 10 characters in your message.');
  }

  const path = 'inquiries';
  try {
    await addDoc(collection(db, path), {
      name,
      email,
      subject,
      message,
      userId: auth.currentUser?.uid ?? '',
      status: 'New',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
