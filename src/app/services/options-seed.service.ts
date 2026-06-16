import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProductService } from './product.service';
import { ProductOptionGroup } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class OptionsSeedService {
  private productService = inject(ProductService);

  async seedOptionsInCombos(): Promise<void> {
    const products = await firstValueFrom(
      this.productService.getAllProducts()
    );

    const combos = products.filter(p =>
      p.name?.toLowerCase().includes('combo')
    );

    const optionGroups: ProductOptionGroup[] = [
      {
        id: 'bebida',
        title: 'Escolha sua bebida',
        required: true,
        maxSelect: 1,
        options: [
          { label: 'Coca-Cola Lata', value: 'coca-cola', extraPrice: 0 },
          { label: 'Guaraná Antarctica Lata', value: 'guarana', extraPrice: 0 },
          { label: 'Pepsi Lata', value: 'pepsi', extraPrice: 0 }
        ]
      },
      {
        id: 'adicional-batata',
        title: 'Adicional na batata (opcional)',
        required: false,
        maxSelect: 1,
        options: [
          { label: 'Sem adicional', value: 'sem-adicional', extraPrice: 0 },
          { label: 'Cheddar', value: 'cheddar', extraPrice: 4.00 },
          { label: 'Bacon', value: 'bacon', extraPrice: 4.00 },
          { label: 'Cheddar + Bacon', value: 'cheddar-bacon', extraPrice: 7.00 }
        ]
      }
    ];

    for (const combo of combos) {
      if (combo.id) {
        await this.productService.updateProduct(combo.id, {
          optionGroups
        } as any);
        console.log('Opções atualizadas no combo:', combo.name);
      }
    }
    console.log('Todos os combos atualizados!');
  }

  async seedOptionsInPorcoes(): Promise<void> {
    const products = await firstValueFrom(
      this.productService.getAllProducts()
    );

    const porcoes = products.filter(p =>
      p.name?.toLowerCase().includes('porção') ||
      p.name?.toLowerCase().includes('porcao') ||
      p.name?.toLowerCase().includes('fries')
    );

    const optionGroups: ProductOptionGroup[] = [
      {
        id: 'tamanho',
        title: 'Escolha o tamanho',
        required: true,
        maxSelect: 1,
        options: [
          { label: 'Pequena', value: 'small', extraPrice: 0 },
          { label: 'Média', value: 'medium', extraPrice: 5.00 },
          { label: 'Grande', value: 'large', extraPrice: 10.00 }
        ]
      }
    ];

    for (const porcao of porcoes) {
      if (porcao.id) {
        await this.productService.updateProduct(porcao.id, {
          optionGroups
        } as any);
        console.log('Tamanhos adicionados à porção:', porcao.name);
      }
    }
  }

  async debugListarCombosComOpcoes(): Promise<void> {
    const products = await firstValueFrom(
      this.productService.getAllProducts()
    );
    const combos = products.filter(p =>
      p.name?.toLowerCase().includes('combo')
    );
    console.log('🔍 COMBOS ENCONTRADOS:', combos);
    console.log('🔍 COMBOS COM OPÇÕES:', combos.filter(c => c.optionGroups?.length));
  }
}
