import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PhotoEntity } from '../../database/entities/photo.entity';
import { HistoryEntity, HistoryAction } from '../../database/entities/history.entity';
import { getSupabaseAdmin } from '../../config/supabase.config';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_BUCKET = 'record-photos';
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Injectable()
export class PhotosService {
  constructor(
    @InjectRepository(PhotoEntity)
    private readonly photoRepository: Repository<PhotoEntity>,

    @InjectRepository(HistoryEntity)
    private readonly historyRepository: Repository<HistoryEntity>,
  ) {}

  async upload(
    recordId: string,
    file: Express.Multer.File,
    order: number,
    authorId: string,
  ): Promise<PhotoEntity> {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Tipo de arquivo não permitido. Use JPEG, PNG ou WebP.');
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Arquivo muito grande. Tamanho máximo: 10MB.');
    }

    const extension = file.originalname.split('.').pop();
    const storagePath = `records/${recordId}/${uuidv4()}.${extension}`;

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file.buffer, { contentType: file.mimetype });

    if (error) {
      throw new BadRequestException(`Erro ao fazer upload da imagem: ${error.message}`);
    }

    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const photo = this.photoRepository.create({
      recordId,
      storagePath,
      publicUrl: urlData.publicUrl,
      order,
    });

    const saved = await this.photoRepository.save(photo);

    await this.historyRepository.save(
      this.historyRepository.create({
        recordId,
        authorId,
        action: HistoryAction.PHOTO_ADDED,
        changes: { photoId: saved.id, storagePath },
      }),
    );

    return saved;
  }

  async remove(photoId: string, recordId: string, authorId: string): Promise<void> {
    const photo = await this.photoRepository.findOne({
      where: { id: photoId, recordId },
    });

    if (!photo) throw new NotFoundException('Foto não encontrada');

    const supabase = getSupabaseAdmin();
    await supabase.storage.from(STORAGE_BUCKET).remove([photo.storagePath]);

    await this.photoRepository.remove(photo);

    await this.historyRepository.save(
      this.historyRepository.create({
        recordId,
        authorId,
        action: HistoryAction.PHOTO_REMOVED,
        changes: { photoId, storagePath: photo.storagePath },
      }),
    );
  }

  async findByRecord(recordId: string): Promise<PhotoEntity[]> {
    return this.photoRepository.find({
      where: { recordId },
      order: { order: 'ASC' },
    });
  }
}
