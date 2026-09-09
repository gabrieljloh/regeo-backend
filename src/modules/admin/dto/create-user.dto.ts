import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'João da Silva' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '00123', description: 'Matrícula interna (somente números)' })
  @IsString()
  @Matches(/^\d+$/, { message: 'A matrícula deve conter apenas números.' })
  matricula: string;

  @ApiProperty({ example: 'tecnico@empresa.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ enum: ['admin', 'technician'], default: 'technician' })
  @IsEnum(['admin', 'technician'])
  role: 'admin' | 'technician';
}
