import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { PersonnelService } from './personnel.service';
import { Personnel } from './schemas/personnel.schema';
import { Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../auth/auth.service';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { User, UserRole } from '../user/schemas/user.schema';

describe('PersonnelService', () => {
  let service: PersonnelService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonnelService,
        { provide: getModelToken(Personnel.name), useValue: {} },
      ],
    }).compile();

    service = module.get<PersonnelService>(PersonnelService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('Worker sign-in', () => {
  const worker = {
    _id: new Types.ObjectId(),
    name: 'Ali',
    phone: '20000000',
    cin: '01234567',
  };
  const account = { _id: new Types.ObjectId(), role: UserRole.PERSONNEL };
  const jwtService = new JwtService({ secret: 'test-secret' });
  const userModel = {
    findOne: async () => null,
    findById: () => ({ select: async () => account }),
  };
  const personnelModel = {
    findOne: async () => worker,
    findById: async () => worker,
  };
  let authService: AuthService;
  let strategy: JwtStrategy;

  const signIn = () =>
    authService.login({ email: worker.phone, password: worker.cin });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        JwtStrategy,
        { provide: JwtService, useValue: jwtService },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Personnel.name), useValue: personnelModel },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  it('gives the token the personnel role', async () => {
    const { access_token } = await signIn();

    expect(jwtService.verify(access_token).role).toBe(UserRole.PERSONNEL);
  });

  it('gives the signed-in user the personnel role', async () => {
    const { user } = await signIn();

    expect(user.role).toBe(UserRole.PERSONNEL);
  });

  it('accepts a worker token as a personnel user', async () => {
    const user = await strategy.validate({ personnelId: worker._id });

    expect(user.role).toBe(UserRole.PERSONNEL);
  });

  it('looks up a registered user with the personnel role in users', async () => {
    const user = await strategy.validate({
      sub: account._id,
      role: UserRole.PERSONNEL,
    });

    expect(user).toBe(account);
  });
});
