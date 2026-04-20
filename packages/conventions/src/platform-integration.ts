export interface PlatformPackages {
  auth: string;
  dynamodb: string;
  errors: string;
  multiTenant: string;
  permissions: string;
  audit: string;
  ai: string;
  messaging: string;
}

export const PLATFORM_PACKAGES: PlatformPackages = {
  auth: '@tkhtechinc/nest-auth',
  dynamodb: '@tkhtechinc/nest-dynamodb',
  errors: '@tkhtechinc/domain-errors',
  multiTenant: '@tkhtechinc/nest-multi-tenant',
  permissions: '@tkhtechinc/nest-permissions',
  audit: '@tkhtechinc/nest-audit',
  ai: '@tkhtechinc/ai',
  messaging: '@tkhtechinc/nest-messaging',
};

export interface PackageUsage {
  package: string;
  imports: string[];
  usage: string;
}

export const PLATFORM_USAGE: Record<string, PackageUsage> = {
  auth: {
    package: '@tkhtechinc/nest-auth',
    imports: [
      "import { JwtAuthGuard } from '@tkhtechinc/nest-auth';",
      "import { CurrentUser } from '@tkhtechinc/nest-auth';",
    ],
    usage: '@UseGuards(JwtAuthGuard) in controllers, @CurrentUser() decorator',
  },
  errors: {
    package: '@tkhtechinc/domain-errors',
    imports: ["import { DomainError } from '@tkhtechinc/domain-errors';"],
    usage: 'throw DomainError.notFound(), DomainError.badRequest(), etc.',
  },
  dynamodb: {
    package: '@tkhtechinc/nest-dynamodb',
    imports: ["import { DynamoRepository } from '@tkhtechinc/nest-dynamodb';"],
    usage: 'Extend DynamoRepository<T> for base CRUD operations',
  },
};
