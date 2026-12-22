import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const speciesEnum = z.enum([
  'bear',
  'bear-secret',
  'bunny',
  'bunny-nebula',
  'cat',
  'cat-witch',
  'duck',
  'corgi',
  'frog',
  'capybara',
  'panda',
  'unicorn',
  'bb3-strawberry',
  'bb3-bunny',
  'bb3-dino',
  'bb3-peach',
  'bb3-angel',
  'bb3-secret',
  'conan-edogawa',
  'ran-mouri',
  'sonoko-suzuki',
  'ai-haibara',
  'shinichi-kudo',
  'kaito-kid',
  'naruto-uzumaki',
  'sasuke-uchiha',
  'sakura-haruno',
  'kakashi-hatake',
  'itachi-uchiha',
  'naruto-kurama',
  'luffy',
  'zoro',
  'nami',
  'chopper',
  'sanji',
  'luffy-gear5',
  'doraemon',
  'nobita',
  'shizuka',
  'gian',
  'suneo',
  'dorami',
  'goku',
  'vegeta',
  'piccolo',
  'gohan',
  'frieza',
  'goku-ssj',
  'tanjiro',
  'nezuko',
  'zenitsu',
  'inosuke',
  'giyu',
  'rengoku',
  'card',
]);

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Màu phải có dạng #RRGGBB.');

export const createItemSchema = z.object({
  id: z.string().trim().max(48).optional(),
  name: z.string().trim().min(2, 'Tên vật phẩm tối thiểu 2 ký tự.').max(60),
  kind: z.enum(['plush', 'card']).default('card'),
  species: speciesEnum.default('bear'),
  rarity: z.enum(['common', 'rare', 'epic', 'secret']).default('common'),
  series: z.string().trim().max(32).optional(),
  primary: hexColor.default('#B98559'),
  secondary: hexColor.default('#F5E1C8'),
  accent: hexColor.default('#D97B66'),
  cheek: hexColor.optional(),
  description: z.string().trim().max(240).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  active: z.boolean().optional(),
});

export function createCreateItemHandler({ service }: DatabaseContext) {
  return async function createItem(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createItemSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const item = await service.createItem(parsed.data);
      res.status(201).json({ item });
    } catch (err) {
      next(err);
    }
  };
}

