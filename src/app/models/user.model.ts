export interface User {
  id?: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin' | 'operador';
  createdAt?: any;
}

export interface Address {
  id?: string;
  userId: string;
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
}
