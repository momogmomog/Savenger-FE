import { Component, effect, input, OnInit, output } from '@angular/core';
import { Formified, FormUtil } from '../../../shared/util/forms.util';
import { FieldError } from '../../../shared/field-error/field-error';
import { Category } from '../../../api/category/category';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ErrorMessageComponent } from '../../../shared/field-error/error-message/error-message.component';
import { InputComponent } from '../../../shared/form-controls/input/input.component';
import { SelectComponent } from '../../../shared/form-controls/select/select.component';
import { CheckboxComponent } from '../../../shared/form-controls/checkbox/checkbox.component';
import { IonButton, IonContent, IonText } from '@ionic/angular/standalone';
import { TransactionType } from '../../../api/transaction/transaction.type';
import { SelectOptions } from '../../../api/common/select-options';

export interface CategoryFormValue {
  budgetId: number;
  budgetCap: number | null;
  categoryName: string;
  transactionType: TransactionType | null;
  active: boolean;
}

@Component({
  selector: 'app-category-form',
  templateUrl: './category-form.component.html',
  styleUrls: ['./category-form.component.scss'],
  imports: [
    ErrorMessageComponent,
    InputComponent,
    SelectComponent,
    CheckboxComponent,
    ReactiveFormsModule,
    IonButton,
    IonContent,
    IonText,
  ],
})
export class CategoryFormComponent implements OnInit {
  form: Formified<CategoryFormValue>;
  transactionTypeOptions = SelectOptions.scopeTransactionTypeOptions();

  errors = input.required<FieldError[]>();
  budgetId = input.required<number>();
  category = input<Category>();

  formSubmitted = output<CategoryFormValue>();

  constructor() {
    this.form = new FormGroup({
      budgetId: FormUtil.requiredNumber(),
      budgetCap: FormUtil.optionalNumber(),
      categoryName: FormUtil.requiredString(),
      transactionType: FormUtil.optionalField<TransactionType>(null),
      active: FormUtil.requiredBool(true),
    });

    effect(() => {
      const budgetId = this.budgetId();
      this.form.patchValue({ budgetId });
    });

    effect(() => {
      const category = this.category();
      if (category) {
        this.form.patchValue({
          budgetId: category.budgetId,
          budgetCap: category.budgetCap,
          categoryName: category.categoryName,
          transactionType: category.transactionType ?? null,
          active: category.active ?? true,
        });
      }
    });
  }

  ngOnInit(): void {}

  onFormSubmit(): void {
    this.formSubmitted.emit(this.form.getRawValue());
  }
}
