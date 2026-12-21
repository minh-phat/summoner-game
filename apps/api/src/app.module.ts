import { Controller, Get, Module } from '@nestjs/common';

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'summoner-api' };
  }

  @Get('creatures')
  creatures() {
    return [
      { id: 'haru', name: 'Haru', type: 'Tinh linh hoa', emoji: '🌸', rarity: 'Hiếm' },
      { id: 'mochi', name: 'Mochi', type: 'Linh thú tuyết', emoji: '🐇', rarity: 'Thường' },
      { id: 'kumo', name: 'Kumo', type: 'Mây con', emoji: '☁️', rarity: 'Hiếm' },
    ];
  }
}

@Module({ controllers: [AppController] })
export class AppModule {}
