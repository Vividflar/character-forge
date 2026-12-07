import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return { name: 'Character Forge API', status: 'ok' };
  }

  // Hosting platforms (Render, etc.) ping this to check the service is alive
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}
