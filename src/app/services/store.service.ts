import { Injectable, inject } from '@angular/core';
import { doc, docData, getDoc, setDoc, addDoc, collection, collectionData, orderBy, query, updateDoc, onSnapshot } from '@angular/fire/firestore';
import { Observable, catchError, map, of } from 'rxjs';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

export interface StoreStatus {
  isOpen: boolean;
  openedAt?: any;
  closedAt?: any;
  openedBy?: string;
}

export interface CashRegister {
  id?: string;
  openedAt: any;
  closedAt?: any;
  openedBy: string;
  totalOrders?: number;
  totalRevenue?: number;
  summary?: any;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  whatsapp: string;
  deliveryFee: number;
  minOrder: number;
  estimatedMinutes: number;
  neighborhoods: string[];
  openTime: string;
  closeTime: string;
  workDays: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Maze Burger',
  phone: '(11) 99999-9999',
  whatsapp: '5511999999999',
  deliveryFee: 5.99,
  minOrder: 20,
  estimatedMinutes: 35,
  neighborhoods: ['Centro', 'Jardins', 'Vila Nova', 'Bela Vista'],
  openTime: '11:00',
  closeTime: '23:00',
  workDays: 'Seg–Dom'
};

@Injectable({ providedIn: 'root' })
export class StoreService {
  private firestore = inject(FIRESTORE_SINGLETON);
  private storeStatusCache: StoreStatus | null = null;

  getStoreStatus(): Observable<StoreStatus> {
    return new Observable(observer => {
      // Primeiro, tenta usar o cache local (localStorage)
      const cached = localStorage.getItem('maze_store_status');
      if (cached) {
        try {
          this.storeStatusCache = JSON.parse(cached);
          observer.next(this.storeStatusCache!);
          console.log('[CACHE] Usando cache local:', this.storeStatusCache);
        } catch (e) {
          console.log('[CACHE] Erro ao parsear cache');
        }
      }

      // Depois, escuta mudanças em tempo real no Firestore
      const docRef = doc(this.firestore, 'store', 'status');
      const unsubscribe = onSnapshot(
        docRef,
        snapshot => {
          if (!snapshot.exists()) {
            console.log('[FIRESTORE] Documento não existe, retornando isOpen: false');
            const emptyStatus = { isOpen: false } as StoreStatus;
            this.storeStatusCache = emptyStatus;
            localStorage.setItem('maze_store_status', JSON.stringify(emptyStatus));
            observer.next(emptyStatus);
          } else {
            const data = snapshot.data() as StoreStatus;
            console.log('[FIRESTORE] Real-time update - store/status:', data);
            this.storeStatusCache = data;
            // Atualiza o cache local
            localStorage.setItem('maze_store_status', JSON.stringify(data));
            observer.next(data);
          }
        },
        err => {
          console.error('[FIRESTORE] ❌ Erro ao monitorar status:', err);
          // Se houver erro, usa o cache local
          if (this.storeStatusCache) {
            observer.next(this.storeStatusCache as StoreStatus);
          } else {
            observer.next({ isOpen: false } as StoreStatus);
          }
        }
      );

      return () => unsubscribe();
    });
  }

  isOpen(): Observable<boolean> {
    return this.getStoreStatus().pipe(
      map(s => {
        console.log('[FIRESTORE] isOpen retornando:', s?.isOpen ?? false);
        return s?.isOpen ?? false;
      })
    );
  }

  openStore(adminName: string): Promise<void> {
    console.log('[FIRESTORE] Abrindo loja com setDoc...');
    const status = {
      isOpen: true,
      openedAt: new Date(),
      openedBy: adminName
    };
    // Atualiza cache local imediatamente
    localStorage.setItem('maze_store_status', JSON.stringify(status));

    return setDoc(doc(this.firestore, 'store', 'status'), status).then(() => {
      console.log('[FIRESTORE] ✅ Documento salvo: store/status = isOpen: true');
    }).catch(err => {
      console.error('[FIRESTORE] ❌ Erro ao salvar:', err);
      throw err;
    });
  }

  closeStore(summary: any): Promise<void> {
    console.log('[FIRESTORE] Fechando loja...');
    return setDoc(doc(this.firestore, 'store', 'status'), {
      isOpen: false,
      closedAt: new Date(),
      summary
    }).then(() => {
      console.log('[FIRESTORE] ✅ Documento salvo: store/status = isOpen: false');
    }).catch(err => {
      console.error('[FIRESTORE] ❌ Erro ao salvar:', err);
      throw err;
    });
  }

  saveCashRegister(register: CashRegister): Promise<any> {
    return addDoc(collection(this.firestore, 'cash_registers'), {
      ...register,
      closedAt: new Date()
    });
  }

  getCashHistory(): Observable<CashRegister[]> {
    const ref = collection(this.firestore, 'cash_registers');
    return collectionData(query(ref, orderBy('openedAt', 'desc')), { idField: 'id' }) as Observable<CashRegister[]>;
  }

  getSettings(): Observable<StoreSettings> {
    return (docData(doc(this.firestore, 'store', 'settings')) as Observable<StoreSettings>).pipe(
      map(s => s ?? DEFAULT_SETTINGS),
      catchError(() => of(DEFAULT_SETTINGS))
    );
  }

  saveSettings(settings: StoreSettings): Promise<void> {
    return setDoc(doc(this.firestore, 'store', 'settings'), settings);
  }
}
