import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { StoreService, StoreSettings, DEFAULT_SETTINGS } from '../../../services/store.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProductService } from '../../../services/product.service';
import { OptionsSeedService } from '../../../services/options-seed.service';
import { Category } from '../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit {
  private storeService = inject(StoreService);
  private toastService  = inject(ToastService);
  private fb            = inject(FormBuilder);
  private router        = inject(Router);
  private productService = inject(ProductService);
  private optionsSeedService = inject(OptionsSeedService);

  saving = false;
  newNeighborhood = '';

  categories$!: Observable<Category[]>;
  showCategoryForm = false;
  savingCategory = false;
  newCategoryName = '';
  newCategoryIcon = '🍔';
  showEditModal = false;
  editNome = '';
  editCatId = '';

  form = this.fb.group({
    storeName:         [DEFAULT_SETTINGS.storeName,         Validators.required],
    phone:             [DEFAULT_SETTINGS.phone,             Validators.required],
    whatsapp:          [DEFAULT_SETTINGS.whatsapp,          Validators.required],
    deliveryFee:       [DEFAULT_SETTINGS.deliveryFee,       [Validators.required, Validators.min(0)]],
    minOrder:          [DEFAULT_SETTINGS.minOrder,          [Validators.required, Validators.min(0)]],
    estimatedMinutes:  [DEFAULT_SETTINGS.estimatedMinutes,  [Validators.required, Validators.min(1)]],
    openTime:          [DEFAULT_SETTINGS.openTime,          Validators.required],
    closeTime:         [DEFAULT_SETTINGS.closeTime,         Validators.required],
    workDays:          [DEFAULT_SETTINGS.workDays,          Validators.required],
  });

  neighborhoods: string[] = [...DEFAULT_SETTINGS.neighborhoods];

  ngOnInit(): void {
    this.storeService.getSettings().subscribe(settings => {
      if (settings) {
        this.form.patchValue(settings);
        this.neighborhoods = settings.neighborhoods ?? [...DEFAULT_SETTINGS.neighborhoods];
      }
    });

    this.loadCategories();
  }

  private loadCategories(): void {
    this.categories$ = this.productService.getCategories();
  }

  addNeighborhood(): void {
    const n = this.newNeighborhood.trim();
    if (n && !this.neighborhoods.includes(n)) {
      this.neighborhoods = [...this.neighborhoods, n];
      this.newNeighborhood = '';
    }
  }

  removeNeighborhood(n: string): void {
    this.neighborhoods = this.neighborhoods.filter(x => x !== n);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const val = this.form.value;
    const settings: StoreSettings = {
      storeName:        val.storeName!,
      phone:            val.phone!,
      whatsapp:         val.whatsapp!,
      deliveryFee:      +val.deliveryFee!,
      minOrder:         +val.minOrder!,
      estimatedMinutes: +val.estimatedMinutes!,
      neighborhoods:    this.neighborhoods,
      openTime:         val.openTime!,
      closeTime:        val.closeTime!,
      workDays:         val.workDays!,
    };
    try {
      await this.storeService.saveSettings(settings);
      this.toastService.success('Configurações salvas!');
    } catch {
      this.toastService.error('Erro ao salvar. Tente novamente.');
    }
    this.saving = false;
  }

  addCategory(): void {
    if (!this.newCategoryName.trim()) return;
    this.savingCategory = true;
    const slug = this.newCategoryName.toLowerCase().replace(/\s/g, '-');
    this.productService.addCategory({
      name: this.newCategoryName.trim(),
      icon: this.newCategoryIcon || '🍔',
      order: 1,
      slug: slug,
      status: 'active'
    }).then(() => {
      this.savingCategory = false;
      this.newCategoryName = '';
      this.newCategoryIcon = '🍔';
      this.showCategoryForm = false;
      this.toastService.success('Categoria criada!');
      this.loadCategories();
    }).catch(() => {
      this.savingCategory = false;
      this.toastService.error('Erro ao criar categoria');
    });
  }

  editarCategoria(cat: any): void {
    this.editCatId = cat.id;
    this.editNome = cat.name;
    this.showEditModal = true;
  }

  salvarCategoria(): void {
    if (!this.editNome.trim() || !this.editCatId) return;
    this.productService.updateCategory(this.editCatId, {
      name: this.editNome.trim()
    }).then(() => { this.showEditModal = false; });
  }

  deletarCategoria(id: string): void {
    if (!confirm('Excluir esta categoria?')) return;
    this.productService.deleteCategory(id).then(() => {
      this.toastService.success('Categoria deletada!');
      this.loadCategories();
    }).catch(() => {
      this.toastService.error('Erro ao deletar categoria');
    });
  }

  async aplicarOpcoesProdutos(): Promise<void> {
    try {
      await this.optionsSeedService.seedOptionsInCombos();
      await this.optionsSeedService.seedOptionsInPorcoes();
      this.toastService.success('Opções aplicadas com sucesso!');
    } catch (error) {
      this.toastService.error('Erro ao aplicar opções');
      console.error(error);
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }
}
