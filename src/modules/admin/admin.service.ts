import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { getSupabaseAdmin } from '../../config/supabase.config';

// Bane o login efetivamente "para sempre" (~100 anos) — soft-delete reversível
const PERMANENT_BAN = '876000h';

@Injectable()
export class AdminService {
  async listUsers(): Promise<
    { id: string; name: string; email: string; matricula: string | null; role: string; active: boolean; createdAt: string }[]
  > {
    const supabase = getSupabaseAdmin();

    const { data: authUsers, error } = await supabase.auth.admin.listUsers();
    if (error) throw new InternalServerErrorException('Erro ao listar usuários');

    const { data: profiles } = await supabase.from('profiles').select('id, role');
    const roleMap = new Map((profiles ?? []).map((p) => [p.id, p.role]));

    const { data: users } = await supabase.from('users').select('id, name, matricula, active');
    const userMap = new Map((users ?? []).map((u) => [u.id, u]));

    // Retorna todos (inclusive inativos); o frontend separa ativos/inativos
    return authUsers.users.map((u) => {
      const local = userMap.get(u.id);
      return {
        id: u.id,
        name: local?.name ?? u.user_metadata?.name ?? u.email ?? '',
        email: u.email ?? '',
        matricula: local?.matricula ?? (u.user_metadata?.matricula as string) ?? null,
        role: roleMap.get(u.id) ?? 'technician',
        active: local?.active ?? true,
        createdAt: u.created_at,
      };
    });
  }

  async createUser(
    email: string,
    password: string,
    role: 'admin' | 'technician',
    name: string,
    matricula: string,
  ): Promise<{ id: string }> {
    const supabase = getSupabaseAdmin();

    // Matrícula é única entre usuários (também garantido por índice no banco).
    const { data: clash } = await supabase.from('users').select('id').eq('matricula', matricula).maybeSingle();
    if (clash) throw new BadRequestException('Já existe uma conta com essa matrícula.');

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, matricula },
    });

    if (error) throw new BadRequestException(error.message);

    const userId = data.user.id;

    // O trigger cria o perfil com 'technician'. Se for admin, atualiza.
    if (role === 'admin') {
      await supabase.from('profiles').update({ role: 'admin' }).eq('id', userId);
    }

    // Garante a linha local com o nome já disponível (histórico e telas usam users.name)
    const { error: upsertError } = await supabase
      .from('users')
      .upsert({ id: userId, email, name, matricula, active: true }, { onConflict: 'id' });
    if (upsertError) {
      // Corrida de matrícula: reverte o usuário de Auth para não deixar conta órfã.
      await supabase.auth.admin.deleteUser(userId);
      throw new BadRequestException('Já existe uma conta com essa matrícula.');
    }

    return { id: userId };
  }

  async updateUser(
    id: string,
    dto: { name?: string; matricula?: string; role?: 'admin' | 'technician' },
    currentUserId: string,
  ): Promise<{ id: string }> {
    const supabase = getSupabaseAdmin();

    if (dto.name !== undefined) {
      await supabase.auth.admin.updateUserById(id, { user_metadata: { name: dto.name } });
      await supabase.from('users').update({ name: dto.name }).eq('id', id);
    }

    if (dto.matricula !== undefined) {
      // Matrícula é única — impede colisão com outro usuário.
      const { data: clash } = await supabase
        .from('users')
        .select('id')
        .eq('matricula', dto.matricula)
        .neq('id', id)
        .maybeSingle();
      if (clash) throw new BadRequestException('Já existe uma conta com essa matrícula.');

      await supabase.auth.admin.updateUserById(id, { user_metadata: { matricula: dto.matricula } });
      await supabase.from('users').update({ matricula: dto.matricula }).eq('id', id);
    }

    // Impede o admin de alterar o próprio perfil (evitar auto-rebaixamento)
    if (dto.role !== undefined && id !== currentUserId) {
      await supabase.from('profiles').update({ role: dto.role }).eq('id', id);
    }

    return { id };
  }

  async reactivateUser(id: string): Promise<{ id: string }> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.auth.admin.updateUserById(id, { ban_duration: 'none' });
    if (error) throw new BadRequestException(`Erro ao reativar usuário: ${error.message}`);

    await supabase.from('users').update({ active: true }).eq('id', id);

    return { id };
  }

  async deactivateUser(id: string, currentUserId: string): Promise<{ id: string }> {
    if (id === currentUserId) {
      throw new BadRequestException('Você não pode desativar a própria conta.');
    }

    const supabase = getSupabaseAdmin();

    const { data } = await supabase.auth.admin.getUserById(id);
    const email = data?.user?.email;
    const name = (data?.user?.user_metadata?.name as string) ?? email;

    // Bloqueia o login e marca como inativo (preserva registros e nome do autor)
    const { error } = await supabase.auth.admin.updateUserById(id, { ban_duration: PERMANENT_BAN });
    if (error) throw new BadRequestException(`Erro ao desativar usuário: ${error.message}`);

    await supabase.from('users').upsert({ id, email, name, active: false }, { onConflict: 'id' });

    return { id };
  }
}
