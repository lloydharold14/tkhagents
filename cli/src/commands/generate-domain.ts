import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import * as path from 'path';
import { DomainGenerator, FieldDefinition } from '@tkhagents/domain-generator';

interface GenerateDomainOptions {
  entity?: string;
  tests?: boolean;
  branch?: boolean;
  output?: string;
  dryRun?: boolean;
}

export async function generateDomainCommand(
  name: string,
  options: GenerateDomainOptions,
): Promise<void> {
  console.log(chalk.bold.cyan('\n🚀 TKH Domain Generator\n'));

  try {
    // Interactive prompts
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'entity',
        message: 'Entity name:',
        default: options.entity || capitalize(name),
        validate: (input: string) => (input ? true : 'Entity name is required'),
      },
      {
        type: 'input',
        name: 'project',
        message: 'Project name (for DynamoDB table):',
        default: 'App',
      },
      {
        type: 'confirm',
        name: 'addFields',
        message: 'Add custom fields?',
        default: true,
      },
    ]);

    // Field configuration
    const fields: FieldDefinition[] = [];

    if (answers.addFields) {
      let addMore = true;

      while (addMore) {
        const fieldAnswers = await inquirer.prompt([
          {
            type: 'input',
            name: 'name',
            message: 'Field name:',
            validate: (input: string) => (input ? true : 'Field name is required'),
          },
          {
            type: 'list',
            name: 'type',
            message: 'Field type:',
            choices: ['string', 'number', 'boolean', 'Date', 'string[]'],
            default: 'string',
          },
          {
            type: 'confirm',
            name: 'optional',
            message: 'Optional field?',
            default: false,
          },
          {
            type: 'number',
            name: 'maxLength',
            message: 'Max length (for strings):',
            when: (ans: { type: string }) => ans.type === 'string',
          },
          {
            type: 'confirm',
            name: 'isEmail',
            message: 'Validate as email?',
            when: (ans: { type: string }) => ans.type === 'string',
            default: false,
          },
          {
            type: 'input',
            name: 'example',
            message: 'Example value (for Swagger docs):',
          },
        ]);

        fields.push(fieldAnswers as FieldDefinition);

        const continuePrompt = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'addMore',
            message: 'Add another field?',
            default: false,
          },
        ]);

        addMore = continuePrompt.addMore;
      }
    } else {
      // Default fields
      fields.push(
        {
          name: 'name',
          type: 'string',
          maxLength: 100,
          example: 'Example Name',
        },
        {
          name: 'description',
          type: 'string',
          optional: true,
          maxLength: 500,
        },
      );
    }

    // Generation options
    const generationOptions = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'includeTests',
        message: 'Generate test files?',
        default: options.tests !== false,
      },
      {
        type: 'confirm',
        name: 'createBranch',
        message: 'Create Git feature branch?',
        default: options.branch !== false,
      },
    ]);

    // Preview configuration
    console.log(chalk.bold('\n📋 Configuration:'));
    console.log(chalk.gray('  Domain:'), chalk.white(name));
    console.log(chalk.gray('  Entity:'), chalk.white(answers.entity));
    console.log(chalk.gray('  Project:'), chalk.white(answers.project));
    console.log(chalk.gray('  Fields:'), chalk.white(fields.length));
    console.log(chalk.gray('  Tests:'), generationOptions.includeTests ? chalk.green('✓') : chalk.red('✗'));
    console.log(chalk.gray('  Branch:'), generationOptions.createBranch ? chalk.green('✓') : chalk.red('✗'));

    if (options.dryRun) {
      console.log(chalk.yellow('\n⚠ Dry run mode - no files will be written\n'));
      return;
    }

    // Confirm
    const confirmPrompt = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'proceed',
        message: 'Generate domain files?',
        default: true,
      },
    ]);

    if (!confirmPrompt.proceed) {
      console.log(chalk.yellow('Cancelled'));
      return;
    }

    // Generate domain
    const spinner = ora('Generating domain files...').start();

    const templatesDir = path.join(__dirname, '../../../templates');
    const generator = new DomainGenerator(templatesDir);

    const result = await generator.generateWithContext({
      name,
      entity: answers.entity,
      project: answers.project,
      fields,
      includeTests: generationOptions.includeTests,
      createBranch: generationOptions.createBranch,
      outputDir: options.output,
    });

    spinner.succeed(chalk.green('Domain generated successfully!'));

    // Summary
    console.log(chalk.bold('\n✨ Generated Files:'));
    result.filesWritten.forEach((file) => {
      console.log(chalk.gray('  ✓'), chalk.white(path.relative(process.cwd(), file)));
    });

    if (result.branchCreated) {
      console.log(chalk.bold('\n🌿 Git Branch:'));
      console.log(chalk.gray('  Created:'), chalk.cyan(result.branchCreated));
    }

    console.log(chalk.bold.green('\n🎉 Done!\n'));
  } catch (error) {
    console.error(chalk.red('\n❌ Error:'), error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
