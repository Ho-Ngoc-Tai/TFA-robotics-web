import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private readonly tokenModel: Model<RefreshTokenDocument>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private toAuthUser(user: UserDocument) {
    return {
      id: user._id.toString(),
      phone: user.phone,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId ? user.branchId.toString() : null,
    };
  }

  private async issueTokens(user: UserDocument) {
    const authUser = this.toAuthUser(user);
    const payload = {
      sub: authUser.id,
      phone: authUser.phone,
      fullName: authUser.fullName,
      role: authUser.role,
      branchId: authUser.branchId,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET', 'change_me_access_secret_min_32_chars_local'),
      expiresIn: '15m',
    });

    const refreshToken = await this.jwtService.signAsync(
      { sub: authUser.id, jti: crypto.randomUUID() },
      {
        secret: this.config.get<string>('JWT_REFRESH_SECRET', 'change_me_refresh_secret_min_32_chars_local'),
        expiresIn: '14d',
      },
    );

    await this.tokenModel.create({
      userId: new Types.ObjectId(authUser.id),
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });

    return { user: authUser, accessToken, refreshToken };
  }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({ phone: dto.phone.trim() }).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không đúng');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không đúng');
    }

    return this.issueTokens(user);
  }

  async refresh(rawRefreshToken: string | undefined) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Không tìm thấy refresh token');
    }

    try {
      await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET', 'change_me_refresh_secret_min_32_chars_local'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const stored = await this.tokenModel.findOne({ tokenHash }).exec();
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }

    const user = await this.userModel.findById(stored.userId).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tài khoản đã bị khóa');
    }

    stored.revokedAt = new Date();
    await stored.save();

    return this.issueTokens(user);
  }

  async logout(rawRefreshToken: string | undefined) {
    if (!rawRefreshToken) return;
    await this.tokenModel.updateMany(
      { tokenHash: this.hashToken(rawRefreshToken), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
}
