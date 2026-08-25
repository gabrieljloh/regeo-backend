import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { getSupabaseAdmin } from '../../config/supabase.config';
import { AuthService } from '../../modules/auth/auth.service';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly syncedUserIds = new Set<string>();

  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de autenticação ausente');
    }

    const token = authHeader.split(' ')[1];
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    request.user = { ...data.user, role: profile?.role ?? 'technician' };

    if (!this.syncedUserIds.has(data.user.id)) {
      await this.authService.syncUserProfile(data.user.id);
      this.syncedUserIds.add(data.user.id);
    }

    return true;
  }
}
