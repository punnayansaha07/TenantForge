import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { SupabaseService } from './supabase.service';

@Injectable()
export class TenantMonitoringMiddleware implements NestMiddleware {
    private readonly logger = new Logger(TenantMonitoringMiddleware.name);

    constructor(private readonly supabaseService: SupabaseService) { }

    use(req: Request, res: Response, next: NextFunction) {
        const start = Date.now();
        const { originalUrl, method, ip } = req;
        const userAgent = req.get('user-agent') || '';

        // Capture response
        res.on('finish', async () => {
            const duration = Date.now() - start;
            const statusCode = res.statusCode;

            // Extract context (e.g. productId if present in params)
            const productId = req.params.productId;
            const organizationId = req.params.organizationId; // If available

            // Log strictly errors or slow queries for now to avoid noise,
            // or log all modifying operations
            if (statusCode >= 400 || duration > 1000 || method !== 'GET') {
                this.logger.log(
                    `${method} ${originalUrl} ${statusCode} ${duration}ms - ${userAgent} ${ip}`
                );

                try {
                    // Log to DB asynchronously
                    const supabase = this.supabaseService.getServiceClient();
                    await supabase.from('tenant_monitoring_logs').insert({
                        product_id: productId || null,
                        // organization_id: organizationId || null, // Might not be easily available if not in path
                        operation: `${method} ${originalUrl}`,
                        resource: originalUrl.split('/')[1] || 'unknown',
                        status: statusCode >= 400 ? 'failure' : 'success',
                        duration_ms: duration,
                        metadata: {
                            ip,
                            userAgent,
                            statusCode,
                            method,
                        },
                    });
                } catch (err) {
                    this.logger.error(`Failed to log monitoring data: ${err.message}`);
                }
            }
        });

        next();
    }
}
