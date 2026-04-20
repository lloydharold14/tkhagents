export type DeploymentStage = 'dev' | 'staging' | 'prod';

export interface DeploymentConfig {
  stage: DeploymentStage;
  projectName: string;
  projectDir: string;
  stackName?: string;
  vercelProject?: string;
  runTests?: boolean;
  requireApproval?: boolean;
  verifyDeployment?: boolean;
}

export interface DeploymentStep {
  name: string;
  execute: () => Promise<void>;
  optional?: boolean;
}

export interface DeploymentResult {
  success: boolean;
  stage: DeploymentStage;
  duration: number;
  backendUrl?: string;
  frontendUrl?: string;
  outputs: Record<string, string>;
  errors?: string[];
}

export interface TestResults {
  passed: boolean;
  total: number;
  failed: number;
  duration: number;
}
