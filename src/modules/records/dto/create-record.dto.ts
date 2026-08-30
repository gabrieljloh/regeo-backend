import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ValveType, PipeMaterial } from '../../../database/entities/record.entity';

export class CreateRecordDto {
  @ApiProperty({ example: -23.5505, description: 'Latitude' })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: -46.6333, description: 'Longitude' })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiPropertyOptional({ enum: ValveType })
  @IsOptional()
  @IsEnum(ValveType)
  type?: ValveType;

  @ApiPropertyOptional({ example: 100, description: 'Diâmetro da rede em mm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  diameterMm?: number;

  @ApiPropertyOptional({ enum: PipeMaterial })
  @IsOptional()
  @IsEnum(PipeMaterial)
  material?: PipeMaterial;

  @ApiPropertyOptional({ example: 'Válvula com vazamento leve' })
  @IsOptional()
  @IsString()
  observations?: string;

  @ApiPropertyOptional({ example: 'Rua das Palmeiras, Centro' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'ID local gerado pelo app offline para deduplicação' })
  @IsOptional()
  @IsString()
  localId?: string;
}
