import { Component, computed, input, output, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, NgClass, PercentPipe } from '@angular/common';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonNote,
  IonProgressBar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBack,
  barChartOutline,
  calendarOutline,
  documentTextOutline,
  flashOutline,
  receiptOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { Revision } from '../../../api/revision/revision';
import { Budget } from '../../../api/budget/budget';
import {
  TransactionQuery,
  TransactionQueryImpl,
} from '../../../api/transaction/transactionSearchQuery';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { RevisionUtils } from '../../../shared/util/revision-utils';
import { ExecutedTransactionsComponent } from '../../transaction/executed-transactions/executed-transactions.component';
import { AnalyticsBreakdownComponent } from '../../analytics/analytics-breakdown/analytics-breakdown.component';

export enum RevisionDetailsTab {
  TRANSACTIONS = 'TRANSACTIONS',
  ANALYTICS = 'ANALYTICS',
}

@Component({
  selector: 'app-revision-details',
  standalone: true,
  templateUrl: './revision-details.component.html',
  styleUrls: ['./revision-details.component.scss'],
  imports: [
    CurrencyPipe,
    DatePipe,
    PercentPipe,
    NgClass,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonBadge,
    IonNote,
    IonProgressBar,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    ExecutedTransactionsComponent,
    AnalyticsBreakdownComponent,
  ],
})
export class RevisionDetailsComponent {
  readonly RevisionDetailsTab = RevisionDetailsTab;
  protected readonly TransactionUtils = TransactionUtils;
  protected readonly RevisionUtils = RevisionUtils;

  revision = input.required<Revision>();
  budget = input.required<Budget>();

  navigateAway = output<void>();

  selectedTab = signal<RevisionDetailsTab>(RevisionDetailsTab.TRANSACTIONS);

  netFlow = computed(
    () => this.revision().earningsAmount - this.revision().expensesAmount,
  );

  hasBudgetCap = computed(() => (this.revision().budgetCap ?? 0) > 0);

  usagePercentage = computed(() =>
    TransactionUtils.getUtilizationPercentage(
      this.revision().expensesAmount,
      this.revision().budgetCap ?? 0,
    ),
  );

  healthColor = computed(() =>
    TransactionUtils.getUtilizationGradient(
      this.revision().expensesAmount,
      this.revision().budgetCap ?? 0,
    ),
  );

  historicalRealBalance = computed(() =>
    RevisionUtils.calculateHistoricalRealBalance(this.revision()),
  );

  hasBalanceDomains = computed(() =>
    RevisionUtils.hasHistoricalBalanceDomains(this.revision()),
  );

  hasCompensation = computed(
    () => (this.revision().compensationAmount ?? 0) !== 0,
  );

  hasExtraBreakdown = computed(
    () => this.hasBalanceDomains() || this.hasCompensation(),
  );

  analyticsQuery = computed<TransactionQuery>(() => {
    const rev = this.revision();
    const q = new TransactionQueryImpl(rev.budgetId);
    q.revisionId = rev.id;
    q.revised = true;
    return q;
  });

  constructor() {
    addIcons({
      arrowBack,
      calendarOutline,
      flashOutline,
      documentTextOutline,
      receiptOutline,
      barChartOutline,
      swapHorizontalOutline,
    });
  }

  onTabChange(event: CustomEvent): void {
    const val = event.detail.value as RevisionDetailsTab;
    if (val) {
      this.selectedTab.set(val);
    }
  }
}
