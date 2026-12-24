import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonAvatar,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  keyOutline,
  logOutOutline,
  personOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { UserService } from '../../../api/user/user.service';
import { User } from '../../../api/user/user';
import { AuthenticationService } from '../../../api/auth/authentication.service';
import { ModalService } from '../../../shared/modal/modal.service';
import { FieldError } from '../../../shared/field-error/field-error';
import { InputComponent } from '../../../shared/form-controls/input/input.component';
import { ErrorMessageComponent } from '../../../shared/field-error/error-message/error-message.component';
import { LoaderComponent } from '../../../shared/loader/loader.component';
import { ShowLoader } from '../../../shared/loader/show.loader.decorator';
import { AutoUnsubComponent } from '../../../shared/util/auto-unsub.component';
import { TransactionUtils } from '../../../shared/util/transaction-utils';

interface ProfileForm {
  username: FormControl<string>;
}

interface PasswordForm {
  currentPassword: FormControl<string>;
  newPassword: FormControl<string>;
  confirmPassword: FormControl<string>;
}

@Component({
  selector: 'app-tab5',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    IonAvatar,
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonContent,
    IonHeader,
    IonIcon,
    IonText,
    IonTitle,
    IonToolbar,
    InputComponent,
    ErrorMessageComponent,
    LoaderComponent,
  ],
  templateUrl: './tab5.page.html',
  styleUrls: ['./tab5.page.scss'],
})
export class Tab5Page extends AutoUnsubComponent implements OnInit {
  protected readonly TransactionUtils = TransactionUtils;

  currentUser = signal<User | undefined>(undefined);
  profileErrors = signal<FieldError[]>([]);
  passwordErrors = signal<FieldError[]>([]);

  profileForm = new FormGroup<ProfileForm>({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
  });

  passwordForm = new FormGroup<PasswordForm>({
    currentPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  constructor(
    private userService: UserService,
    private authenticationService: AuthenticationService,
    private modalService: ModalService,
  ) {
    super();
    addIcons({
      personOutline,
      keyOutline,
      logOutOutline,
      shieldCheckmarkOutline,
      calendarOutline,
    });
  }

  ngOnInit(): void {
    this.sub = this.userService.currentUser$.subscribe((user) => {
      this.currentUser.set(user);
      if (user) {
        this.profileForm.patchValue({ username: user.username });
      }
    });
  }

  @ShowLoader({ name: 'profile-loader' })
  protected async onUpdateProfile(): Promise<void> {
    this.profileErrors.set([]);
    const resp = await this.userService.updateUser(
      this.profileForm.getRawValue(),
    );

    if (resp.isSuccess) {
      await this.modalService.showSuccess('Profile updated');
      return;
    }

    this.profileErrors.set(resp.errors);
  }

  @ShowLoader({ name: 'password-loader' })
  protected async onUpdatePassword(): Promise<void> {
    this.passwordErrors.set([]);
    const resp = await this.userService.updatePassword(
      this.passwordForm.getRawValue(),
    );

    if (resp.isSuccess) {
      this.passwordForm.reset();
      await this.modalService.showSuccess('Password updated');
      return;
    }

    this.passwordErrors.set(resp.errors);
  }

  protected async logout(): Promise<void> {
    await this.authenticationService.logout();
  }

  protected async logoutAll(): Promise<void> {
    const confirmed = await this.modalService.prompt(
      'Log out from all active devices and sessions?',
      'Log Out All',
    );
    if (!confirmed) {
      return;
    }
    await this.authenticationService.logoutAll();
  }
}
