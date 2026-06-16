import { Injectable, inject } from '@angular/core';
import {
  collection,
  collectionData,
  doc,
  docData,
  addDoc,
  updateDoc,
  setDoc,
  query,
  where,
  orderBy,
  deleteDoc,
  getDocs,
  serverTimestamp,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { tap, map } from 'rxjs/operators';
import { Order, OrderStatus, Delivery, Review } from '../models/order.model';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private firestore = inject(FIRESTORE_SINGLETON);

  createOrder(order: Order): Promise<any> {
    console.log('[FIRESTORE] Salvando pedido na coleção "orders":', order);
    return addDoc(collection(this.firestore, 'orders'), {
      ...order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
      .then((docRef) => {
        console.log('[FIRESTORE] ✅ Pedido salvo com sucesso. ID:', docRef.id);
        return docRef;
      })
      .catch((err) => {
        console.error('[FIRESTORE] ❌ Erro ao salvar pedido:', err);
        throw err;
      });
  }

  getOrder(id: string): Observable<Order> {
    return docData(doc(this.firestore, 'orders', id), { idField: 'id' }) as Observable<Order>;
  }

  getUserOrders(userId: string): Observable<Order[]> {
    const ref = collection(this.firestore, 'orders');
    return (collectionData(query(ref, where('userId', '==', userId)), {
      idField: 'id',
    }) as Observable<Order[]>).pipe(
      map((orders: Order[]) =>
        orders.slice().sort((a, b) => {
          const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return tb - ta;
        })
      )
    );
  }

  getAllOrders(): Observable<Order[]> {
    console.log('[FIRESTORE] getAllOrders() chamado - criando query');
    const ref = collection(this.firestore, 'orders');
    const q = query(ref, orderBy('createdAt', 'desc'));
    console.log('[FIRESTORE] Query criada:', q);

    const orders$ = collectionData(q, { idField: 'id' }) as Observable<Order[]>;
    return orders$.pipe(
      tap((orders: Order[]) => {
        console.log('[FIRESTORE] getAllOrders retornou', orders.length, 'pedidos:', orders);
      }),
    );
  }

  getActiveOrders(): Observable<Order[]> {
    const ref = collection(this.firestore, 'orders');
    return collectionData(
      query(
        ref,
        where('status', 'in', ['pending', 'accepted', 'preparing', 'ready', 'delivering']),
        orderBy('createdAt', 'desc'),
      ),
      { idField: 'id' },
    ) as Observable<Order[]>;
  }

  updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', id), { status, updatedAt: serverTimestamp() });
  }

  updatePaymentStatus(id: string, paymentStatus: string): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', id), { paymentStatus, updatedAt: serverTimestamp() });
  }

  getDelivery(orderId: string): Observable<Delivery> {
    return docData(doc(this.firestore, 'deliveries', orderId), {
      idField: 'id',
    }) as Observable<Delivery>;
  }

  createDelivery(orderId: string): Promise<void> {
    const delivery: Delivery = {
      orderId,
      status: 'pending',
      estimatedMinutes: 40,
      currentLat: -23.5505,
      currentLng: -46.6333,
      updatedAt: serverTimestamp(),
    };
    return setDoc(doc(this.firestore, 'deliveries', orderId), { ...delivery });
  }

  cancelOrder(id: string): Promise<void> {
    return updateDoc(doc(this.firestore, 'orders', id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  }

  saveReview(review: Review): Promise<any> {
    return addDoc(collection(this.firestore, 'reviews'), { ...review, createdAt: serverTimestamp() });
  }

  getReviewByOrder(orderId: string): Observable<Review[]> {
    const ref = collection(this.firestore, 'reviews');
    return collectionData(query(ref, where('orderId', '==', orderId)), {
      idField: 'id',
    }) as Observable<Review[]>;
  }

  async deleteDeliveredOrders(): Promise<number> {
    const ref = collection(this.firestore, 'orders');
    const snap = await getDocs(query(ref, where('status', 'in', ['delivered', 'cancelled'])));
    await Promise.all(snap.docs.map(d => deleteDoc(doc(this.firestore, 'orders', d.id))));
    return snap.docs.length;
  }

  async deleteAllOrders(): Promise<number> {
    const ref = collection(this.firestore, 'orders');
    const snap = await getDocs(ref);
    await Promise.all(snap.docs.map(d => deleteDoc(doc(this.firestore, 'orders', d.id))));
    return snap.docs.length;
  }
}
