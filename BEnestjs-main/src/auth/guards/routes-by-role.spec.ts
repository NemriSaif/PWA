import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ChantierController } from '../../chantier/chantier.controller';
import { ChantierService } from '../../chantier/chantier.service';
import { DailyAssignmentController } from '../../daily-assignment/daily-assignment.controller';
import { DailyAssignmentService } from '../../daily-assignment/daily-assignment.service';
import { OrderController } from '../../order/order.controller';
import { OrderService } from '../../order/order.service';
import { PersonnelController } from '../../personnel/personnel.controller';
import { PersonnelService } from '../../personnel/personnel.service';
import { StockController } from '../../stock/stock.controller';
import { StockService } from '../../stock/stock.service';
import { UserRole } from '../../user/schemas/user.schema';
import { VehiculeController } from '../../vehicule/vehicule.controller';
import { VehiculeService } from '../../vehicule/vehicule.service';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('Routes by role', () => {
  const managerPaths = [
    '/chantier',
    '/daily-assignment',
    '/personnel',
    '/vehicule',
  ];
  const tradePaths = ['/stock', '/stock/item-1', '/order', '/order/order-1'];
  const services = [
    ChantierService,
    DailyAssignmentService,
    OrderService,
    PersonnelService,
    StockService,
    VehiculeService,
  ];
  const signInAsRoleHeader = {
    canActivate: (context: ExecutionContext) => {
      const incoming = context.switchToHttp().getRequest();
      incoming.user = { role: incoming.headers.role };
      return true;
    },
  };
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [
        ChantierController,
        DailyAssignmentController,
        OrderController,
        PersonnelController,
        StockController,
        VehiculeController,
      ],
      providers: services.map((provide) => ({
        provide,
        useValue: {
          findAll: () => [],
          findByPersonnelUserId: () => [],
          findOne: () => ({}),
        },
      })),
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(signInAsRoleHeader)
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  const statusFor = async (role: UserRole, path: string) => {
    const response = await request(app.getHttpServer())
      .get(path)
      .set('role', role);
    return response.status;
  };

  describe.each(managerPaths)('%s', (path) => {
    it('opens for a manager', async () => {
      expect(await statusFor(UserRole.MANAGER, path)).toBe(200);
    });

    it.each([UserRole.FOURNISSEUR, UserRole.PERSONNEL])(
      'refuses the %s role with 403',
      async (role) => {
        expect(await statusFor(role, path)).toBe(403);
      },
    );
  });

  describe.each(tradePaths)('%s', (path) => {
    it.each([UserRole.MANAGER, UserRole.FOURNISSEUR])(
      'opens for the %s role',
      async (role) => {
        expect(await statusFor(role, path)).toBe(200);
      },
    );

    it('refuses a worker with 403', async () => {
      expect(await statusFor(UserRole.PERSONNEL, path)).toBe(403);
    });
  });

  it('keeps my assignments open for a worker', async () => {
    const path = '/daily-assignment/my-assignments';

    expect(await statusFor(UserRole.PERSONNEL, path)).toBe(200);
  });
});
