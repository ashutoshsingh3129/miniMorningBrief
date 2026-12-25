import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { BriefRepository } from '../src/brief/brief.repository';
import { DatabaseService } from '../src/database/database.service';
import { InstrumentsRepository } from '../src/instruments/instruments.repository';
import { WatchlistRepository } from '../src/watchlist/watchlist.repository';

/** Checks validation and error responses over HTTP. The repositories are replaced, so no database is needed. */
describe('HTTP API', () => {
  let app: INestApplication;
  const watchlist = new Set<string>();
  const latestDate = jest.fn<Promise<string | null>, []>();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue({})
      .overrideProvider(InstrumentsRepository)
      .useValue({ exists: async (symbol: string) => symbol === 'ALPHAENG' })
      .overrideProvider(WatchlistRepository)
      .useValue({
        add: async (symbol: string) => !watchlist.has(symbol) && Boolean(watchlist.add(symbol)),
        remove: async (symbol: string) => watchlist.delete(symbol),
      })
      .overrideProvider(BriefRepository)
      .useValue({
        latestDate,
        hasDataFor: async (date: string) => date === '2026-12-17',
        watchlistHistory: async () => [],
      })
      .compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  beforeEach(() => {
    watchlist.clear();
    latestDate.mockResolvedValue('2026-12-17');
  });

  afterAll(() => app.close());

  it('adds a symbol in any case, then refuses it a second time', async () => {
    await request(app.getHttpServer()).post('/watchlist').send({ symbol: ' alphaeng ' }).expect(201, { symbol: 'ALPHAENG' });
    const repeat = await request(app.getHttpServer()).post('/watchlist').send({ symbol: 'ALPHAENG' }).expect(409);
    expect(repeat.body.code).toBe('ALREADY_ON_WATCHLIST');
  });

  it.each([[{}], [{ symbol: '' }], [{ symbol: 5 }], [{ symbol: 'A B' }]])('rejects the body %j', async (body) => {
    const response = await request(app.getHttpServer()).post('/watchlist').send(body).expect(400);
    expect(response.body.code).toBe('INVALID_SYMBOL');
  });

  it('returns 404 for an unknown symbol', async () => {
    const response = await request(app.getHttpServer()).post('/watchlist').send({ symbol: 'NOPE' }).expect(404);
    expect(response.body.code).toBe('UNKNOWN_SYMBOL');
  });

  it('removes a symbol, then returns 404 because it is gone', async () => {
    watchlist.add('ALPHAENG');
    await request(app.getHttpServer()).delete('/watchlist/ALPHAENG').expect(204);
    const repeat = await request(app.getHttpServer()).delete('/watchlist/ALPHAENG').expect(404);
    expect(repeat.body.code).toBe('NOT_ON_WATCHLIST');
  });

  it('uses the latest date when none is given', async () => {
    const response = await request(app.getHttpServer()).get('/brief').expect(200);
    expect(response.body).toEqual({ date: '2026-12-17', latestDate: '2026-12-17', cards: [] });
  });

  it.each(['', '17-12-2026', '2026-13-01', '2026-02-30', '0000-01-01'])('rejects the date "%s"', async (date) => {
    const response = await request(app.getHttpServer()).get('/brief').query({ date }).expect(400);
    expect(response.body.code).toBe('INVALID_DATE');
  });

  it('returns 404 for a date without data', async () => {
    const response = await request(app.getHttpServer()).get('/brief?date=2026-12-13').expect(404);
    expect(response.body.code).toBe('NO_DATA_FOR_DATE');
  });

  it('returns 404 before anything is imported', async () => {
    latestDate.mockResolvedValue(null);
    const response = await request(app.getHttpServer()).get('/brief').expect(404);
    expect(response.body.code).toBe('NO_DATA');
  });

  it('hides the details of unexpected errors', async () => {
    latestDate.mockRejectedValue(new Error('secret connection string'));
    const response = await request(app.getHttpServer()).get('/brief').expect(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' });
  });
});
