import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { VehiculeController } from './vehicule.controller';
import { VehiculeService } from './vehicule.service';
import { Vehicule } from './schemas/vehicule.schema';

describe('VehiculeController', () => {
  let controller: VehiculeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VehiculeController],
      providers: [
        VehiculeService,
        { provide: getModelToken(Vehicule.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<VehiculeController>(VehiculeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
