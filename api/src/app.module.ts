import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { RulesModule } from './rules/rules.module.js';
import { CharactersModule } from './characters/characters.module.js';

@Module({
  imports: [
    // Loads .env into process.env (JWT_SECRET, DATABASE_URL, ...)
    ConfigModule.forRoot({ isGlobal: true }),
    // 100 requests per minute per IP overall; login is stricter (see AuthController)
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    RulesModule,
    CharactersModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
