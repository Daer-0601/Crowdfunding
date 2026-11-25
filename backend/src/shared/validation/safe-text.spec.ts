import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateCampaignUpdateHttpDto } from '../../campaigns/infrastructure/controllers/dto/create-campaign-update.http-dto';
import { isSafeText } from './safe-text';
import { PlanActivityHttpDto } from '../../campaigns/infrastructure/controllers/dto/save-campaign-plan.http-dto';
import { UpdateCampaignHttpDto } from '../../campaigns/infrastructure/controllers/dto/update-campaign.http-dto';

describe('Texto seguro (QA: caracteres especiales en evidencias, actividades y novedades)', () => {
  it.each([
    'Avance de la obra: 50% terminado, ¡gracias!',
    'Entregamos 120 kits (agua y jabón) en Tiquipaya / Quillacollo.',
    "Reunión con la O.T.B. \"San José\" a las 10:30 - #BrotarVerde",
    'Plantamos 50 árboles 🌱🌳 gracias 👏🏽',
  ])('acepta texto normal: %s', (text) => {
    expect(isSafeText(text)).toBe(true);
  });

  it.each(['<script>alert(1)</script>', 'Hola {{precio}}', 'texto = $$$', 'a^b~c|d', '!!!! ????', '12345'])(
    'rechaza simbolos o texto sin letras: %s',
    (text) => {
      expect(isSafeText(text)).toBe(false);
    },
  );

  it('la novedad rechaza caracteres especiales y textos demasiado largos', async () => {
    const special = plainToInstance(CreateCampaignUpdateHttpDto, { title: 'Avance <b>', body: 'Texto valido de prueba' });
    expect((await validate(special)).map((e) => e.property)).toContain('title');
    const long = plainToInstance(CreateCampaignUpdateHttpDto, { title: 'Avance', body: 'a'.repeat(5001) });
    expect((await validate(long)).map((e) => e.property)).toContain('body');
  });

  it('la actividad del plan rechaza caracteres especiales pero acepta texto normal', async () => {
    const bad = plainToInstance(PlanActivityHttpDto, { name: 'Fase $$$ ^^^', startDate: '2027-01-01', endDate: '2027-02-01' });
    expect((await validate(bad)).map((e) => e.property)).toContain('name');
    const good = plainToInstance(PlanActivityHttpDto, {
      name: 'Fase 1: compra de plantines', description: 'Compra de 200 plantines (nativos).', startDate: '2027-01-01', endDate: '2027-02-01',
    });
    expect(await validate(good)).toHaveLength(0);
  });

  it('la historia de la campana tiene limite de caracteres (antes no tenia)', async () => {
    const dto = plainToInstance(UpdateCampaignHttpDto, { problem: 'a'.repeat(2001) });
    expect((await validate(dto)).map((e) => e.property)).toContain('problem');
  });
});
