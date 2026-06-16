import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormArray, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../../../services/product.service';
import { ToastService } from '../../../../core/services/toast.service';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';
import { Category } from '../../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class ProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastService = inject(ToastService);

  categories$!: Observable<Category[]>;
  isEdit = false;
  productId = '';
  loading = false;
  uploading = false;
  imagePreview: string | null = null;
  ingredientInput = '';
  showCatModal = false;
  newCatName = '';
  savingCategory = false;

  form = this.fb.group({
    name:        ['', Validators.required],
    description: ['', Validators.required],
    price:       [0, [Validators.required, Validators.min(0.01)]],
    imageUrl:    [''],
    categoryId:  [''],
    ingredients: this.fb.array([]),
    status:      ['active']
  });

  get ingredients() { return this.form.get('ingredients') as FormArray; }

  ngOnInit(): void {
    this.loadCategories();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = true;
      this.productId = id;
      console.log('📝 Carregando produto com ID:', id);

      this.productService.getProduct(id).pipe(take(1)).subscribe({
        next: (product) => {
          if (product) {
            console.log('✅ Produto encontrado:', product);

            // Limpar ingredientes antigos
            while (this.ingredients.length > 0) {
              this.ingredients.removeAt(0);
            }

            // Preencher dados do formulário
            this.form.patchValue({
              name: product.name,
              description: product.description,
              price: product.price,
              imageUrl: product.imageUrl,
              categoryId: product.categoryId,
              status: product.status
            });

            // Carregar preview da imagem
            if (product.imageUrl) {
              this.imagePreview = product.imageUrl;
            }

            // Carregar ingredientes
            if (product.ingredients && product.ingredients.length > 0) {
              product.ingredients.forEach(ing => {
                this.ingredients.push(this.fb.control(ing));
              });
              console.log('✅ Ingredientes carregados:', product.ingredients.length);
            }
          } else {
            console.warn('⚠️ Produto não encontrado');
            this.toastService.error('Produto não encontrado');
          }
        },
        error: (err) => {
          console.error('❌ Erro ao carregar produto:', err);
          this.toastService.error('Erro ao carregar produto');
        }
      });
    }
  }

  loadCategories(): void {
    this.categories$ = this.productService.getCategories();
  }

  addIngredient(): void {
    if (this.ingredientInput.trim()) {
      this.ingredients.push(this.fb.control(this.ingredientInput.trim()));
      this.ingredientInput = '';
    }
  }

  removeIngredient(i: number): void {
    this.ingredients.removeAt(i);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.error('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    this.loading = true;
    const data: any = { ...this.form.value, extras: [] };

    console.log('📝 Salvando produto:', data);

    const promise = this.isEdit
      ? this.productService.updateProduct(this.productId, data)
      : this.productService.addProduct(data);

    promise.then((result) => {
      console.log('✅ Produto salvo com sucesso:', result);
      this.loading = false;
      this.toastService.success(this.isEdit ? 'Produto atualizado!' : 'Produto criado com sucesso!');
      this.router.navigate(['/admin/produtos']);
    }).catch((error) => {
      this.loading = false;
      this.toastService.error('Erro ao salvar produto. Tente novamente.');
      console.error('❌ Erro ao salvar produto:', error);
    });
  }

  async criarCategoria(): Promise<void> {
    if (!this.newCatName.trim()) return;
    this.savingCategory = true;
    try {
      await this.productService.addCategory({
        name: this.newCatName.trim(),
        icon: '🏷️',
        slug: this.newCatName.trim().toLowerCase().replace(/\s/g, '-'),
        status: 'active',
        order: 999
      });
      this.toastService.success('Categoria criada com sucesso!');
      this.newCatName = '';
      this.showCatModal = false;
      this.loadCategories();
    } catch (error) {
      this.toastService.error('Erro ao criar categoria');
      console.error('Erro ao criar categoria:', error);
    }
    this.savingCategory = false;
  }

  goBack(): void { this.router.navigate(['/admin/produtos']); }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    if (!file.type.startsWith('image/')) {
      this.toastService.error('Por favor, selecione uma imagem válida (JPG, PNG, WebP)');
      return;
    }

    this.uploading = true;
    console.log('🔄 Processando imagem:', file.name, 'Tamanho original:', file.size);

    // Comprimir imagem antes de converter para Base64
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target?.result as string;
      img.onload = () => {
        // Limitar resolução máxima a 1200px
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        // Converter para JPEG com qualidade 0.8 para reduzir tamanho
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        const sizeKB = (compressedBase64.length / 1024).toFixed(2);

        if (compressedBase64.length > 900 * 1024) {
          this.uploading = false;
          this.toastService.error('Imagem ainda muito grande. Tente uma imagem menor.');
          console.error('❌ Imagem comprimida ainda tem', sizeKB, 'KB');
          return;
        }

        this.imagePreview = compressedBase64;
        this.form.patchValue({ imageUrl: compressedBase64 });
        this.uploading = false;
        this.toastService.success(`Imagem comprimida (${sizeKB}KB)`);
        console.log('✅ Imagem comprimida:', sizeKB, 'KB');
      };
    };
    reader.onerror = () => {
      this.uploading = false;
      this.toastService.error('Erro ao ler a imagem');
      console.error('❌ Erro ao ler arquivo');
    };
    reader.readAsDataURL(file);
  }
}

