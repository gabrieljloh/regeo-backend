import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  // Rota pública e leve (sem banco, sem auth). Serve de keep-alive para evitar
  // o cold start do Render free tier e de health check para monitoramento.
  @Public()
  @Get()
  @ApiOperation({ summary: 'Health check público (keep-alive / uptime)' })
  check() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
