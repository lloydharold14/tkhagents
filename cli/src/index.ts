#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { generateDomainCommand } from './commands/generate-domain';
import { generateTemplateCommand } from './commands/generate-template';
import { deployCommand } from './commands/deploy';
import { version } from '../package.json';

const program = new Command();

program
  .name('tkh')
  .description('TKH Agents - Automated code generation and workflow orchestration')
  .version(version);

// Generate commands
const generate = program.command('generate').description('Generate code scaffolding');

generate
  .command('domain')
  .argument('<name>', 'Domain name (e.g., notifications)')
  .description('Generate NestJS domain module with controller, service, repository, and DTOs')
  .option('--entity <name>', 'Entity name (defaults to domain name)')
  .option('--no-tests', 'Skip test file generation')
  .option('--no-branch', 'Skip Git branch creation')
  .option('--output <dir>', 'Output directory (defaults to backend/src/domains/<name>)')
  .option('--dry-run', 'Preview changes without writing files')
  .action(generateDomainCommand);

generate
  .command('template')
  .description('Generate celebration template for ZuriCards')
  .option('--project <name>', 'Project name (defaults to zuricards)', 'zuricards')
  .action(generateTemplateCommand);

// Deploy command
program
  .command('deploy')
  .argument('<stage>', 'Deployment stage (dev, staging, prod)')
  .description('Full-stack deployment orchestrator')
  .option('--skip-tests', 'Skip running tests')
  .option('--skip-verify', 'Skip post-deployment verification')
  .option('--require-approval', 'Require manual approval before deployment')
  .action(deployCommand);

// i18n commands (placeholder)
const i18n = program.command('i18n').description('Internationalization management');

i18n
  .command('check')
  .description('Find missing translations')
  .action(() => {
    console.log(chalk.yellow('⚠ i18n check command coming soon...'));
  });

i18n
  .command('sync')
  .description('Synchronize language files')
  .action(() => {
    console.log(chalk.yellow('⚠ i18n sync command coming soon...'));
  });

// Sync commands (placeholder)
const sync = program.command('sync').description('Synchronization tools');

sync
  .command('api-client')
  .description('Generate frontend API client from backend')
  .action(() => {
    console.log(chalk.yellow('⚠ API client sync command coming soon...'));
  });

// Update commands (placeholder)
const update = program.command('update').description('Update and maintenance tools');

update
  .command('deps')
  .description('Coordinated dependency updates')
  .option('--scope <scope>', 'Update specific scope (e.g., aws-sdk)')
  .action(() => {
    console.log(chalk.yellow('⚠ Dependency updater coming soon...'));
  });

// Parse command line
program.parse();
