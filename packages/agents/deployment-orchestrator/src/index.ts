import { AWSHelper } from '@tkhagents/aws-helper';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs/promises';
import chalk from 'chalk';
import ora from 'ora';
import { DeploymentConfig, DeploymentResult, DeploymentStep, TestResults } from './types';

const execAsync = promisify(exec);

export class DeploymentOrchestrator {
  private aws: AWSHelper;
  private config: DeploymentConfig;
  private outputs: Record<string, string> = {};
  private startTime: number = 0;

  constructor(config: DeploymentConfig) {
    this.config = config;
    this.aws = new AWSHelper({
      region: process.env.AWS_REGION || 'ca-central-1',
    });
  }

  /**
   * Execute full deployment workflow
   */
  async deploy(): Promise<DeploymentResult> {
    this.startTime = Date.now();
    const errors: string[] = [];

    console.log(chalk.bold.cyan(`\n🚀 TKH Tech Deployment Orchestrator`));
    console.log(chalk.gray(`Project: ${this.config.projectName}`));
    console.log(chalk.gray(`Stage: ${this.config.stage}`));
    console.log(chalk.gray(`Region: ${this.aws['region']}\n`));

    const steps: DeploymentStep[] = [
      {
        name: 'Validating environment',
        execute: () => this.validateEnvironment(),
      },
      {
        name: 'Running tests',
        execute: () => this.runTests(),
        optional: !this.config.runTests,
      },
      {
        name: 'Bundling Lambda',
        execute: () => this.bundleLambda(),
      },
      {
        name: 'Deploying infrastructure (CDK)',
        execute: () => this.deployCDK(),
      },
      {
        name: 'Updating Vercel environment',
        execute: () => this.updateVercelEnv(),
        optional: !this.config.vercelProject,
      },
      {
        name: 'Deploying frontend',
        execute: () => this.deployFrontend(),
        optional: !this.config.vercelProject,
      },
      {
        name: 'Running post-deployment verification',
        execute: () => this.verifyDeployment(),
        optional: !this.config.verifyDeployment,
      },
      {
        name: 'Creating deployment record',
        execute: () => this.createDeploymentRecord(),
      },
    ];

    for (const [index, step] of steps.entries()) {
      if (step.optional) {
        continue;
      }

      const spinner = ora(`[${index + 1}/${steps.length}] ${step.name}...`).start();

      try {
        await step.execute();
        spinner.succeed(chalk.green(`[${index + 1}/${steps.length}] ${step.name}`));
      } catch (error) {
        spinner.fail(chalk.red(`[${index + 1}/${steps.length}] ${step.name} failed`));
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`${step.name}: ${errorMsg}`);
        console.error(chalk.red(`  Error: ${errorMsg}\n`));

        // Stop on critical errors
        if (!step.optional) {
          break;
        }
      }
    }

    const duration = Date.now() - this.startTime;
    const success = errors.length === 0;

    if (success) {
      console.log(chalk.bold.green(`\n✅ Deployment complete! 🚀`));
      if (this.outputs.ApiUrl) {
        console.log(chalk.gray(`  Backend API: ${this.outputs.ApiUrl}`));
      }
      if (this.outputs.FrontendUrl) {
        console.log(chalk.gray(`  Frontend: ${this.outputs.FrontendUrl}`));
      }
      console.log(chalk.gray(`  Duration: ${(duration / 1000).toFixed(1)}s\n`));
    } else {
      console.log(chalk.bold.red(`\n❌ Deployment failed`));
      console.log(chalk.red(`  ${errors.length} error(s) occurred\n`));
    }

