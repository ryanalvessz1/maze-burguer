import { Injectable, inject } from '@angular/core';
import {
  collection, collectionData, doc,
  addDoc, updateDoc, deleteDoc, query, where, orderBy
} from '@angular/fire/firestore';
import { Observable, catchError, of } from 'rxjs';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

export interface Notice {
  id?: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  active: boolean;
  createdAt?: any;
}

@Injectable({ providedIn: 'root' })
export class NoticesService {
  private firestore = inject(FIRESTORE_SINGLETON);

  getNotices(): Observable<Notice[]> {
    const ref = collection(this.firestore, 'notices');
    return (collectionData(
      query(ref, orderBy('createdAt', 'desc')),
      { idField: 'id' }
    ) as Observable<Notice[]>).pipe(catchError(() => of([])));
  }

  getActiveNotices(): Observable<Notice[]> {
    const ref = collection(this.firestore, 'notices');
    return (collectionData(
      query(ref, where('active', '==', true)),
      { idField: 'id' }
    ) as Observable<Notice[]>).pipe(catchError(() => of([])));
  }

  addNotice(notice: Omit<Notice, 'id' | 'createdAt'>): Promise<any> {
    return addDoc(collection(this.firestore, 'notices'), {
      ...notice,
      createdAt: new Date()
    });
  }

  toggleNotice(id: string, active: boolean): Promise<void> {
    return updateDoc(doc(this.firestore, 'notices', id), { active });
  }

  deleteNotice(id: string): Promise<void> {
    return deleteDoc(doc(this.firestore, 'notices', id));
  }

  updateNotice(id: string, data: Partial<Notice>): Promise<void> {
    return updateDoc(doc(this.firestore, 'notices', id), data);
  }
}
