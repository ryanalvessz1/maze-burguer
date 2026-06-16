import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { Auth, createUserWithEmailAndPassword } from '@angular/fire/auth';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DeliveryService } from '../../../services/delivery.service';

@Component({
  standalone: false,
  selector: 'app-delivery-register',
  templateUrl: './delivery-register.component.html',
  styleUrls: ['./delivery-register.component.scss']
})
export class DeliveryRegisterComponent implements OnInit {
  private authService = inject(AuthService);
  private deliveryService = inject(DeliveryService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private firebaseAuth = inject(Auth);

  isLoggedIn = false;
  loggedEmail = '';
  showPassword = false;

  form = this.fb.group({
    email:           ['', [Validators.required, Validators.email]],
    password:        ['', [Validators.required, Validators.minLength(6)]],
    name:            ['', [Validators.required, Validators.minLength(3)]],
    birthDate:       ['', [Validators.required]],
    cpf:             ['', [Validators.required, Validators.pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/)]],
    vehicleType:     ['moto', [Validators.required]],
    motorcycleModel: ['', [Validators.required, Validators.minLength(2)]]
  });

  loading = false;
  errorMsg = '';

  get f() { return this.form.controls; }

  get isMoto(): boolean {
    return this.form.get('vehicleType')?.value === 'moto';
  }

  ngOnInit(): void {
    this.firebaseAuth.authStateReady().then(() => {
      const user = this.firebaseAuth.currentUser;
      if (user) {
        this.isLoggedIn = true;
        this.loggedEmail = user.email || '';
        this.form.get('email')!.disable();
        this.form.get('password')!.disable();
        this.form.get('email')!.setValue(user.email || '');
      }
    });

    this.form.get('vehicleType')!.valueChanges.subscribe(val => {
      const modelCtrl = this.form.get('motorcycleModel')!;
      if (val === 'moto') {
        modelCtrl.setValidators([Validators.required, Validators.minLength(2)]);
      } else {
        modelCtrl.clearValidators();
        modelCtrl.setValue('');
      }
      modelCtrl.updateValueAndValidity();
    });
  }

  formatCpf(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 3) v = v.slice(0, 3) + '.' + v.slice(3);
    if (v.length > 7) v = v.slice(0, 7) + '.' + v.slice(7);
    if (v.length > 11) v = v.slice(0, 11) + '-' + v.slice(11);
    this.form.get('cpf')!.setValue(v, { emitEvent: false });
    input.value = v;
  }

  calculateAge(birthDate: string): number {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  }

  async onSubmit(): Promise<void> {
    this.form.markAllAsTouched();

    const emailCtrl = this.form.get('email');
    const passwordCtrl = this.form.get('password');
    const nameCtrl = this.form.get('name');
    const birthCtrl = this.form.get('birthDate');
    const cpfCtrl = this.form.get('cpf');
    const vehicleCtrl = this.form.get('vehicleType');
    const modelCtrl = this.form.get('motorcycleModel');

    const hasError = [nameCtrl, birthCtrl, cpfCtrl, vehicleCtrl].some(c => c?.invalid)
      || (this.isMoto && modelCtrl?.invalid)
      || (!this.isLoggedIn && (emailCtrl?.invalid || passwordCtrl?.invalid));

    if (hasError) return;

    const birthDate = birthCtrl!.value!;
    const age = this.calculateAge(birthDate);
    if (age < 18 || age > 80) {
      this.errorMsg = 'Você deve ter entre 18 e 80 anos.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    try {
      let uid: string;
      let email: string;

      if (this.isLoggedIn) {
        uid = this.firebaseAuth.currentUser!.uid;
        email = this.firebaseAuth.currentUser!.email!;
      } else {
        const credential = await createUserWithEmailAndPassword(
          this.firebaseAuth,
          emailCtrl!.value!,
          passwordCtrl!.value!
        );
        uid = credential.user.uid;
        email = credential.user.email!;
      }

      const { name, cpf, vehicleType, motorcycleModel } = this.form.getRawValue();

      await this.deliveryService.registerDeliverer({
        uid,
        name: name!,
        email,
        age,
        cpf: cpf!,
        vehicleType: vehicleType as 'moto' | 'bicicleta',
        motorcycleModel: vehicleType === 'moto' ? motorcycleModel! : undefined,
        status: 'online',
        rating: 5.0,
        totalDeliveries: 0,
        todayEarnings: 0,
        todayDeliveries: 0,
        createdAt: new Date()
      });

      this.router.navigate(['/entregador']);
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        this.errorMsg = 'Este e-mail já está em uso. Faça login primeiro.';
      } else {
        this.errorMsg = 'Erro ao cadastrar. Tente novamente.';
        console.error(err);
      }
    } finally {
      this.loading = false;
    }
  }

  goToLogin(): void {
    this.router.navigate(['/entregador/login']);
  }
}