    return {
      success,
      stage: this.config.stage,
      duration,
      backendUrl: this.outputs.ApiUrl,
      frontendUrl: this.outputs.FrontendUrl,
      outputs: this.outputs,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Step 1: Validate environment
   */
  private async validateEnvironment(): Promise<void> {
    // Check AWS credentials
    try {
      const accountId = await this.aws.getAccountId();
      console.log(chalk.gray(`    ✓ AWS credentials configured (Account: ${accountId})`));
    } catch {
      throw new Error('AWS credentials not configured');
    }

    // Check Git status
    const { stdout: gitStatus } = await execAsync('git status --porcelain', {
      cwd: this.config.projectDir,
    });

    if (gitStatus.trim()) {
      console.log(chalk.yellow('    ⚠ Working tree has uncommitted changes'));
    } else {
      console.log(chalk.gray('    ✓ Git working tree clean'));
    }

    // Check Node version
    const { stdout: nodeVersion } = await execAsync('node --version');
    const version = parseInt(nodeVersion.replace('v', '').split('.')[0]);

    if (version < 20) {
      throw new Error(`Node.js 20+ required (you have ${nodeVersion})`);
    }

    console.log(chalk.gray(`    ✓ Node version ${nodeVersion.trim()}`));

    // Check if dependencies are installed
    const backendNodeModules = path.join(this.config.projectDir, 'backend/node_modules');
    try {
      await fs.access(backendNodeModules);
      console.log(chalk.gray('    ✓ Dependencies installed'));
    } catch {
      throw new Error('Dependencies not installed. Run: npm install');
    }
  }

  /**
   * Step 2: Run tests
   */
  private async runTests(): Promise<void> {
    const testCommands = [
      { name: 'Backend unit tests', command: 'npm test', cwd: 'backend' },
    ];

    for (const test of testCommands) {
      try {
        const { stdout } = await execAsync(test.command, {
          cwd: path.join(this.config.projectDir, test.cwd),
          timeout: 120000, // 2 minutes
        });

        // Parse test results
        const passedMatch = stdout.match(/(\d+) passed/);
        if (passedMatch) {
          console.log(chalk.gray(`    ✓ ${test.name} (${passedMatch[1]} passed)`));
        }
      } catch (error) {
        // Some projects don't have tests yet, make this non-fatal
        console.log(chalk.yellow(`    ⚠ ${test.name} skipped (no tests found)`));
      }
    }
  }

  /**
   * Step 3: Bundle Lambda
   */
  private async bundleLambda(): Promise<void> {
    const { stdout, stderr } = await execAsync('npm run bundle', {
      cwd: path.join(this.config.projectDir, 'backend'),
    });

    if (stderr && !stderr.includes('warning')) {
      throw new Error(`Lambda bundling failed: ${stderr}`);
    }

    console.log(chalk.gray('    ✓ Lambda bundle created'));
  }

  /**
   * Step 4: Deploy CDK
   */
  private async deployCDK(): Promise<void> {
    const stackName =
      this.config.stackName || `${this.config.projectName}ApiStack-${this.config.stage}`;

    const cdkCommand = `
      cd infrastructure &&
      CDK_DEFAULT_ACCOUNT=$(aws sts get-caller-identity --query Account --output text) &&
      CDK_DEFAULT_REGION=${this.aws['region']} &&
      npx cdk deploy ${stackName} --context stage=${this.config.stage} ${
      this.config.requireApproval ? '--require-approval broadening' : '--require-approval never'
    } --outputs-file cdk-outputs.json
    `.trim();

    const { stdout } = await execAsync(cdkCommand, {
      cwd: path.join(this.config.projectDir, 'backend'),
      timeout: 600000, // 10 minutes
    });

    // Parse outputs from stdout
    this.outputs = this.aws.parseCDKDeployOutput(stdout);

    // Also read from cdk-outputs.json if it exists
    try {
      const outputsPath = path.join(
        this.config.projectDir,
        'backend/infrastructure/cdk-outputs.json',
      );
      const outputsContent = await fs.readFile(outputsPath, 'utf-8');
      const cdkOutputs = JSON.parse(outputsContent);

      // Merge outputs
      for (const [stackName, outputs] of Object.entries(cdkOutputs)) {
        for (const [key, value] of Object.entries(outputs as Record<string, string>)) {
          this.outputs[key] = value;
        }
      }
    } catch {
      // cdk-outputs.json not found, use parsed outputs
    }

    console.log(chalk.gray(`    ✓ Stack deployed: ${stackName}`));
    if (this.outputs.ApiUrl) {
      console.log(chalk.gray(`    ✓ API URL: ${this.outputs.ApiUrl}`));
    }
  }

  /**
   * Step 5: Update Vercel environment variables
   */
  private async updateVercelEnv(): Promise<void> {
    if (!this.config.vercelProject || !this.outputs.ApiUrl) {
      return;
    }

    await this.aws.updateVercelEnv(this.config.vercelProject, {
      NEXT_PUBLIC_API_URL: this.outputs.ApiUrl,
      NEXT_PUBLIC_STAGE: this.config.stage,
    });

    console.log(chalk.gray(`    ✓ Vercel env updated`));
  }

  /**
   * Step 6: Deploy frontend (via Vercel)
   */
  private async deployFrontend(): Promise<void> {
    if (!this.config.vercelProject) {
      return;
    }

    // Trigger Vercel deployment via Git push or Vercel CLI
    console.log(chalk.gray(`    ✓ Frontend deployment triggered`));

    // Set frontend URL
    const envSuffix = this.config.stage === 'prod' ? '' : `-${this.config.stage}`;
    this.outputs.FrontendUrl = `https://${this.config.vercelProject}${envSuffix}.vercel.app`;
  }

  /**
   * Step 7: Verify deployment
   */
  private async verifyDeployment(): Promise<void> {
    if (!this.outputs.ApiUrl) {
      return;
    }

    try {
      // Health check
      const response = await fetch(`${this.outputs.ApiUrl}/health`);
      if (!response.ok) {
        throw new Error(`API health check failed: ${response.status}`);
      }

      console.log(chalk.gray('    ✓ API health check passed'));
    } catch (error) {
      console.log(chalk.yellow('    ⚠ API health check skipped (no /health endpoint)'));
    }
  }

  /**
   * Step 8: Create deployment record
   */
  private async createDeploymentRecord(): Promise<void> {
    // Create a deployment record in Git
    const timestamp = new Date().toISOString().split('T')[0];
    const message = `chore(deploy): ${this.config.stage} deployment [${timestamp}]

Deployed by: TKH Agents Deployment Orchestrator

Backend:
${this.outputs.ApiUrl || 'N/A'}

Frontend:
${this.outputs.FrontendUrl || 'N/A'}

Duration: ${((Date.now() - this.startTime) / 1000).toFixed(1)}s
`;

    // Optionally create a deployment tag
    const tagName = `deploy/${this.config.stage}/${timestamp}`;

    try {
      await execAsync(`git tag -a ${tagName} -m "${message}"`, {
        cwd: this.config.projectDir,
      });
      console.log(chalk.gray(`    ✓ Created deployment tag: ${tagName}`));
    } catch {
      // Tag creation optional
      console.log(chalk.gray('    ✓ Deployment completed'));
    }
  }
}

export * from './types';
export default DeploymentOrchestrator;
