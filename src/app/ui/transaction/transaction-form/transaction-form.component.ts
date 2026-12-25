import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DeepFormified, FormUtil } from '../../../shared/util/forms.util';
import { CreateTransactionPayload } from '../../../api/transaction/dto/create-transaction.payload';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { TransactionType } from '../../../api/transaction/transaction.type';
import { SelectOptions } from '../../../api/common/select-options';
import { FieldError } from '../../../shared/field-error/field-error';
import { DatePickerComponent } from '../../../shared/form-controls/date-picker/date-picker.component';
import { ErrorMessageComponent } from '../../../shared/field-error/error-message/error-message.component';
import { InputComponent } from '../../../shared/form-controls/input/input.component';
import { IonButton, IonIcon } from '@ionic/angular/standalone';
import { SelectComponent } from '../../../shared/form-controls/select/select.component';
import { AutoUnsubComponent } from '../../../shared/util/auto-unsub.component';
import { addIcons } from 'ionicons';
import { closeCircle, warningOutline } from 'ionicons/icons';
import { TagMultiselectControlComponent } from '../../tag/tag-multiselect-control/tag-multiselect-control.component';
import { CategorySelectControlComponent } from '../../category/category-select-control/category-select-control.component';
import { Tag } from '../../../api/tag/tag';
import { Category } from '../../../api/category/category';
import { SelectSearchItem } from '../../../shared/form-controls/select-search/select-search.item';
import { AnalyticsService } from '../../../api/analytics/analytics.service';
import { TransactionQueryImpl } from '../../../api/transaction/transactionSearchQuery';
import { CategoryService } from '../../../api/category/category.service';

export interface TransactionFormPrepopulate {
  type: TransactionType;
  amount: number;
  dateCreated: string;
  comment: string;
  categoryId: number;
  budgetId: number;
  tags: Tag[];
}

export interface BudgetCapWarning {
  entityKind: 'Category' | 'Tag';
  name: string;
  spent: number;
  projected: number;
  cap: number;
  alreadyReached: boolean;
}

