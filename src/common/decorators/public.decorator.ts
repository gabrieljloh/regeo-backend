import { SetMetadata } from '@nestjs/common';

// Marca uma rota como pública, dispensando o SupabaseAuthGuard global.
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
