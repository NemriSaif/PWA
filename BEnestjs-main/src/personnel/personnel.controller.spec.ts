import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { PersonnelController } from './personnel.controller';
import { PersonnelService } from './personnel.service';
import { Personnel } from './schemas/personnel.schema';
import { Types } from 'mongoose';

describe('PersonnelController', () => {
  let controller: PersonnelController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PersonnelController],
      providers: [
        PersonnelService,
        { provide: getModelToken(Personnel.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<PersonnelController>(PersonnelController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

describe('PersonnelController me', () => {
  const accountId = new Types.ObjectId();
  const unlinkedWorker = { _id: new Types.ObjectId(), name: 'Unlinked' };
  const phoneWorker = { _id: new Types.ObjectId(), name: 'Phone' };
  const linkedWorker = {
    _id: new Types.ObjectId(),
    userId: accountId,
    name: 'Linked',
  };
  const workers: object[] = [unlinkedWorker, phoneWorker, linkedWorker];
  let controller: PersonnelController;

  // Like MongoDB, an undefined value matches a document without the field.
  const matches = (worker: object, filter: any): boolean =>
    filter.$or
      ? filter.$or.some((branch: object) => matches(worker, branch))
      : Object.entries(filter).every(
          ([key, value]) => String(worker[key]) === String(value),
        );

  const personnelModel = {
    findOne: (filter: object) => ({
      exec: async () =>
        workers.find((worker) => matches(worker, filter)) ?? null,
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PersonnelController],
      providers: [
        PersonnelService,
        { provide: getModelToken(Personnel.name), useValue: personnelModel },
      ],
    }).compile();

    controller = module.get<PersonnelController>(PersonnelController);
  });

  it('gives a phone and CIN worker their own profile', async () => {
    const profile = await controller.getMyProfile({
      user: { _id: phoneWorker._id },
    });

    expect(profile).toBe(phoneWorker);
  });

  it('gives a registered user the profile linked to their account', async () => {
    const profile = await controller.getMyProfile({
      user: { _id: accountId },
    });

    expect(profile).toBe(linkedWorker);
  });

  it('answers 404 to a user without a worker profile', async () => {
    const profile = controller.getMyProfile({
      user: { _id: new Types.ObjectId() },
    });

    await expect(profile).rejects.toMatchObject({ status: 404 });
  });
});
