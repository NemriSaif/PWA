import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ChantierService } from './chantier.service';
import { Chantier } from './schemas/chantier.schema';

describe('ChantierService', () => {
  let service: ChantierService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChantierService,
        { provide: getModelToken(Chantier.name), useValue: {} },
      ],
    }).compile();

    service = module.get<ChantierService>(ChantierService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
