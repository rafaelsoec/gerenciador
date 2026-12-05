import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { DashboardDTO, VendaDTO } from '../../dtos/dashboard/DashboardDTO';
import { DashboardService } from '../../services/dashboard.service';
import { AlertaService } from '../../services/alerta.service';

import { MoedaPipe } from '../../pipes/moeda-pipe';
import { DataPipe } from '../../pipes/data-pipe';

import { GraficoConfig } from '../../dtos/GraficoModel';
import { GraficoComponent } from '../../components/grafico/grafico.component';
import { ProgressoCircularComponent } from '../../components/progresso-circular/progresso-circular.component';
import { ScrollComponent } from '../../components/scroll/scroll.component';

import { DateUtils } from '../../utils/DateUtils';
import { NumberUtils } from '../../utils/NumberUtils';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    MoedaPipe,
    GraficoComponent,
    ProgressoCircularComponent,
    DataPipe,
    ScrollComponent,
  ],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class InicioComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly alertaService = inject(AlertaService);

  // O dashboard só será renderizado quando os dados chegarem.
  readonly dados = signal<DashboardDTO | null>(null);

  readonly carregando = signal(false);

  readonly graficoFaturamento = signal<GraficoConfig | null>(null);

  readonly dataHoje = new Date();

  periodo = 'SEMANA';

  // O texto é derivado dos dados, sem precisar atualizá-lo manualmente.
  readonly textoPeriodo = computed(() => {
    const dashboard = this.dados();

    if (!dashboard?.data) {
      return '';
    }

    return `${DateUtils.formatar(dashboard.data)} a ${DateUtils.formatar(this.dataHoje)}`;
  });

  ngOnInit(): void {
    this.buscarDashboard();
  }

  alterarPeriodo(periodo: string): void {
    this.periodo = periodo;
    this.buscarDashboard();
  }

  buscarDashboard(): void {
    this.carregando.set(true);

    this.dashboardService.listar(this.periodo).subscribe({
      next: (response: DashboardDTO) => {
        this.dados.set(response);

        this.atualizarGraficos(response.vendas ?? []);

        this.carregando.set(false);
      },
      error: (error: any) => {
        this.carregando.set(false);
        this.alertaService.erro(error?.error ?? 'Erro ao carregar dashboard.');
      },
    });
  }

  private atualizarGraficos(vendas: VendaDTO[]): void {
    // Cria uma cópia para não modificar o array original da resposta.
    const vendasOrdenadas = [...vendas].sort((a, b) => DateUtils.comparar(a.data, b.data) ?? 0);

    this.graficoFaturamento.set({
      titulo: 'Desempenho de vendas',
      subtitulo: 'Acompanhe faturamento e pedidos ao longo do período',
      tipo: 'area',
      categorias: vendasOrdenadas.map((v) => DateUtils.formatar(v.data)),
      dados: vendasOrdenadas.map((v) => NumberUtils.toNumber(v.valor)),
      nomeSerie: 'Faturamento',
      moeda: true,
      altura: 320,
    });
  }

  normalizarPercentual(valor: number | null | undefined): number {
    const percentual = Number(valor) || 0;

    return Math.min(100, Math.max(0, percentual));
  }
}
