import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { toFrenchAuthMessage } from '../../../../core/auth/auth-errors';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-verify-email',
  templateUrl: './verify-email.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyEmail {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly email = computed(() => this.authService.user()?.email ?? '');
  protected readonly infoMessage = signal('');
  protected readonly errorMessage = signal('');
  protected readonly loading = signal(false);

  protected async resend(): Promise<void> {
    await this.run(async () => {
      await this.authService.sendVerificationEmail();
      this.infoMessage.set('Email envoyé. Pensez à vérifier vos courriers indésirables.');
    });
  }

  protected async checkVerified(): Promise<void> {
    await this.run(async () => {
      await this.authService.reloadUser();
      if (this.authService.isEmailVerified()) {
        await this.router.navigateByUrl('/');
      } else {
        this.errorMessage.set(
          "Votre email n'est pas encore vérifié. Cliquez sur le lien reçu par email.",
        );
      }
    });
  }

  protected async logout(): Promise<void> {
    await this.run(async () => {
      await this.authService.logout();
      await this.router.navigateByUrl('/login');
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.loading.set(true);
    this.infoMessage.set('');
    this.errorMessage.set('');
    try {
      await action();
    } catch (error) {
      this.errorMessage.set(toFrenchAuthMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}