import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Page } from '../../../core/models';

/** Paginacao reutilizavel: recebe a Page do Spring e emite o numero da nova pagina. */
@Component({
  standalone: false,
  selector: 'app-paginacao',
  template: `
    <div class="paginacao" *ngIf="pagina && pagina.page.totalElements > 0">
      <span>
        {{ inicio }}–{{ fim }} de {{ pagina.page.totalElements }} registros
      </span>
      <div class="botoes">
        <button class="btn btn-sm" [disabled]="pagina.page.number === 0" (click)="mudar.emit(pagina.page.number - 1)">‹ Anterior</button>
        <span class="btn btn-sm btn-fantasma">Página {{ pagina.page.number + 1 }} de {{ pagina.page.totalPages }}</span>
        <button class="btn btn-sm" [disabled]="pagina.page.number + 1 >= pagina.page.totalPages" (click)="mudar.emit(pagina.page.number + 1)">Próxima ›</button>
      </div>
    </div>
  `,
})
export class PaginacaoComponent {
  @Input() pagina: Page<unknown> | null = null;
  @Output() mudar = new EventEmitter<number>();

  get inicio(): number { return this.pagina ? this.pagina.page.number * this.pagina.page.size + 1 : 0; }
  get fim(): number { return this.pagina ? this.inicio + this.pagina.content.length - 1 : 0; }
}
