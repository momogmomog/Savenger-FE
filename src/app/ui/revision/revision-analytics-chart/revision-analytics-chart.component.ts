import { Component, computed, input } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { analyticsOutline } from 'ionicons/icons';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { Revision } from '../../../api/revision/revision';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { RevisionUtils } from '../../../shared/util/revision-utils';

@Component({
  selector: 'app-revision-analytics-chart',
  standalone: true,
  templateUrl: './revision-analytics-chart.component.html',
  styleUrls: ['./revision-analytics-chart.component.scss'],
  imports: [
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonIcon,
    IonSpinner,
    BaseChartDirective,
  ],
})
export class RevisionAnalyticsChartComponent {
  revisions = input.required<Revision[]>();
  isLoading = input<boolean>(false);

  hasData = computed(() => this.revisions().length > 0);

  chartData = computed<ChartData<'line'>>(() => {
    const ordered = [...this.revisions()].sort(
      (a, b) =>
        new Date(a.revisionDate).getTime() - new Date(b.revisionDate).getTime(),
    );

    const labels = ordered.map((rev) =>
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(new Date(rev.revisionDate)),
    );

    return {
      labels,
      datasets: [
        {
          label: 'Earnings',
          data: ordered.map((rev) => rev.earningsAmount),
          borderColor: RevisionUtils.CHART_INCOME_LINE_COLOR,
          backgroundColor: 'rgba(45, 211, 111, 0.14)',
          pointBackgroundColor: RevisionUtils.CHART_INCOME_LINE_COLOR,
          tension: 0.3,
          fill: false,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
        {
          label: 'Expenses',
          data: ordered.map((rev) => rev.expensesAmount),
          borderColor: RevisionUtils.CHART_EXPENSE_LINE_COLOR,
          backgroundColor: 'rgba(235, 68, 90, 0.14)',
          pointBackgroundColor: RevisionUtils.CHART_EXPENSE_LINE_COLOR,
          tension: 0.3,
          fill: false,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
        {
          label: 'Balance',
          data: ordered.map((rev) => rev.balance),
          borderColor: RevisionUtils.CHART_BALANCE_COLOR,
          backgroundColor: 'rgba(66, 140, 255, 0.12)',
          pointBackgroundColor: RevisionUtils.CHART_BALANCE_COLOR,
          borderDash: [5, 4],
          tension: 0.3,
          fill: false,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    };
  });

  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: TransactionUtils.CHART_TEXT_COLOR,
          boxWidth: 12,
          usePointStyle: true,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const label = ctx.dataset.label || '';
            const val = ctx.parsed.y ?? 0;
            return `${label}: ${new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
            }).format(val)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: TransactionUtils.CHART_TEXT_COLOR },
      },
      y: {
        grid: { color: TransactionUtils.CHART_GRID_COLOR },
        ticks: { color: TransactionUtils.CHART_TEXT_COLOR },
      },
    },
  };

  constructor() {
    addIcons({ analyticsOutline });
  }
}
