import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNotEmpty, Matches } from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'João da Silva' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ example: '00123', description: 'Matrícula interna (somente números)' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, { message: 'A matrícula deve conter apenas números.' })
  matricula?: string;

  @ApiPropertyOptional({ enum: ['admin', 'technician'] })
  @IsOptional()
  @IsEnum(['admin', 'technician'])
  role?: 'admin' | 'technician';
}
