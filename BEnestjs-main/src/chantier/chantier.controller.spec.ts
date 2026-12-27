import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ChantierController } from './chantier.controller';
import { ChantierService } from './chantier.service';
import { Chantier } from './schemas/chantier.schema';

describe('ChantierController', () => {
  let controller: ChantierController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChantierController],
      providers: [
        ChantierService,
        { provide: getModelToken(Chantier.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<ChantierController>(ChantierController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
