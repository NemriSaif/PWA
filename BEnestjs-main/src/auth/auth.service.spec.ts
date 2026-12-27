import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as nodemailer from 'nodemailer';
import { Personnel } from '../personnel/schemas/personnel.schema';
import { User } from '../user/schemas/user.schema';
import { AuthService } from './auth.service';

jest.mock('nodemailer');

describe('AuthService password reset', () => {
  const email = 'mona@example.com';
  let account: Record<string, unknown>;
  let sentMail: string;
  let service: AuthService;

  const userModel = {
    findOne: (filter: Record<string, unknown>) => {
      const field = 'email' in filter ? 'email' : 'resetPasswordToken';
      const found = account[field] === filter[field] ? account : null;
      return Object.assign(Promise.resolve(found), {
        select: () => Promise.resolve(found),
      });
    },
  };

  beforeEach(async () => {
    account = { email, save: () => Promise.resolve() };
    jest.mocked(nodemailer.createTransport).mockReturnValue({
      sendMail: ({ html }: { html: string }) => {
        sentMail = html;
      },
    } as never);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Personnel.name), useValue: {} },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    await service.forgotPassword({ email });
  });

  const emailedToken = () => /token=(\w+)/.exec(sentMail)![1];

  it('stores something else than the emailed token', () => {
    expect(account.resetPasswordToken).not.toBe(emailedToken());
  });

  it('accepts the emailed token', async () => {
    const reset = service.resetPassword({
      token: emailedToken(),
      newPassword: 'secret2',
    });

    await expect(reset).resolves.toBeDefined();
  });

  it('refuses the stored value as a token with 400', async () => {
    const reset = service.resetPassword({
      token: String(account.resetPasswordToken),
      newPassword: 'secret2',
    });

    await expect(reset).rejects.toMatchObject({ status: 400 });
  });
});
