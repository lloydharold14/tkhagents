export * from './nestjs-patterns';
export * from './dynamodb-patterns';
export * from './platform-integration';

export interface ProjectConventions {
  backend?: {
    framework: 'nestjs' | 'express' | 'fastify';
    domainPattern: 'ddd' | 'layered' | 'clean-architecture';
    database: 'dynamodb-single-table' | 'dynamodb-multi-table' | 'postgres' | 'mongodb';
    auth: string;
  };
  frontend?: {
    framework: 'nextjs' | 'react' | 'vue';
    router: 'app-router' | 'pages-router';
    ui: 'shadcn' | 'chakra' | 'mui';
  };
  infrastructure?: {
    iac: 'aws-cdk' | 'terraform' | 'pulumi';
    region: string;
  };
}

export const DEFAULT_CONVENTIONS: ProjectConventions = {
  backend: {
    framework: 'nestjs',
    domainPattern: 'ddd',
    database: 'dynamodb-single-table',
    auth: '@tkhtechinc/nest-auth',
  },
  frontend: {
    framework: 'nextjs',
    router: 'app-router',
    ui: 'shadcn',
  },
  infrastructure: {
    iac: 'aws-cdk',
    region: 'ca-central-1',
  },
};
