import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../../database/entities/user.entity';
import { getSupabaseAdmin } from '../../config/supabase.config';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  // Sincroniza o perfil do usuário Supabase Auth com nossa tabela local
  async syncUserProfile(supabaseUserId: string): Promise<UserEntity> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.getUserById(supabaseUserId);

    if (error || !data.user) {
      throw new UnauthorizedException('Usuário não encontrado no Supabase Auth');
    }

    const { user } = data;

    await this.userRepository
      .createQueryBuilder()
      .insert()
      .into(UserEntity)
      .values({
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name ?? user.email,
      })
      .orIgnore()
      .execute();

    return this.userRepository.findOne({ where: { id: user.id } });
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  // Atualiza o nome do próprio usuário (self-service) — reflete no Auth e na tabela local
  async updateName(userId: string, name: string): Promise<UserEntity> {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.auth.admin.getUserById(userId);
    const email = data?.user?.email;

    await supabase.auth.admin.updateUserById(userId, { user_metadata: { name } });
    await this.userRepository.upsert({ id: userId, name, email }, ['id']);

    return this.userRepository.findOne({ where: { id: userId } });
  }
}
