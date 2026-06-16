import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  collection,
  collectionData,
  query,
  where,
  doc,
  docData,
  setDoc,
  updateDoc,
  serverTimestamp
} from '@angular/fire/firestore';
import { Order } from '../models/order.model';
import { Deliverer } from '../models/delivery.model';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

@Injectable({ providedIn: 'root' })
export class DeliveryService {
  private firestore = inject(FIRESTORE_SINGLETON);

  getAvailableOrders(): Observable<Order[]> {
    const ref = collection(this.firestore, 'orders');
    return collectionData(
      query(ref, where('status', 'in', ['ready', 'delivering'])),
      { idField: 'id' }
    ).pipe(
      map((orders: any[]) => orders.filter(o => !o.delivererId))
    ) as Observable<Order[]>;
  }

  acceptOrder(
    orderId: string,
    delivererId: string,
    delivererName: string
  ): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', orderId), {
      delivererId,
      delivererName,
      deliveryStatus: 'accepted',
      status: 'delivering',
      acceptedAt: serverTimestamp()
    });
  }

  confirmPickup(orderId: string): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', orderId), {
      deliveryStatus: 'picked',
      pickedAt: serverTimestamp()
    });
  }

  completeDelivery(orderId: string): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', orderId), {
      status: 'delivered',
      deliveryStatus: 'delivered',
      deliveredAt: serverTimestamp()
    });
  }

  cancelDelivery(orderId: string): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', orderId), {
      status: 'ready',
      deliveryStatus: null,
      delivererId: null,
      delivererName: null,
      acceptedAt: null
    });
  }

  getDeliveredOrders(delivererId: string): Observable<Order[]> {
    const ref = collection(this.firestore, 'orders');
    return collectionData(
      query(ref,
        where('delivererId', '==', delivererId),
        where('status', '==', 'delivered')
      ),
      { idField: 'id' }
    ) as Observable<Order[]>;
  }

  getCurrentOrder(delivererId: string): Observable<Order | null> {
    const ref = collection(this.firestore, 'orders');
    return collectionData(
      query(ref, where('delivererId', '==', delivererId)),
      { idField: 'id' }
    ).pipe(
      map((orders: any[]) => {
        const active = orders.find(o =>
          o.deliveryStatus === 'accepted' || o.deliveryStatus === 'picked'
        );
        return active || null;
      })
    );
  }

  getDeliverer(uid: string): Observable<Deliverer | null> {
    return docData(
      doc(this.firestore, 'deliverers', uid),
      { idField: 'id' }
    ) as Observable<Deliverer>;
  }

  registerDeliverer(data: Deliverer): Promise<void> {
    return setDoc(
      doc(this.firestore, 'deliverers', data.uid), data
    );
  }

  updateStatus(
    uid: string,
    status: 'online' | 'offline' | 'delivering'
  ): Promise<void> {
    return updateDoc(
      doc(this.firestore, 'deliverers', uid), { status }
    );
  }
}
