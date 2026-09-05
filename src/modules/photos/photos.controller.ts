import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PhotosService } from './photos.service';

@ApiTags('Photos')
@ApiBearerAuth()
@Controller('records/:recordId/photos')
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Get()
  @ApiOperation({ summary: 'Lista fotos de um registro' })
  findAll(@Param('recordId', ParseUUIDPipe) recordId: string) {
    return this.photosService.findByRecord(recordId);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Faz upload de uma foto para um registro' })
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('order', new DefaultValuePipe(0), ParseIntPipe) order: number,
    @CurrentUser() user: { id: string },
  ) {
    return this.photosService.upload(recordId, file, order, user.id);
  }

  @Delete(':photoId')
  @Roles('admin')
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove uma foto de um registro — apenas admin' })
  remove(
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Param('photoId', ParseUUIDPipe) photoId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.photosService.remove(photoId, recordId, user.id);
  }
}