@Component({
  selector: 'app-transaction-form',
  templateUrl: './transaction-form.component.html',
  styleUrls: ['./transaction-form.component.scss'],
  imports: [
    CurrencyPipe,
    DatePickerComponent,
    ErrorMessageComponent,
    FormsModule,
    InputComponent,
    IonButton,
    IonIcon,
    ReactiveFormsModule,
    SelectComponent,
    TagMultiselectControlComponent,
    CategorySelectControlComponent,
  ],
})
export class TransactionFormComponent
  extends AutoUnsubComponent
  implements OnInit
{
  private analyticsService = inject(AnalyticsService);
  private categoryService = inject(CategoryService);

  form: DeepFormified<CreateTransactionPayload>;
  transactionTypeOptions = SelectOptions.transactionTypeOptions();

  errors = input.required<FieldError[]>();
  transaction = input<TransactionFormPrepopulate>();
  budgetId = input.required<number>();
  type = input<TransactionType>();
  hideDateCreated = input<boolean>(false);

  initTags = signal<boolean>(false);
  selectedType = signal<TransactionType | null>(null);
  selectedCategoryId = signal<number | null>(null);
  selectedCategory = signal<Category | null>(null);
  selectedTags = signal<Tag[]>([]);
  enteredAmount = signal<number>(0);

  private categoryExpensesMap = signal<Map<number, number>>(new Map());
  private tagExpensesMap = signal<Map<number, number>>(new Map());

  budgetCapWarnings = computed<BudgetCapWarning[]>(() => {
    if (this.selectedType() !== TransactionType.EXPENSE) {
      return [];
    }

    const warnings: BudgetCapWarning[] = [];
    const amount = Number(this.enteredAmount()) || 0;
    const originalTx = this.transaction();
    const isEditingOriginalExpense =
      originalTx?.type === TransactionType.EXPENSE;

    const category = this.selectedCategory();
    if (category && category.budgetCap > 0) {
      let spent = this.categoryExpensesMap().get(category.id) ?? 0;
      if (isEditingOriginalExpense && originalTx.categoryId === category.id) {
        spent = Math.max(0, spent - (Number(originalTx.amount) || 0));
      }
      const projected = spent + amount;
      if (
        spent >= category.budgetCap ||
        (amount > 0 && projected >= category.budgetCap)
      ) {
        warnings.push({
          entityKind: 'Category',
          name: category.categoryName,
          spent,
          projected,
          cap: category.budgetCap,
          alreadyReached: spent >= category.budgetCap,
        });
      }
    }

    for (const tag of this.selectedTags()) {
      if (tag.budgetCap > 0) {
        let spent = this.tagExpensesMap().get(tag.id) ?? 0;
        if (
          isEditingOriginalExpense &&
          originalTx.tags?.some((t) => t.id === tag.id)
        ) {
          spent = Math.max(0, spent - (Number(originalTx.amount) || 0));
        }
        const projected = spent + amount;
        if (
          spent >= tag.budgetCap ||
          (amount > 0 && projected >= tag.budgetCap)
        ) {
          warnings.push({
            entityKind: 'Tag',
            name: `#${tag.tagName}`,
            spent,
            projected,
            cap: tag.budgetCap,
            alreadyReached: spent >= tag.budgetCap,
          });
        }
      }
    }

    return warnings;
  });

  formSubmitted = output<CreateTransactionPayload>();

  constructor() {
    super();
    this.form = new FormGroup({
      type: FormUtil.requiredField<TransactionType>(),
      amount: FormUtil.requiredNumber(),
      dateCreated: FormUtil.optionalField<Date>(new Date()),
      comment: FormUtil.optionalString(),
      categoryId: FormUtil.requiredNumber(),
      budgetId: FormUtil.requiredNumber(),
      tagIds: new FormArray<FormControl<number>>([]),
    });

    addIcons({ closeCircle, warningOutline });
  }

  async ngOnInit(): Promise<void> {
    this.form.patchValue({ budgetId: this.budgetId() });

    if (this.type()) {
      this.form.patchValue({ type: this.type() });
    }

    const transaction = this.transaction();
    if (transaction) {
      const formValue = {
        ...transaction,
        dateCreated: new Date(transaction.dateCreated),
      };

      this.form.patchValue(formValue);
    }

    this.selectedType.set(this.form.controls.type.value ?? null);
    this.selectedCategoryId.set(this.form.controls.categoryId.value ?? null);
    this.enteredAmount.set(Number(this.form.controls.amount.value) || 0);

    this.sub = this.form.controls.type.valueChanges.subscribe((newType) => {
      const resolvedType = newType ?? null;
      this.selectedType.set(resolvedType);

      const currentCat = this.selectedCategory();
      if (
        currentCat &&
        currentCat.transactionType &&
        resolvedType &&
        currentCat.transactionType !== resolvedType
      ) {
        this.form.controls.categoryId.setValue(null!);
        this.selectedCategory.set(null);
        this.selectedCategoryId.set(null);
      }

      this.pruneIncompatibleSelectedTags(
        resolvedType,
        this.selectedCategoryId(),
      );
    });

    this.sub = this.form.controls.categoryId.valueChanges.subscribe(
      (newCategoryId) => {
        const resolvedCatId = newCategoryId ?? null;
        this.selectedCategoryId.set(resolvedCatId);
        if (resolvedCatId === null) {
          this.selectedCategory.set(null);
        }
        this.pruneIncompatibleSelectedTags(this.selectedType(), resolvedCatId);
      },
    );

    this.sub = this.form.controls.amount.valueChanges.subscribe((amount) => {
      this.enteredAmount.set(Number(amount) || 0);
    });

    this.initTags.set(true);

    void this.loadLifecycleUsage(transaction?.categoryId ?? null);
  }

  onCategorySelected(item: SelectSearchItem<Category> | null): void {
    this.selectedCategory.set(item?.objRef ?? null);
  }

  onSelectedTagsChange(tags: Tag[]): void {
    this.selectedTags.set(tags);
  }

  private pruneIncompatibleSelectedTags(
    type: TransactionType | null,
    categoryId: number | null,
  ): void {
    const selected = this.selectedTags();
    if (selected.length === 0) {
      return;
    }

    const incompatibleIds = new Set(
      selected
        .filter((tag) => {
          const typeMismatch =
            tag.transactionType !== null &&
            tag.transactionType !== undefined &&
            type !== null &&
            type !== undefined &&
            tag.transactionType !== type;
          const catMismatch =
            (tag.categories?.length ?? 0) > 0 &&
            (categoryId === null ||
              !tag.categories!.some((c) => c.id === categoryId));
          return typeMismatch || catMismatch;
        })
        .map((t) => t.id),
    );

    if (incompatibleIds.size === 0) {
      return;
    }

    const tagArray = this.form.controls.tagIds;
    for (let i = tagArray.length - 1; i >= 0; i--) {
      if (incompatibleIds.has(tagArray.at(i).value)) {
        tagArray.removeAt(i);
      }
    }
  }

  private async loadLifecycleUsage(
    initialCategoryId: number | null,
  ): Promise<void> {
    const query = new TransactionQueryImpl(this.budgetId());
    query.revised = false;

    const [catResp, tagResp] = await Promise.all([
      this.analyticsService.getCategoryAnalytics(query),
      this.analyticsService.getTagAnalytics(query),
    ]);

    if (catResp.isSuccess && catResp.response?.items) {
      const catMap = new Map<number, number>();
      for (const item of catResp.response.items) {
        catMap.set(item.category.id, item.expenses?.sum ?? 0);
      }
      this.categoryExpensesMap.set(catMap);
    }

    if (tagResp.isSuccess && tagResp.response?.items) {
      const tagMap = new Map<number, number>();
      for (const item of tagResp.response.items) {
        tagMap.set(item.tag.id, item.expenses?.sum ?? 0);
      }
      this.tagExpensesMap.set(tagMap);
    }

    if (initialCategoryId !== null && !this.selectedCategory()) {
      const cat = await this.categoryService.get(initialCategoryId);
      if (cat.isSuccess && cat.response) {
        this.selectedCategory.set(cat.response);
      }
    }
  }

  onFormSubmit(): void {
    const formVal = this.form.getRawValue();
    if (this.hideDateCreated()) {
      formVal.dateCreated = null!;
    }
    this.formSubmitted.emit(formVal);
  }
}
