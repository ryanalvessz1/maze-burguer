import { Component, OnInit } from '@angular/core';
import { ChartConfiguration, Chart } from 'chart.js';
import { forkJoin } from 'rxjs';
import { Resumo, Saldo, TopPrato, VendaDia } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';
import { corFoodCost, hojeIso, isoDiasAtras } from '../util';

// tema escuro para os graficos
Chart.defaults.color = '#999';
Chart.defaults.borderColor = '#2A2A2A';
Chart.defaults.font.family = 'Inter, sans-serif';

/** Dashboard (RF-034 a RF-037). */
@Component({
  standalone: false,
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  readonly hoje = hojeIso();
  data = hojeIso();
  inicio = isoDiasAtras(13);
  fim = hojeIso();

  resumo: Resumo | null = null;
  top: TopPrato[] = [];
  vendas: VendaDia[] = [];
  alertas: Saldo[] = [];
  totalAlertas = 0;
  corFoodCost = corFoodCost;

  graficoTop: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  graficoVendas: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };

  opcoesBarra: ChartConfiguration<'bar'>['options'] = {
    responsive: true, maintainAspectRatio: false, indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
  };
  opcoesLinha: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false },
      tooltip: { callbacks: { label: c => ' ' + (c.parsed.y ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) } } },
    scales: { y: { beginAtZero: true, ticks: { callback: v => 'R$ ' + Number(v).toLocaleString('pt-BR') } } },
  };

  constructor(private admin: AdminService, private toast: ToastService) {}

  ngOnInit(): void {
    this.carregarResumo();
    this.carregarPeriodo();
    this.admin.alertas(0, 6).subscribe(p => { this.alertas = p.content; this.totalAlertas = p.page.totalElements; });
  }

  /** Troca o dia dos KPIs. Ignora valor vazio (data digitada pela metade). */
  mudarDia(valor: string): void {
    this.data = valor;
    if (valor) this.carregarResumo();
  }

  /** "de hoje" ou "de 05/12" para os titulos dos cards. */
  get rotuloDia(): string {
    return this.data === this.hoje ? 'de hoje' : 'de ' + this.data.split('-').reverse().slice(0, 2).join('/');
  }

  carregarResumo(): void {
    this.admin.resumo(this.data).subscribe({ next: r => this.resumo = r, error: e => this.toast.error(mensagemErro(e)) });
  }

  carregarPeriodo(): void {
    if (this.inicio > this.fim) { this.toast.warning('A data inicial deve ser antes da final'); return; }
    forkJoin([this.admin.topPratos(this.inicio, this.fim), this.admin.vendas(this.inicio, this.fim)]).subscribe({
      next: ([top, vendas]) => {
        this.top = top;
        this.vendas = vendas;
        this.graficoTop = {
          labels: top.map(t => t.nome),
          datasets: [{ data: top.map(t => t.quantidade), label: 'Unidades vendidas', backgroundColor: '#FF6000', borderRadius: 6 }],
        };
        this.graficoVendas = {
          labels: vendas.map(v => v.data.split('-').reverse().slice(0, 2).join('/')),
          datasets: [{ data: vendas.map(v => v.faturamento), label: 'Faturamento', borderColor: '#FF6000',
                       backgroundColor: 'rgba(255,96,0,0.15)', fill: true, tension: 0.3, pointRadius: 4 }],
        };
      },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  get totalPeriodo(): number { return this.vendas.reduce((s, v) => s + v.faturamento, 0); }
  get pedidosPeriodo(): number { return this.vendas.reduce((s, v) => s + v.pedidos, 0); }
}
