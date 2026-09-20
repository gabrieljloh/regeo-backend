import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ValveType, PipeMaterial, AccessCondition, OpeningStatus } from '../../../database/entities/record.entity';

export class CreateRecordDto {
  @ApiProperty({ example: -23.5505, description: 'Latitude' })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: -46.6333, description: 'Longitude' })
  @Type(() => Number)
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
  @Type(() => Number)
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

  @ApiPropertyOptional({ example: 'Rua das Palmeiras' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Centro', description: 'Bairro do registro' })
  @IsOptional()
  @IsString()
  bairro?: string;

  @ApiPropertyOptional({ description: 'ID local gerado pelo app offline para deduplicação' })
  @IsOptional()
  @IsString()
  localId?: string;

  @ApiPropertyOptional({ enum: AccessCondition, description: 'Condição de acesso ao registro' })
  @IsOptional()
  @IsEnum(AccessCondition)
  accessCondition?: AccessCondition;

  @ApiPropertyOptional({ enum: OpeningStatus, description: 'Posição da válvula' })
  @IsOptional()
  @IsEnum(OpeningStatus)
  openingStatus?: OpeningStatus;

  @ApiPropertyOptional({ example: 2.5, description: 'Quantidade de voltas abertas (apenas quando parcialmente aberta)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  turnsOpen?: number;

  @ApiPropertyOptional({ example: true, description: 'Se a válvula, quando totalmente fechada, atua como descarga da rede (true) ou está fechada por manutenção (false)' })
  @IsOptional()
  @IsBoolean()
  actsAsDischarge?: boolean;
}
