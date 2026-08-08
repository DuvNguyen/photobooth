import { DataSource } from 'typeorm';
export declare class HealthController {
    private readonly dataSource?;
    private readonly startTime;
    constructor(dataSource?: DataSource | undefined);
    getHealth(): Promise<{
        status: string;
        timestamp: string;
        uptimeSeconds: number;
        database: {
            status: string;
            latencyMs: number;
        };
        environment: string;
        version: string;
    }>;
}
