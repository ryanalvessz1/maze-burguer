import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { NoticesService, Notice } from '../../../services/notices.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-notices',
  templateUrl: './notices.component.html',
  styleUrls: ['./notices.component.scss']
})
export class NoticesComponent implements OnInit {
  private noticesService = inject(NoticesService);
  private toastService   = inject(ToastService);
  private fb             = inject(FormBuilder);
  private destroyRef     = inject(DestroyRef);

  notices: Notice[] = [];
  showForm = false;
  saving   = false;
  deleting = '';

  form = this.fb.group({
    title:   ['', Validators.required],
    message: ['', Validators.required],
    type:    ['warning' as 'info' | 'warning' | 'success', Validators.required],
  });

  typeOptions = [
    { value: 'info',    label: 'Informação',  desc: 'Azul — novidades, lembretes'  },
    { value: 'warning', label: 'Aviso',       desc: 'Laranja — atenção, restrições' },
    { value: 'success', label: 'Promoção',    desc: 'Verde — ofertas, boas notícias' },
  ];

  ngOnInit(): void {
    this.noticesService.getNotices()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(n => this.notices = n);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const val = this.form.value;
    await this.noticesService.addNotice({
      title:   val.title!,
      message: val.message!,
      type:    val.type as 'info' | 'warning' | 'success',
      active:  true
    });
    this.form.reset({ type: 'warning' });
    this.showForm = false;
    this.saving   = false;
    this.toastService.success('Aviso criado e ativado!');
  }

  async toggleActive(notice: Notice): Promise<void> {
    await this.noticesService.toggleNotice(notice.id!, !notice.active);
    this.toastService.success(notice.active ? 'Aviso desativado.' : 'Aviso ativado!');
  }

  async deleteNotice(id: string): Promise<void> {
    this.deleting = id;
    await this.noticesService.deleteNotice(id);
    this.deleting = '';
    this.toastService.success('Aviso removido.');
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = { info: 'Info', warning: 'Aviso', success: 'Ok' };
    return map[type] ?? 'Aviso';
  }
}
