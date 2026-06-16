import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CepService } from '../../../../services/cep.service';

@Component({
  standalone: false,
  selector: 'app-address',
  templateUrl: './address.component.html',
  styleUrls: ['./address.component.scss']
})
export class AddressComponent {
  private fb = inject(FormBuilder);
  private cepService = inject(CepService);
  private router = inject(Router);

  form = this.fb.group({
    cep:          ['', [Validators.required, Validators.minLength(8)]],
    street:       ['', Validators.required],
    number:       ['', Validators.required],
    complement:   [''],
    neighborhood: ['', Validators.required],
    city:         ['', Validators.required],
    state:        ['', Validators.required]
  });

  loadingCep = false;
  cepError = '';

  onCepBlur(): void {
    const cep = this.form.get('cep')?.value;
    if (!cep || cep.replace(/\D/g, '').length !== 8) return;
    this.loadingCep = true;
    this.cepError = '';

    this.cepService.buscarCep(cep).subscribe({
      next: (data) => {
        this.form.patchValue({
          street: data.logradouro,
          neighborhood: data.bairro,
          city: data.localidade,
          state: data.uf
        });
        this.loadingCep = false;
      },
      error: () => {
        this.cepError = 'CEP não encontrado';
        this.loadingCep = false;
      }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const address = this.form.value;
    sessionStorage.setItem('maze_address', JSON.stringify(address));
    this.router.navigate(['/home/checkout/pagamento']);
  }

  goBack(): void {
    this.router.navigate(['/home/carrinho']);
  }
}

