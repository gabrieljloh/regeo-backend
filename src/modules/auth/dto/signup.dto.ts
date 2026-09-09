import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class SignupDto {
  @ApiProperty({ example: 'João da Silva' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'tecnico@empresa.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha1234', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: '00123', description: 'Matrícula interna (somente números)' })
  @IsString()
  @Matches(/^\d+$/, { message: 'A matrícula deve conter apenas números.' })
  matricula: string;
}
