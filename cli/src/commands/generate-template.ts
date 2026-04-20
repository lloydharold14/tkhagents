import chalk from 'chalk';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';

interface GenerateTemplateOptions {
  project?: string;
}

export async function generateTemplateCommand(options: GenerateTemplateOptions) {
  console.log(chalk.bold.cyan('\n🎨 TKH Template Generator\n'));

  // Determine project directory
  const projectName = options.project || 'zuricards';
  const projectDir = path.resolve(process.cwd(), '../', projectName);

  // Check if project exists
  try {
    await fs.access(projectDir);
  } catch {
    console.error(chalk.red(`❌ Project "${projectName}" not found at ${projectDir}`));
    console.log(chalk.gray('\nTip: Run from your projects directory or specify --project'));
    process.exit(1);
  }

  // Check if frontend directory exists
  const frontendDir = path.join(projectDir, 'frontend');
  try {
    await fs.access(frontendDir);
  } catch {
    console.error(chalk.red(`❌ Frontend directory not found at ${frontendDir}`));
    console.log(chalk.gray('\nMake sure you\'re in a ZuriCards-like project with a frontend/ directory'));
    process.exit(1);
  }

  // Check if generate-template script exists
  const scriptPath = path.join(frontendDir, 'scripts', 'generate-template.mjs');
  try {
    await fs.access(scriptPath);
  } catch {
    console.error(chalk.red(`❌ Template generator script not found at ${scriptPath}`));
    console.log(chalk.gray('\nMake sure the generator script is installed in frontend/scripts/'));
    process.exit(1);
  }

  console.log(chalk.gray(`Project: ${projectName}`));
  console.log(chalk.gray(`Directory: ${frontendDir}\n`));

  // Run the generate-template script
  return new Promise<void>((resolve, reject) => {
    const child = spawn('node', [scriptPath], {
      cwd: frontendDir,
      stdio: 'inherit',
    });

    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Template generation failed with exit code ${code}`));
      }
    });

    child.on('error', (error) => {
      console.error(chalk.red('\n❌ Failed to run template generator:'), error);
      reject(error);
    });
  });
}
