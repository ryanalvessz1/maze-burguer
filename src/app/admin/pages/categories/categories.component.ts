import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ProductService } from '../../../services/product.service';
import { Category } from '../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-categories',
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss']
})
export class CategoriesComponent implements OnInit {
  private productService = inject(ProductService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  categories$!: Observable<Category[]>;
  showForm = false;
  loading = false;
  showEditModal = false;
  editingCategory: Category | null = null;
  editName = '';
  editOrder = 0;
  savingEdit = false;

  form = this.fb.group({
    name:  ['', Validators.required],
    icon:  ['🍔', Validators.required],
    order: [1, Validators.required],
    slug:  ['']
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categories$ = this.productService.getCategories();
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    const data = this.form.value;
    if (!data.slug) data.slug = data.name!.toLowerCase().replace(/\s/g, '-');

    this.productService.addCategory({
      name: data.name!,
      icon: data.icon!,
      order: data.order!,
      slug: data.slug!,
      status: 'active'
    }).then(() => {
      this.loading = false;
      this.showForm = false;
      this.form.reset({ icon: '🍔', order: 1 });
      this.loadCategories();
    });
  }

  deleteCategory(category: Category): void {
    if (confirm(`Tem certeza que deseja deletar "${category.name}"? Os produtos desta categoria não serão excluídos.`)) {
      this.productService.deleteCategory(category.id!).then(() => {
        console.log('✅ Categoria excluída');
        this.loadCategories();
      });
    }
  }

  abrirEdicao(cat: Category): void {
    this.editingCategory = cat;
    this.editName = cat.name;
    this.editOrder = cat.order ?? 0;
    this.showEditModal = true;
  }

  fecharEdicao(): void {
    this.showEditModal = false;
    this.editingCategory = null;
  }

  salvarEdicao(): void {
    if (!this.editingCategory?.id || !this.editName.trim()) {
      console.warn('⚠️ Dados inválidos para editar categoria');
      return;
    }

    this.savingEdit = true;
    console.log('📝 Salvando categoria:', this.editingCategory.id, {
      name: this.editName,
      order: this.editOrder
    });

    this.productService.updateCategory(this.editingCategory.id, {
      name: this.editName.trim(),
      order: this.editOrder
    }).then(() => {
      console.log('✅ Categoria atualizada com sucesso');
      this.savingEdit = false;
      this.fecharEdicao();
      this.loadCategories();
    }).catch((error) => {
      console.error('❌ Erro ao atualizar categoria:', error);
      this.savingEdit = false;
      alert('Erro ao salvar categoria: ' + (error?.message || 'Erro desconhecido'));
    });
  }

  goBack(): void { this.router.navigate(['/admin/home']); }
}

