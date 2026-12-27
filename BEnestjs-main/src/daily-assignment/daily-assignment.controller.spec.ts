import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { DailyAssignmentController } from './daily-assignment.controller';
import { DailyAssignmentService } from './daily-assignment.service';
import { DailyAssignment } from './schemas/daily-assignment.schema';
import { Personnel } from '../personnel/schemas/personnel.schema';

describe('DailyAssignmentController', () => {
  let controller: DailyAssignmentController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DailyAssignmentController],
      providers: [
        DailyAssignmentService,
        { provide: getModelToken(DailyAssignment.name), useValue: {} },
        { provide: getModelToken(Personnel.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<DailyAssignmentController>(DailyAssignmentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
