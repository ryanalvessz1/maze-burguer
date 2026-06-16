export interface Deliverer {
  id?: string;
  uid: string;
  name: string;
  email: string;
  age: number;
  cpf: string;
  phone?: string;
  photoURL?: string;
  status: 'online' | 'offline' | 'delivering';
  rating: number;
  totalDeliveries: number;
  todayEarnings: number;
  todayDeliveries: number;
  currentOrderId?: string;
  vehicleType: 'moto' | 'bicicleta';
  motorcycleModel?: string;
  createdAt: Date;
}
