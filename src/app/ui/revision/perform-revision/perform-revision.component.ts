import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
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
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  arrowBack,
  calendarOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  chevronForwardOutline,
  handLeftOutline,
  layersOutline,
  receiptOutline,
  refreshOutline,
  swapHorizontalOutline,
  walletOutline,
} from 'ionicons/icons';
import { BudgetStatistics } from '../../../api/budget/budget.statistics';
import { Revision } from '../../../api/revision/revision';
import { RevisionService } from '../../../api/revision/revision.service';
import { CreateRevisionPayload } from '../../../api/revision/create-revision.payload';
import { ModalService } from '../../../shared/modal/modal.service';
import { ModalPresetsService } from '../../../shared/modal/modal-presets.service';
import { FieldError } from '../../../shared/field-error/field-error';
import { InputComponent } from '../../../shared/form-controls/input/input.component';
import { ErrorMessageComponent } from '../../../shared/field-error/error-message/error-message.component';
import { RRuleUtils } from '../../../shared/util/rrule-utils';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { RevisionUtils } from '../../../shared/util/revision-utils';
import { ObjectUtils } from '../../../shared/util/object-utils';

@Component({
  selector: 'app-perform-revision',
  standalone: true,
  templateUrl: './perform-revision.component.html',
  styleUrls: ['./perform-revision.component.scss'],
  imports: [
    CurrencyPipe,
    DatePipe,
    NgClass,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
    InputComponent,
    ErrorMessageComponent,
  ],
})
export class PerformRevisionComponent implements OnInit {
  private revisionService = inject(RevisionService);
  private modalService = inject(ModalService);
  private modalPresetsService = inject(ModalPresetsService);

  protected readonly TransactionUtils = TransactionUtils;
  protected readonly RevisionUtils = RevisionUtils;

  stats = input.required<BudgetStatistics>();
  isRefreshing = input<boolean>(false);

  navigateAway = output<void>();
  refreshRequested = output<void>();
  revisionCompleted = output<Revision>();

  form = new FormGroup({
    balance: new FormControl<number | null>(null, [Validators.required]),
    comment: new FormControl<string | null>(null),
  });

  enteredRealBalance = signal<number | null>(null);
  userEditedBalance = signal<boolean>(false);
  isSubmitting = signal<boolean>(false);
  errors = signal<FieldError[]>([]);

  humanReadableRule = computed(() => {
    const rule = this.stats().budget?.recurringRule;
    if (!rule) return '';
    return RRuleUtils.toHumanReadableText(rule) || rule;
  });

  expectedRealBalance = computed(() =>
    RevisionUtils.roundAmount(this.stats().realBalance ?? 0),
  );

  hasDebts = computed(
    () =>
      (this.stats().debtReceivedAmount ?? 0) !== 0 ||
      (this.stats().debtLendedAmount ?? 0) !== 0,
  );

  hasPrepayments = computed(() => (this.stats().prepaymentsAmount ?? 0) !== 0);

  hasBalanceDomains = computed(() => this.hasDebts() || this.hasPrepayments());

  parsedEnteredRealBalance = computed<number | null>(() => {
    const val = this.enteredRealBalance();
    if (ObjectUtils.isNil(val) || (val as unknown) === '') {
      return null;
    }
    const num = Number(val);
    return Number.isNaN(num) ? null : RevisionUtils.roundAmount(num);
  });

  discrepancy = computed<number>(() => {
    const entered = this.parsedEnteredRealBalance();
    if (entered === null) {
      return 0;
    }
    return RevisionUtils.calculateDiscrepancy(
      entered,
      this.expectedRealBalance(),
    );
  });

  calculatedBudgetBalance = computed<number | null>(() => {
    const entered = this.parsedEnteredRealBalance();
    if (entered === null) {
      return null;
    }
    return RevisionUtils.calculateBudgetBalanceFromRealBalance(
      entered,
      this.stats(),
    );
  });

  isCalculatedBalanceNegative = computed(() => {
    const bal = this.calculatedBudgetBalance();
    return bal !== null && bal < 0;
  });

  canSubmit = computed(
    () =>
      !this.isSubmitting() &&
      !this.isRefreshing() &&
      this.parsedEnteredRealBalance() !== null &&
      !this.isCalculatedBalanceNegative(),
  );

  constructor() {
    addIcons({
      arrowBack,
      refreshOutline,
      calendarOutline,
      receiptOutline,
      handLeftOutline,
      layersOutline,
      walletOutline,
      chevronForwardOutline,
      checkmarkCircleOutline,
      alertCircleOutline,
      swapHorizontalOutline,
      checkmarkDoneOutline,
    });

    effect(() => {
      const expected = this.expectedRealBalance();
      if (!this.userEditedBalance()) {
        this.form.controls.balance.setValue(expected, { emitEvent: false });
        this.enteredRealBalance.set(expected);
      }
    });
  }

  ngOnInit(): void {
    const expected = this.expectedRealBalance();
    this.form.controls.balance.setValue(expected, { emitEvent: false });
    this.enteredRealBalance.set(expected);

    this.form.controls.balance.valueChanges.subscribe((val) => {
      this.userEditedBalance.set(true);
      this.enteredRealBalance.set(val);
    });
  }

  useExpectedBalance(): void {
    const expected = this.expectedRealBalance();
    this.userEditedBalance.set(false);
    this.form.controls.balance.setValue(expected, { emitEvent: false });
    this.enteredRealBalance.set(expected);
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    this.refreshRequested.emit();
    void event.target.complete();
  }

  async openUnrevisedTransactions(): Promise<void> {
    await this.modalPresetsService.openUnrevisedTransactions(
      this.stats().budget.id,
    );
    this.refreshRequested.emit();
  }

  async openDebts(): Promise<void> {
    const s = this.stats();
    await this.modalPresetsService.openListDebts(
      s.budget.id,
      s.debtReceivedAmount,
      s.debtLendedAmount,
    );
    this.refreshRequested.emit();
  }

  async openPrepayments(): Promise<void> {
    await this.modalPresetsService.openListPrepayments(this.stats().budget.id);
    this.refreshRequested.emit();
  }

  async onSubmit(): Promise<void> {
    if (!this.canSubmit()) {
      return;
    }

    const targetBalance = this.calculatedBudgetBalance();
    if (targetBalance === null || targetBalance < 0) {
      return;
    }

    const diff = this.discrepancy();
    const formattedBalance = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(targetBalance);

    let confirmMsg = `Complete revision with closing budget balance ${formattedBalance}? All unrevised transactions will be archived.`;
    if (diff !== 0) {
      const sign = diff > 0 ? '+' : '';
      const formattedDiff = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(diff);
      confirmMsg = `A balance adjustment of ${sign}${formattedDiff} will be recorded and closing budget balance will be set to ${formattedBalance}. All unrevised transactions will be archived. Continue?`;
    }

    const confirmed = await this.modalService.prompt(
      confirmMsg,
      'Perform Revision',
      'Cancel',
    );
    if (!confirmed) {
      return;
    }

    const rawComment = this.form.controls.comment.value?.trim() || null;
    const payload: CreateRevisionPayload = {
      budgetId: this.stats().budget.id,
      balance: targetBalance,
      comment: rawComment,
    };

    this.errors.set([]);
    this.isSubmitting.set(true);
    try {
      const resp = await this.revisionService.create(payload);
      if (resp.isSuccess && resp.response) {
        await this.modalService.showSuccess('Revision completed successfully');
        this.revisionCompleted.emit(resp.response);
      } else {
        this.errors.set(resp.errors || []);
        await this.modalService.showDangerToast('Failed to perform revision');
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
