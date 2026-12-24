import {
  Component,
  effect,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { DeepFormified, FormUtil } from '../../../shared/util/forms.util';
import { FieldError } from '../../../shared/field-error/field-error';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { ErrorMessageComponent } from '../../../shared/field-error/error-message/error-message.component';
import { InputComponent } from '../../../shared/form-controls/input/input.component';
import { SelectComponent } from '../../../shared/form-controls/select/select.component';
import { CheckboxComponent } from '../../../shared/form-controls/checkbox/checkbox.component';
import { IonButton, IonContent, IonText } from '@ionic/angular/standalone';
import { Tag } from '../../../api/tag/tag';
import { TransactionType } from '../../../api/transaction/transaction.type';
import { SelectOptions } from '../../../api/common/select-options';
import { CategoryMultiselectControlComponent } from '../../category/category-multiselect-control/category-multiselect-control.component';
import { AutoUnsubComponent } from '../../../shared/util/auto-unsub.component';

export interface TagFormValue {
  budgetId: number;
  budgetCap: number | null;
  tagName: string;
  transactionType: TransactionType | null;
  active: boolean;
  categoryIds: number[];
}

@Component({
  selector: 'app-tag-form',
  templateUrl: './tag-form.component.html',
  styleUrls: ['./tag-form.component.scss'],
  imports: [
    ErrorMessageComponent,
    InputComponent,
    SelectComponent,
    CheckboxComponent,
    CategoryMultiselectControlComponent,
    ReactiveFormsModule,
    IonButton,
    IonContent,
    IonText,
  ],
})
export class TagFormComponent extends AutoUnsubComponent implements OnInit {
  form: DeepFormified<TagFormValue>;
  transactionTypeOptions = SelectOptions.scopeTransactionTypeOptions();

  errors = input.required<FieldError[]>();
  budgetId = input.required<number>();
  tag = input<Tag>();

  initCategories = signal<boolean>(false);
  selectedTransactionType = signal<TransactionType | null>(null);

  formSubmitted = output<TagFormValue>();

  constructor() {
    super();
    this.form = new FormGroup({
      budgetId: FormUtil.requiredNumber(),
      budgetCap: FormUtil.optionalNumber(),
      tagName: FormUtil.requiredString(),
      transactionType: FormUtil.optionalField<TransactionType>(null),
      active: FormUtil.requiredBool(true),
      categoryIds: new FormArray<FormControl<number>>([]),
    });

    this.sub = this.form.controls.transactionType.valueChanges.subscribe(
      (type) => {
        this.selectedTransactionType.set(type ?? null);
      },
    );

    effect(() => {
      const budgetId = this.budgetId();
      this.form.patchValue({ budgetId });
    });

    effect(() => {
      const tag = this.tag();
      if (tag) {
        this.form.patchValue({
          budgetId: tag.budgetId,
          budgetCap: tag.budgetCap,
          tagName: tag.tagName,
          transactionType: tag.transactionType ?? null,
          active: tag.active ?? true,
        });
        this.selectedTransactionType.set(tag.transactionType ?? null);
      }
    });
  }

  ngOnInit(): void {
    this.initCategories.set(true);
  }

  onFormSubmit(): void {
    this.formSubmitted.emit(this.form.getRawValue());
  }
}
