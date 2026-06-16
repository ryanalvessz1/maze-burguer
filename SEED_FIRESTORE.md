# Dados iniciais para o Firestore (Seed)

## Como popular o banco de dados

Acesse o Firebase Console → Firestore → "+ Iniciar coleção"

---

## 1. Collection: categories

### Documento 1
- ID: auto
- name: "Hambúrgueres"
- slug: "hamburgueres"
- icon: "🍔"
- order: 1
- status: "active"

### Documento 2
- name: "Combos"
- slug: "combos"
- icon: "🍟"
- order: 2
- status: "active"

### Documento 3
- name: "Bebidas"
- slug: "bebidas"
- icon: "🥤"
- order: 3
- status: "active"

### Documento 4
- name: "Sobremesas"
- slug: "sobremesas"
- icon: "🍰"
- order: 4
- status: "active"

---

## 2. Collection: products

### Produto 1 — Maze Classic Burger
- name: "Maze Classic Burger"
- description: "Hambúrguer artesanal 150g, queijo cheddar, alface, tomate e maionese especial"
- price: 25.90
- imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400"
- categoryId: (ID da categoria Hambúrgueres)
- ingredients: ["Pão brioche", "Hambúrguer 150g", "Queijo cheddar", "Alface", "Tomate", "Maionese especial"]
- extras: []
- status: "active"

### Produto 2 — Maze Double Smash
- name: "Maze Double Smash"
- description: "Dois smash burgers de 80g, queijo americano derretido, picles e molho especial"
- price: 34.90
- imageUrl: "https://images.unsplash.com/photo-1586816001966-79b736744398?w=400"
- categoryId: (ID da categoria Hambúrgueres)
- ingredients: ["Pão australiano", "2x Smash 80g", "Queijo americano", "Picles", "Cebola caramelada"]
- extras: []
- status: "active"

### Produto 3 — Maze Combo Classic
- name: "Maze Combo Classic"
- description: "Maze Classic Burger + Batata frita + Refri 350ml"
- price: 39.90
- imageUrl: "https://images.unsplash.com/photo-1561758033-7e924f619b47?w=400"
- categoryId: (ID da categoria Combos)
- ingredients: ["Hambúrguer classic", "Batata frita", "Refri"]
- extras: []
- status: "active"

### Produto 4 — Coca-Cola 350ml
- name: "Coca-Cola 350ml"
- description: "Gelada e bem servida"
- price: 7.00
- imageUrl: "https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=400"
- categoryId: (ID da categoria Bebidas)
- ingredients: []
- extras: []
- status: "active"

---

## 3. Criar usuário Admin

No Firebase Console → Authentication → Adicionar usuário:
- Email: admin@mazeburguer.com
- Senha: admin123456

Depois no Firestore → users → criar documento com o UID do usuário criado:
- name: "Admin"
- email: "admin@mazeburguer.com"
- phone: "(11) 99999-9999"
- role: "admin"
- createdAt: (timestamp atual)

Pronto! O admin poderá fazer login e acessar o painel.
