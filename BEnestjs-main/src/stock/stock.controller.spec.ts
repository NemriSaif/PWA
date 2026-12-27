import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { Stock } from './schemas/stock.schema';
import { Types } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserRole } from '../user/schemas/user.schema';

describe('StockController', () => {
  let controller: StockController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StockController],
      providers: [
        StockService,
        { provide: getModelToken(Stock.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<StockController>(StockController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

describe('StockController ownership', () => {
  const itemId = 'item-1';
  const supplierId = new Types.ObjectId();
  let items: Map<string, { owner: Types.ObjectId; name: string }>;
  let controller: StockController;

  const requestFrom = (userId: Types.ObjectId) => ({
    user: { _id: new Types.ObjectId(userId.toHexString()) },
  });

  const stockModel = {
    findById: async (id: string) => items.get(id),
    findByIdAndUpdate: (id: string, changes: object) => {
      const query = {
        populate: () => query,
        exec: async () => Object.assign(items.get(id)!, changes),
      };
      return query;
    },
    findByIdAndDelete: (id: string) => ({
      exec: async () => items.delete(id),
    }),
  };

  beforeEach(async () => {
    items = new Map([[itemId, { owner: supplierId, name: 'Cement' }]]);
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StockController],
      providers: [
        StockService,
        { provide: getModelToken(Stock.name), useValue: stockModel },
      ],
    }).compile();

    controller = module.get<StockController>(StockController);
  });

  it('lets a supplier edit their own item', async () => {
    const updated = await controller.update(
      itemId,
      { name: 'Sand' },
      requestFrom(supplierId),
    );

    expect(updated.name).toBe('Sand');
  });

  it('lets a supplier delete their own item', async () => {
    await controller.remove(itemId, requestFrom(supplierId));

    expect(items.has(itemId)).toBe(false);
  });

  it("refuses to edit another supplier's item with 403", async () => {
    const edit = controller.update(
      itemId,
      { name: 'Sand' },
      requestFrom(new Types.ObjectId()),
    );

    await expect(edit).rejects.toMatchObject({ status: 403 });
  });

  it("refuses to delete another supplier's item with 403", async () => {
    const removal = controller.remove(itemId, requestFrom(new Types.ObjectId()));

    await expect(removal).rejects.toMatchObject({ status: 403 });
  });
});

describe('StockController item access', () => {
  const owner = { _id: new Types.ObjectId(), role: UserRole.FOURNISSEUR };
  const query = {
    populate: () => query,
    exec: async () => ({ name: 'Cement', owner }),
  };
  let controller: StockController;

  beforeEach(async () => {
    owner.role = UserRole.FOURNISSEUR;
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StockController],
      providers: [
        StockService,
        {
          provide: getModelToken(Stock.name),
          useValue: { findById: () => query },
        },
      ],
    }).compile();

    controller = module.get<StockController>(StockController);
  });

  const openAs = (role: UserRole, _id = new Types.ObjectId()) =>
    controller.findOne('item-1', { user: { _id, role } });

  it('opens an item for its owner', async () => {
    const item = await openAs(UserRole.FOURNISSEUR, owner._id);

    expect(item.name).toBe('Cement');
  });

  it("opens a supplier's item for a manager", async () => {
    const item = await openAs(UserRole.MANAGER);

    expect(item.name).toBe('Cement');
  });

  it("refuses another supplier's item with 403", async () => {
    await expect(openAs(UserRole.FOURNISSEUR)).rejects.toMatchObject({
      status: 403,
    });
  });

  it("refuses another manager's item with 403", async () => {
    owner.role = UserRole.MANAGER;

    await expect(openAs(UserRole.MANAGER)).rejects.toMatchObject({
      status: 403,
    });
  });
});

describe('StockController supplier stock list access', () => {
  let app: INestApplication<App>;
  let signedInRole: UserRole;

  const signInAsSignedInRole = {
    canActivate: (context: ExecutionContext) => {
      context.switchToHttp().getRequest().user = { role: signedInRole };
      return true;
    },
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StockController],
      providers: [
        {
          provide: StockService,
          useValue: { findAllSuppliersStock: () => [] },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(signInAsSignedInRole)
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  const listAs = (role: UserRole) => {
    signedInRole = role;
    return request(app.getHttpServer()).get('/stock/suppliers/all');
  };

  it('shows the list to a manager', async () => {
    const response = await listAs(UserRole.MANAGER);

    expect(response.status).toBe(200);
  });

  it.each([UserRole.FOURNISSEUR, UserRole.PERSONNEL])(
    'refuses the %s role with 403',
    async (role) => {
      const response = await listAs(role);

      expect(response.status).toBe(403);
    },
  );
});
