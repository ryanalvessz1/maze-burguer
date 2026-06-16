import { Injectable, inject } from '@angular/core';
import { collection, addDoc, getDocs, deleteDoc, doc, setDoc } from '@angular/fire/firestore';
import { FIRESTORE_SINGLETON } from '../core/services/firestore-singleton';

@Injectable({ providedIn: 'root' })
export class SeedService {
  private firestore = inject(FIRESTORE_SINGLETON);

  async seedAll(): Promise<void> {
    await this.seedCategories();
    await this.seedProducts();
    await this.initStore();
  }

  private async seedCategories(): Promise<void> {
    const categories = [
      { name: 'Hambúrgueres', slug: 'hamburgueres', icon: '🍔', order: 1, status: 'active' },
      { name: 'Batatas',      slug: 'batatas',      icon: '🍟', order: 2, status: 'active' },
      { name: 'Bebidas',      slug: 'bebidas',      icon: '🥤', order: 3, status: 'active' },
      { name: 'Combos',       slug: 'combos',       icon: '🎁', order: 4, status: 'active' },
    ];
    const ref = collection(this.firestore, 'categories');
    const snap = await getDocs(ref);
    if (!snap.empty) return;
    for (const cat of categories) {
      await addDoc(ref, cat);
    }
  }

  async seedProducts(): Promise<void> {
    const catSnap = await getDocs(collection(this.firestore, 'categories'));
    const cats: Record<string, string> = {};
    catSnap.forEach(d => { cats[d.data()['slug']] = d.id; });

    const prodSnap = await getDocs(collection(this.firestore, 'products'));
    if (!prodSnap.empty) return;

    const products = [
      // Hambúrgueres
      {
        name: 'Maze Classic', price: 28.90, categoryId: cats['hamburgueres'],
        description: 'Smash burger 150g, queijo cheddar, alface, tomate, molho especial',
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500',
        ingredients: ['Pão brioche','Smash 150g','Queijo cheddar','Alface','Tomate','Molho especial'],
        extras: [], status: 'active'
      },
      {
        name: 'Maze Double', price: 39.90, categoryId: cats['hamburgueres'],
        description: 'Duplo smash 300g, queijo duplo, picles, cebola caramelizada',
        imageUrl: 'https://images.unsplash.com/photo-1586816001966-79b736744398?w=500',
        ingredients: ['Pão australiano','2x Smash 150g','Queijo duplo','Picles','Cebola caramelizada'],
        extras: [], status: 'active'
      },
      {
        name: 'Maze Bacon', price: 34.90, categoryId: cats['hamburgueres'],
        description: 'Smash 150g, bacon crocante, queijo suíço, molho barbecue',
        imageUrl: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=500',
        ingredients: ['Pão brioche','Smash 150g','Bacon crocante','Queijo suíço','Molho barbecue'],
        extras: [], status: 'active'
      },
      {
        name: 'Maze Frango', price: 26.90, categoryId: cats['hamburgueres'],
        description: 'Frango crocante, alface americana, tomate, maionese de ervas',
        imageUrl: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500',
        ingredients: ['Pão brioche','Frango crocante','Alface americana','Tomate','Maionese de ervas'],
        extras: [], status: 'active'
      },
      {
        name: 'Maze Veggie', price: 27.90, categoryId: cats['hamburgueres'],
        description: 'Hambúrguer de grão-de-bico, queijo vegano, rúcula, tomate seco',
        imageUrl: 'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500',
        ingredients: ['Pão integral','Grão-de-bico','Queijo vegano','Rúcula','Tomate seco'],
        extras: [], status: 'active'
      },
      // Batatas
      {
        name: 'Batata Frita Simples', price: 16.90, categoryId: cats['batatas'],
        description: 'Batata frita crocante, temperada com sal e ervas',
        imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500',
        ingredients: ['Batata','Sal','Ervas'], extras: [], status: 'active'
      },
      {
        name: 'Batata Rústica', price: 18.90, categoryId: cats['batatas'],
        description: 'Batata com casca, temperada com alecrim e azeite',
        imageUrl: 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=500',
        ingredients: ['Batata com casca','Alecrim','Azeite','Sal grosso'], extras: [], status: 'active'
      },
      {
        name: 'Batata Bacon e Cheddar', price: 23.90, categoryId: cats['batatas'],
        description: 'Batata frita com cheddar derretido e bacon crocante',
        imageUrl: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500',
        ingredients: ['Batata frita','Queijo cheddar','Bacon crocante'], extras: [], status: 'active'
      },
      {
        name: 'Batata Aro', price: 17.90, categoryId: cats['batatas'],
        description: 'Anéis de cebola empanados e fritos na hora',
        imageUrl: 'https://images.unsplash.com/photo-1531861569327-4e24e02f48c2?w=500',
        ingredients: ['Cebola','Farinha temperada','Óleo'], extras: [], status: 'active'
      },
      {
        name: 'Batata Doce Frita', price: 19.90, categoryId: cats['batatas'],
        description: 'Batata doce frita com mel e canela',
        imageUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=500',
        ingredients: ['Batata doce','Mel','Canela'], extras: [], status: 'active'
      },
      // Bebidas
      {
        name: 'Refrigerante Lata', price: 6.90, categoryId: cats['bebidas'],
        description: 'Coca-Cola, Guaraná ou Sprite gelado',
        imageUrl: 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=500',
        ingredients: [], extras: [], status: 'active'
      },
      {
        name: 'Suco Natural', price: 10.90, categoryId: cats['bebidas'],
        description: 'Laranja, limão ou maracujá. Feito na hora!',
        imageUrl: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=500',
        ingredients: ['Fruta natural','Água','Açúcar'], extras: [], status: 'active'
      },
      {
        name: 'Água Mineral', price: 4.00, categoryId: cats['bebidas'],
        description: 'Água mineral gelada 500ml',
        imageUrl: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=500',
        ingredients: [], extras: [], status: 'active'
      },
      {
        name: 'Milkshake', price: 19.90, categoryId: cats['bebidas'],
        description: 'Chocolate, morango ou baunilha. Cremoso e gelado!',
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500',
        ingredients: ['Sorvete','Leite','Calda'], extras: [], status: 'active'
      },
      // Combos
      {
        name: 'Combo Classic', price: 39.90, categoryId: cats['combos'],
        description: 'Maze Classic + Batata Frita + Refrigerante',
        imageUrl: 'https://images.unsplash.com/photo-1561758033-7e924f619b47?w=500',
        ingredients: ['Maze Classic','Batata frita','Refrigerante lata'], extras: [], status: 'active'
      },
      {
        name: 'Combo Double', price: 52.90, categoryId: cats['combos'],
        description: 'Maze Double + Batata Bacon e Cheddar + Milkshake',
        imageUrl: 'https://images.unsplash.com/photo-1561758033-7e924f619b47?w=500',
        ingredients: ['Maze Double','Batata bacon cheddar','Milkshake'], extras: [], status: 'active'
      },
    ];

    const ref = collection(this.firestore, 'products');
    for (const p of products) {
      await addDoc(ref, { ...p, createdAt: new Date() });
    }
  }

  private async initStore(): Promise<void> {
    await setDoc(doc(this.firestore, 'store', 'status'), {
      isOpen: true, openedAt: new Date(), openedBy: 'Sistema'
    }, { merge: true });
  }
}
