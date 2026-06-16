import { Component, OnInit, AfterViewInit, OnDestroy, ElementRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { NoticesService, Notice } from '../services/notices.service';

@Component({
  standalone: false,
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  private observer!: IntersectionObserver;

  testimonials = [
    { text: '"O melhor hambúrguer que já comi na vida! Carne suculenta, pão fresquinho e entrega ultrarrápida."', name: 'Maria Silva', stars: 5 },
    { text: '"Pedi o Maze Double e foi uma experiência incrível. Voltarei sempre que puder!"', name: 'João Pedro', stars: 5 },
    { text: '"Rastreamento em tempo real, entrega em 30 minutos e o lanche quentinho. Perfeito!"', name: 'Ana Costa', stars: 5 },
  ];

  perks = [
    'Hambúrguer artesanal feito na hora, sem industrializados',
    'Carne 100% bovina, 180g por unidade, temperada na hora',
    'Pães artesanais frescos entregues diariamente pela manhã',
    'Entrega em até 35 minutos na sua porta',
    'Frete grátis em pedidos acima de R$ 50',
    'Rastreamento em tempo real do seu pedido',
    'Pagamento seguro: PIX, crédito e débito',
    'Avaliação média 4.9 ★ de mais de 2.000 clientes',
    'Higiene e qualidade garantidas em cada etapa',
  ];

  private noticesService = inject(NoticesService);

  activeNotices$!: Observable<Notice[]>;

  constructor(private router: Router, private el: ElementRef) {}

  ngOnInit(): void {
    this.activeNotices$ = this.noticesService.getActiveNotices();
  }

  ngAfterViewInit(): void {
    this.initAnimations();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private initAnimations(): void {
    const options: IntersectionObserverInit = {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          this.observer.unobserve(entry.target);
        }
      });
    }, options);

    const targets = this.el.nativeElement.querySelectorAll('.animate');
    targets.forEach((el: Element) => this.observer.observe(el));
  }

  goToMenu(): void {
    this.router.navigate(['/home']);
  }

  goToPainel(): void {
    this.router.navigate(['/admin/home']);
  }
}
