import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { DailyAssignmentService } from './daily-assignment.service';
import { DailyAssignment } from './schemas/daily-assignment.schema';
import { Personnel } from '../personnel/schemas/personnel.schema';
import { Types } from 'mongoose';

describe('DailyAssignmentService', () => {
  let service: DailyAssignmentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyAssignmentService,
        { provide: getModelToken(DailyAssignment.name), useValue: {} },
        { provide: getModelToken(Personnel.name), useValue: {} },
      ],
    }).compile();

    service = module.get<DailyAssignmentService>(DailyAssignmentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('DailyAssignmentService my assignments', () => {
  const accountId = new Types.ObjectId();
  const phoneWorker = { _id: new Types.ObjectId() };
  const linkedWorker = { _id: new Types.ObjectId(), userId: accountId };
  const workers: object[] = [phoneWorker, linkedWorker];
  const phoneAssignment = { worker: phoneWorker._id, chantier: 'Bridge' };
  const linkedAssignment = { worker: linkedWorker._id, chantier: 'School' };
  const managerOnly = { personnelAssignments: [{ salary: 50 }], totalCost: 50 };
  let service: DailyAssignmentService;

  const matches = (worker: object, filter: any): boolean =>
    filter.$or
      ? filter.$or.some((branch: object) => matches(worker, branch))
      : Object.entries(filter).every(
          ([key, value]) => String(worker[key]) === String(value),
        );

  const pick = (assignment: object, fields: string) =>
    Object.fromEntries(
      Object.entries(assignment).filter(([key]) =>
        fields.split(' ').includes(key),
      ),
    );

  const personnelModel = {
    findOne: (filter: object) => ({
      exec: async () =>
        workers.find((worker) => matches(worker, filter)) ?? null,
    }),
  };

  const dailyAssignmentModel = {
    find: (filter: any, fields: string) => {
      const query = {
        populate: () => query,
        sort: () => query,
        exec: async () =>
          [phoneAssignment, linkedAssignment]
            .filter(
              ({ worker }) =>
                worker === filter['personnelAssignments.personnel'],
            )
            .map((assignment) => pick({ ...assignment, ...managerOnly }, fields)),
      };
      return query;
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyAssignmentService,
        {
          provide: getModelToken(DailyAssignment.name),
          useValue: dailyAssignmentModel,
        },
        { provide: getModelToken(Personnel.name), useValue: personnelModel },
      ],
    }).compile();

    service = module.get<DailyAssignmentService>(DailyAssignmentService);
  });

  it('lists the assignments of a phone and CIN worker', async () => {
    const assignments = await service.findByPersonnelUserId(
      phoneWorker._id.toHexString(),
    );

    expect(assignments).toEqual([{ chantier: 'Bridge' }]);
  });

  it('lists the assignments of the worker linked to a user account', async () => {
    const assignments = await service.findByPersonnelUserId(
      accountId.toHexString(),
    );

    expect(assignments).toEqual([{ chantier: 'School' }]);
  });
});
