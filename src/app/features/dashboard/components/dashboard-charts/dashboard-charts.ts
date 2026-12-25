import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { formatMillimes, toDinars } from '../../../../core/utils/money';

// Registered here so that Chart.js stays in the deferred chunk.
Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  LinearScale,
  Tooltip,
);

export interface ChartRow {
  readonly label: string;
  /** In millimes. */
  readonly total: number;
  readonly color?: string;
}

const BLUE = '#2563eb';

@Component({
  selector: 'app-dashboard-charts',
  imports: [BaseChartDirective],
  template: `
    @if (categories().length > 0) {
      <figure>
        <figcaption>Répartition par catégorie</figcaption>
        <div class="canvas">
          <canvas
            baseChart
            type="doughnut"
            [data]="doughnut()"
            [options]="doughnutOptions"
            role="img"
            aria-label="Répartition des dépenses par catégorie, détaillée dans la liste"
          ></canvas>
        </div>
      </figure>
    }
    <figure>
      <figcaption>Évolution sur six mois (DT)</figcaption>
      <div class="canvas">
        <canvas
          baseChart
          type="bar"
          [data]="bars()"
          [options]="barOptions"
          role="img"
          aria-label="Total des dépenses des six derniers mois, détaillé dans le tableau"
        ></canvas>
      </div>
    </figure>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
      gap: 1rem;
    }
    figure {
      min-width: 0;
      margin: 0;
      padding: 1rem;
      border: 1px solid #dfe4ee;
      border-radius: 10px;
      background: #fff;
    }
    figcaption {
      margin-bottom: 0.5rem;
      font-weight: 600;
    }
    .canvas {
      position: relative;
      height: 15rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardCharts {
  readonly categories = input.required<readonly ChartRow[]>();
  readonly history = input.required<readonly ChartRow[]>();

  protected readonly doughnut = computed<ChartConfiguration<'doughnut'>['data']>(() => ({
    labels: this.categories().map((row) => row.label),
    datasets: [
      {
        data: this.categories().map((row) => toDinars(row.total)),
        backgroundColor: this.categories().map((row) => row.color ?? BLUE),
        borderColor: '#ffffff',
        borderWidth: 2,
      },
    ],
  }));

  protected readonly bars = computed<ChartConfiguration<'bar'>['data']>(() => ({
    labels: this.history().map((row) => row.label),
    datasets: [
      {
        data: this.history().map((row) => toDinars(row.total)),
        backgroundColor: BLUE,
        borderRadius: 4,
        maxBarThickness: 40,
      },
    ],
  }));

  protected readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      tooltip: {
        callbacks: { label: (item) => formatMillimes(Math.round(item.parsed * 1000)) },
      },
    },
  };

  protected readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, grid: { color: '#e8ebf2' } },
    },
    plugins: {
      tooltip: {
        callbacks: { label: (item) => formatMillimes(Math.round((item.parsed.y ?? 0) * 1000)) },
      },
    },
  };
}