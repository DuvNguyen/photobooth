"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
let HealthController = class HealthController {
    dataSource;
    startTime = Date.now();
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async getHealth() {
        let dbStatus = 'disconnected';
        let dbLatencyMs = 0;
        try {
            if (this.dataSource && this.dataSource.isInitialized) {
                const start = Date.now();
                await this.dataSource.query('SELECT 1');
                dbLatencyMs = Date.now() - start;
                dbStatus = 'connected';
            }
        }
        catch {
            dbStatus = 'error';
        }
        const uptimeSeconds = Math.floor((Date.now() - this.startTime) / 1000);
        const isHealthy = dbStatus === 'connected';
        return {
            status: isHealthy ? 'ok' : 'degraded',
            timestamp: new Date().toISOString(),
            uptimeSeconds,
            database: {
                status: dbStatus,
                latencyMs: dbLatencyMs,
            },
            environment: process.env.NODE_ENV || 'development',
            version: '1.0.0',
        };
    }
};
exports.HealthController = HealthController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "getHealth", null);
exports.HealthController = HealthController = __decorate([
    (0, common_1.Controller)('health'),
    __param(0, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], HealthController);
//# sourceMappingURL=health.controller.js.map