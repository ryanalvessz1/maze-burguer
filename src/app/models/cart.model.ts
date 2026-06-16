import { Extra } from './product.model';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
  extras: Extra[];
  note?: string;
  subtotal: number;
  selectedOptions?: Record<string, any>;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}
