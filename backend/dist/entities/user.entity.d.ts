export declare enum UserRole {
    ADMIN = "ADMIN",
    GUEST = "GUEST"
}
export declare class User {
    id: string;
    username: string;
    password: string;
    role: UserRole;
    refreshToken?: string | null;
    createdAt: Date;
    updatedAt: Date;
}
