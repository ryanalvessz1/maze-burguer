import { Address } from './user.model';
import { Extra } from './product.model';

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'cancelled';
export type PaymentMethod = 'pix' | 'credit' | 'debit' | 'cash' | 'machine' | 'presencial';

export interface OrderExtras {
  talher?: boolean;
  guardanapo?: boolean;
  canudo?: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
  extras: Extra[];
  note?: string;
  subtotal: number;
}

export interface Order {
  id?: string;
  userId: string;
  userName: string;
  status: OrderStatus;
  items: OrderItem[];
  address: Address;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  payOnDelivery?: boolean;
  paymentStatus: PaymentStatus;
  pixCode?: string;
  mpPaymentId?: string;
  deliveryCode?: string;
  extras?: OrderExtras;
  delivererId?: string;
  delivererName?: string;
  deliveryStatus?: 'waiting' | 'accepted' | 'picked' | 'delivered';
  createdAt?: any;
  updatedAt?: any;
  acceptedAt?: any;
  pickedAt?: any;
  deliveredAt?: any;
}

export interface Delivery {
  id?: string;
  orderId: string;
  status: OrderStatus;
  estimatedMinutes: number;
  currentLat?: number;
  currentLng?: number;
  updatedAt?: any;
}

export interface Review {
  id?: string;
  orderId: string;
  userId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt?: any;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Em pedido',
  accepted: 'Aceito',
  preparing: 'Em preparo',
  ready: 'Pronto',
  delivering: 'Saiu para entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado'
};

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'pending', 'accepted', 'preparing', 'ready', 'delivering', 'delivered'
];
