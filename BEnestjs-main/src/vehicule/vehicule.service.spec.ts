import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { VehiculeService } from './vehicule.service';
import { Vehicule } from './schemas/vehicule.schema';

describe('VehiculeService', () => {
  let service: VehiculeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehiculeService,
        { provide: getModelToken(Vehicule.name), useValue: {} },
      ],
    }).compile();

    service = module.get<VehiculeService>(VehiculeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
