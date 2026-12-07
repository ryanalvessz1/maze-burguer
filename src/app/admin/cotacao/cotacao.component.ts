import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { forkJoin } from 'rxjs';
import { Cotacao, Ingrediente } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

const CORES = ['#FF6000', '#60a5fa', '#4ade80', '#c084fc', '#facc15', '#f87171'];

/** Cotacao comparativa (RF-023) + grafico de evolucao de precos (RF-026). */
@Component({
  standalone: false,
  selector: 'app-cotacao',
  templateUrl: './cotacao.component.html',
})
export class CotacaoComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  ingredientes: Ingrediente[] = [];
  ingredienteId: number | null = null;
  cotacao: Cotacao | null = null;
  grafico: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  temHistorico = false;
  opcoes: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { tooltip: { callbacks: { label: c => ` ${c.dataset.label}: R$ ${Number(c.parsed.y).toFixed(4)}` } } },
    scales: { y: { ticks: { callback: v => 'R$ ' + Number(v).toFixed(3) } } },
  };

  ngOnInit(): void {
    this.admin.ingredientesAtivos().subscribe(p => this.ingredientes = p.content);
    this.route.queryParamMap.subscribe(q => {
      const id = q.get('ingrediente');
      this.ingredienteId = id ? Number(id) : null;
      if (this.ingredienteId) this.carregar(this.ingredienteId);
    });
  }

  escolher(): void {
    this.router.navigate([], { queryParams: { ingrediente: this.ingredienteId }, replaceUrl: true });
  }

  private carregar(id: number): void {
    forkJoin([this.admin.cotacao(id), this.admin.historicoPrecos(id)]).subscribe({
      next: ([cotacao, historico]) => {
        this.cotacao = cotacao;
        this.temHistorico = historico.length > 0;
        // uma linha por fornecedor; eixo X = datas em que houve preco registrado
        const datas = [...new Set(historico.map(h => h.data.substring(0, 10)))].sort();
        const fornecedores = [...new Map(historico.map(h => [h.fornecedorId, h.fornecedorNome])).entries()];
        this.grafico = {
          labels: datas.map(d => d.split('-').reverse().join('/')),
          datasets: fornecedores.map(([fid, nome], i) => ({
            label: nome,
            data: datas.map(d => {
              // ultimo preco do fornecedor ate aquela data (mantem a linha continua)
              const ate = historico.filter(h => h.fornecedorId === fid && h.data.substring(0, 10) <= d);
              return ate.length ? ate[ate.length - 1].preco : null;
            }),
            borderColor: CORES[i % CORES.length], backgroundColor: CORES[i % CORES.length],
            tension: 0.25, spanGaps: true, pointRadius: 4,
          })),
        };
      },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
