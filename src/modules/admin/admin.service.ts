import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { getSupabaseAdmin } from '../../config/supabase.config';

@Injectable()
export class AdminService {
  async listUsers(): Promise<{ id: string; email: string; role: string; createdAt: string }[]> {
    const supabase = getSupabaseAdmin();

    const { data: authUsers, error } = await supabase.auth.admin.listUsers();
    if (error) throw new InternalServerErrorException('Erro ao listar usuários');

    const { data: profiles } = await supabase.from('profiles').select('id, role');
    const roleMap = new Map((profiles ?? []).map((p) => [p.id, p.role]));

    return authUsers.users.map((u) => ({
      id: u.id,
      email: u.email ?? '',
      role: roleMap.get(u.id) ?? 'technician',
      createdAt: u.created_at,
    }));
  }

  async createUser(email: string, password: string, role: 'admin' | 'technician'): Promise<{ id: string }> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (error) throw new BadRequestException(error.message);

    const userId = data.user.id;

    // O trigger cria o perfil com 'technician'. Se for admin, atualiza.
    if (role === 'admin') {
      await supabase.from('profiles').update({ role: 'admin' }).eq('id', userId);
    }

    return { id: userId };
  }
}
