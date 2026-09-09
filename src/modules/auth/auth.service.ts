import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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

  // Auto-cadastro (público): cria a conta já ativa com perfil "technician".
  // A pessoa em seguida faz login normalmente.
  async signup(input: {
    name: string;
    email: string;
    password: string;
    matricula: string;
  }): Promise<{ id: string }> {
    const supabase = getSupabaseAdmin();

    // Matrícula é única entre usuários (também garantido por índice no banco).
    const existing = await this.userRepository.findOne({ where: { matricula: input.matricula } });
    if (existing) {
      throw new ConflictException('Já existe uma conta com essa matrícula.');
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { name: input.name, matricula: input.matricula },
    });

    if (error) {
      // E-mail já cadastrado etc.
      throw new BadRequestException(error.message);
    }

    const userId = data.user.id;

    // Cria a linha local (o trigger já criou o perfil como 'technician').
    // Em corrida de matrícula, o índice único do banco derruba o upsert.
    try {
      await this.userRepository.upsert(
        { id: userId, email: input.email, name: input.name, matricula: input.matricula, active: true },
        ['id'],
      );
    } catch {
      // Reverte o usuário de Auth para não deixar conta órfã sem linha local.
      await supabase.auth.admin.deleteUser(userId).catch(() => undefined);
      throw new ConflictException('Já existe uma conta com essa matrícula.');
    }

    return { id: userId };
  }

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
