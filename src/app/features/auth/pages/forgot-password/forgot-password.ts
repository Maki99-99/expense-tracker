import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toFrenchAuthMessage } from '../../../../core/auth/auth-errors';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPassword {
  private readonly authService = inject(AuthService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly infoMessage = signal('');
  protected readonly errorMessage = signal('');
  protected readonly loading = signal(false);

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.infoMessage.set('');
    this.errorMessage.set('');
    try {
      await this.authService.resetPassword(this.form.getRawValue().email);
      // Same message whether or not the account exists: we never reveal which emails are registered.
      this.infoMessage.set(
        "Si un compte existe avec cette adresse, un email de réinitialisation vient d'être envoyé.",
      );
    } catch (error) {
      this.errorMessage.set(toFrenchAuthMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}