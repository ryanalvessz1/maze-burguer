import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
  docData,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where
} from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { Observable, from, of, Subject } from 'rxjs';
import { switchMap, catchError, tap } from 'rxjs/operators';
import { Product, Category } from '../models/product.model';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private firestore = inject(FIRESTORE_SINGLETON);
  private storage = inject(Storage);
  private productUpdated$ = new Subject<void>();

  getProducts(): Observable<Product[]> {
    return from(getDocs(query(collection(this.firestore, 'products'), where('status', '==', 'active')))).pipe(
      tap(snapshot => console.log('✅ Produtos ativos carregados:', snapshot.docs.length)),
      switchMap(snapshot => of(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)))),
      catchError(error => {
        console.error('❌ Erro ao carregar produtos ativos:', error);
        return of([]);
      })
    );
  }

  getAllProducts(): Observable<Product[]> {
    return from(getDocs(collection(this.firestore, 'products'))).pipe(
      switchMap(snapshot => of(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)))),
      catchError(error => {
        console.error('❌ Erro ao carregar produtos:', error);
        return of([]);
      })
    );
  }

  getProductsByCategory(categoryId: string): Observable<Product[]> {
    return from(
      getDocs(
        query(
          collection(this.firestore, 'products'),
          where('categoryId', '==', categoryId),
          where('status', '==', 'active')
        )
      )
    ).pipe(
      switchMap(snapshot => of(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)))),
      catchError(error => {
        console.error('❌ Erro ao carregar produtos por categoria:', error);
        return of([]);
      })
    );
  }

  getProduct(id: string): Observable<Product> {
    console.log('🔍 Buscando produto com ID:', id);
    return from(getDoc(doc(this.firestore, 'products', id))).pipe(
      tap(docSnapshot => {
        if (docSnapshot.exists()) {
          console.log('✅ Produto encontrado:', docSnapshot.data());
        } else {
          console.warn('⚠️ Produto não existe:', id);
        }
      }),
      switchMap(docSnapshot => {
        if (docSnapshot.exists()) {
          const product = { id: docSnapshot.id, ...docSnapshot.data() } as Product;
          return of(product);
        } else {
          return of({} as Product);
        }
      }),
      catchError(error => {
        console.error('❌ Erro ao buscar produto:', error);
        return of({} as Product);
      })
    );
  }

  addProduct(product: Product): Promise<any> {
    console.log('📝 Adicionando produto:', product);
    return addDoc(collection(this.firestore, 'products'), {
      ...product,
      status: 'active',
      createdAt: new Date()
    }).then(result => {
      this.productUpdated$.next();
      return result;
    });
  }

  onProductUpdated(): Observable<void> {
    return this.productUpdated$.asObservable();
  }

  updateProduct(id: string, data: Partial<Product>): Promise<void> {
    return updateDoc(doc(this.firestore, 'products', id), data).then(() => {
      this.productUpdated$.next();
    });
  }

  toggleStatus(id: string, status: 'active' | 'inactive'): Promise<void> {
    return updateDoc(doc(this.firestore, 'products', id), { status }).then(() => {
      this.productUpdated$.next();
    });
  }

  deleteProduct(id: string): Promise<void> {
    return deleteDoc(doc(this.firestore, 'products', id)).then(() => {
      this.productUpdated$.next();
    });
  }

  getCategories(): Observable<Category[]> {
    return from(getDocs(collection(this.firestore, 'categories'))).pipe(
      switchMap(snapshot => {
        const cats = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as Category))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        return of(cats);
      }),
      catchError(() => of([]))
    );
  }

  addCategory(category: Category): Promise<any> {
    return addDoc(collection(this.firestore, 'categories'), category);
  }

  updateCategory(id: string, data: Partial<Category>): Promise<void> {
    return updateDoc(doc(this.firestore, 'categories', id), data);
  }

  deleteCategory(id: string): Promise<void> {
    return deleteDoc(doc(this.firestore, 'categories', id));
  }

  async uploadImage(file: File): Promise<string> {
    const fileName = `products/${Date.now()}_${file.name}`;
    const storageRef = ref(this.storage, fileName);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  }
}
