import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto } from './dto/login.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    login(loginDto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresInMinutes: number;
        user: {
            id: string;
            username: string;
            role: import("../entities/user.entity").UserRole;
        };
    }>;
    refresh(req: any, body: RefreshTokenDto): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresInMinutes: number;
    }>;
    getProfile(req: any): Promise<any>;
    logout(req: any): Promise<{
        message: string;
    }>;
}
