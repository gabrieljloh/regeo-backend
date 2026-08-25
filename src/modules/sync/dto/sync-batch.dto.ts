import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, ValidateNested, ArrayMinSize, ArrayMaxSize } from 'class-validator';
import { CreateRecordDto } from '../../records/dto/create-record.dto';

export class SyncBatchDto {
  @ApiProperty({
    type: [CreateRecordDto],
    description: 'Lista de registros cadastrados offline para sincronizar (máx. 100 por lote)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateRecordDto)
  records: CreateRecordDto[];
}
