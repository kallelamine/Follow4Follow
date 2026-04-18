import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserDocument } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string, referralCode?: string) {
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const user = await this.users.createLocal(email, password, referralCode);
    return this.issueTokens(user);
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user || !(await this.users.validatePassword(user, password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueTokens(user);
  }

  issueTokens(user: UserDocument) {
    const payload = { sub: user._id.toString(), email: user.email, role: user.role };
    return {
      access_token: this.jwt.sign(payload),
      user: {
        id: user._id.toString(),
        email: user.email,
        credits: user.credits,
        level: user.level,
        streakDays: user.streakDays,
      },
    };
  }

  async loginGoogleProfile(profile: { id: string; emails?: { value: string }[]; displayName?: string }) {
    const email = profile.emails?.[0]?.value;
    if (!email) {
      throw new UnauthorizedException('Google account has no email');
    }
    let user = await this.users.findByGoogleId(profile.id);
    if (!user) {
      const byEmail = await this.users.findByEmail(email);
      if (byEmail) {
        throw new ConflictException('Email already used with password login');
      }
      user = await this.users.createGoogleProfile(email, profile.id);
    }
    return this.issueTokens(user);
  }
}
