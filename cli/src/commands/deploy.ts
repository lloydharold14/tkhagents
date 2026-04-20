import chalk from 'chalk';
import inquirer from 'inquirer';
import * as path from 'path';
import { DeploymentOrchestrator } from '@tkhagents/deployment-orchestrator';
import type { DeploymentStage } from '@tkhagents/deployment-orchestrator';

interface DeployOptions {
  skipTests?: boolean;
  skipVerify?: boolean;
  requireApproval?: boolean;
}

export async function deployCommand(stage: string, options: DeployOptions): Promise<void> {
  console.log(chalk.bold.cyan('\n🚀 TKH Deployment Orchestrator\n'));

  // Validate stage
  if (!['dev', 'staging', 'prod'].includes(stage)) {
    console.error(chalk.red(`❌ Invalid stage: ${stage}`));
    console.log(chalk.gray('Valid stages: dev, staging, prod'));
    process.exit(1);
  }

  // Detect project
  const projectDir = process.cwd();
  const projectName = path.basename(projectDir);

  console.log(chalk.gray(`Project: ${projectName}`));
  console.log(chalk.gray(`Stage: ${stage}`));
  console.log(chalk.gray(`Directory: ${projectDir}\n`));

  // Confirm deployment (especially for prod)
  if (stage === 'prod' || options.requireApproval) {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: chalk.yellow(`⚠ Deploy to ${stage.toUpperCase()}?`),
        default: false,
      },
    ]);

    if (!confirm) {
      console.log(chalk.yellow('Deployment cancelled'));
      process.exit(0);
    }
  }

  // Ask for Vercel project (optional)
  const { hasVercel } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'hasVercel',
      message: 'Does this project have a Vercel frontend?',
      default: true,
    },
  ]);

  let vercelProject: string | undefined;
  if (hasVercel) {
    const answer = await inquirer.prompt([
      {
        type: 'input',
        name: 'vercelProject',
        message: 'Vercel project name:',
        default: projectName.toLowerCase(),
      },
    ]);
    vercelProject = answer.vercelProject;
  }

  // Create orchestrator
  const orchestrator = new DeploymentOrchestrator({
    stage: stage as DeploymentStage,
    projectName,
    projectDir,
    stackName: `${capitalize(projectName)}ApiStack-${stage}`,
    vercelProject,
    runTests: !options.skipTests,
    requireApproval: options.requireApproval || stage === 'prod',
    verifyDeployment: !options.skipVerify,
  });

  try {
    // Execute deployment
    const result = await orchestrator.deploy();

    if (!result.success) {
      console.error(chalk.red('\n❌ Deployment failed'));
      if (result.errors) {
        result.errors.forEach((error) => console.error(chalk.red(`  - ${error}`)));
      }
      process.exit(1);
    }

    // Success!
    console.log(chalk.bold.green('\n✅ Deployment successful! 🎉\n'));

    process.exit(0);
  } catch (error) {
    console.error(chalk.red('\n❌ Deployment failed:'));
    console.error(chalk.red(error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
