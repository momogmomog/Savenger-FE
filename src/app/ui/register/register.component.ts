import { Component, OnInit } from '@angular/core';
import { Routes } from '@angular/router';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonButton,
  IonCol,
  IonContent,
  IonGrid,
  IonRow,
  IonText,
} from '@ionic/angular/standalone';
import { InputComponent } from '../../shared/form-controls/input/input.component';
import { ErrorMessageComponent } from '../../shared/field-error/error-message/error-message.component';
import { LoaderComponent } from '../../shared/loader/loader.component';
import { ShowLoader } from '../../shared/loader/show.loader.decorator';
import { AuthenticationService } from '../../api/auth/authentication.service';
import { FieldError } from '../../shared/field-error/field-error';
import { RouteNavigator } from '../../shared/routing/route-navigator.service';
import { AppRoutingPath } from '../../app-routing.path';
import { ModalService } from '../../shared/modal/modal.service';

interface RegisterForm {
  username: FormControl<string>;
  password: FormControl<string>;
  confirmPassword: FormControl<string>;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    InputComponent,
    ReactiveFormsModule,
    ErrorMessageComponent,
    IonContent,
    IonGrid,
    IonRow,
    IonCol,
    IonButton,
    IonText,
    LoaderComponent,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnInit {
  form!: FormGroup<RegisterForm>;
  errors: FieldError[] = [];

  constructor(
    private authenticationService: AuthenticationService,
    private nav: RouteNavigator,
    private modalService: ModalService,
  ) {}

  ngOnInit(): void {
    this.form = new FormGroup<RegisterForm>({
      username: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(3)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(3)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    });
  }

  @ShowLoader({ name: 'register-loader' })
  async onFormSubmit(): Promise<void> {
    this.errors = [];
    const payload = this.form.getRawValue();
    const res = await this.authenticationService.register(payload);

    this.errors = res.errors;

    if (res.isSuccess) {
      await this.modalService.showSuccess('Account created successfully!');
      const loginRes = await this.authenticationService.login({
        username: payload.username.trim(),
        password: payload.password,
      });

      if (loginRes.isSuccess) {
        this.nav.navigate(AppRoutingPath.HOME);
      } else {
        this.nav.navigate(AppRoutingPath.LOGIN);
      }
    }
  }

  protected goToLogin(): void {
    this.nav.navigate(AppRoutingPath.LOGIN);
  }
}

export const REGISTER_ROUTES: Routes = [
  {
    path: '',
    component: RegisterComponent,
  },
];
