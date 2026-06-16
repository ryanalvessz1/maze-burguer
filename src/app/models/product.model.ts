export interface Category {
  id?: string;
  name: string;
  slug: string;
  icon: string;
  order: number;
  status: 'active' | 'inactive';
}

export interface Extra {
  id?: string;
  name: string;
  price: number;
  required: boolean;
  quantity?: number;
}

export interface ProductOption {
  label: string;
  value: string;
  extraPrice?: number;
}

export interface ProductOptionGroup {
  id: string;
  title: string;
  required: boolean;
  maxSelect: number;
  options: ProductOption[];
}

export interface Product {
  id?: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  categoryId: string;
  categoryName?: string;
  ingredients: string[];
  extras: Extra[];
  status: 'active' | 'inactive';
  outOfStock?: boolean;
  createdAt?: any;
  optionGroups?: ProductOptionGroup[];
}
