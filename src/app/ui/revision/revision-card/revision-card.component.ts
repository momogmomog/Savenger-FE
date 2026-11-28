import { Component, computed, input, output } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  IonIcon,
  IonItem,
  IonLabel,
  IonProgressBar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  checkmarkDoneCircleOutline,
  flashOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { Revision } from '../../../api/revision/revision';
import { TransactionUtils } from '../../../shared/util/transaction-utils';

@Component({
  selector: 'app-revision-card',
  standalone: true,
  templateUrl: './revision-card.component.html',
  styleUrls: ['./revision-card.component.scss'],
  imports: [IonItem, IonLabel, IonIcon, IonProgressBar, CurrencyPipe, DatePipe],
})
export class RevisionCardComponent {
  protected readonly TransactionUtils = TransactionUtils;

  revision = input.required<Revision>();
  onClick = output<Revision>();

  hasCompensation = computed(
    () => (this.revision().compensationAmount ?? 0) !== 0,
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

  constructor() {
    addIcons({
      checkmarkDoneCircleOutline,
      flashOutline,
      calendarOutline,
      swapHorizontalOutline,
    });
  }
}
