import * as path from 'path';
import * as fs from 'fs/promises';
import { TemplateEngine } from '@tkhagents/template-engine';
import { GitHelper } from '@tkhagents/git-helper';
import { DOMAIN_STRUCTURE } from '@tkhagents/conventions';
import { DomainConfig, GenerateResult, GeneratedFiles } from './types';

export class DomainGenerator {
  private templateEngine: TemplateEngine;
  private gitHelper: GitHelper;
  private templatesDir: string;

  constructor(templatesDir: string, projectDir?: string) {
    this.templatesDir = path.join(templatesDir, 'nestjs/domain');
    this.templateEngine = new TemplateEngine({
      templatesDir: this.templatesDir,
    });
    this.gitHelper = new GitHelper({ cwd: projectDir });
  }

  async generate(config: DomainConfig): Promise<GenerateResult> {
    console.log(`\nGenerating ${config.name} domain...\n`);

    // Validate configuration
    this.validateConfig(config);

    // Determine output directory
    const outputDir =
      config.outputDir || path.join(process.cwd(), 'backend/src/domains', config.name);

    // Create directories
    await this.createDirectories(outputDir);

    // Generate files
    const files = await this.generateFiles(config, outputDir);

    // Write files to disk
    const filesWritten = await this.writeFiles(files);

    // Create branch if requested
    let branchCreated: string | undefined;
    if (config.createBranch) {
      branchCreated = await this.gitHelper.createFeatureBranch(`feat/${config.name}-domain`);
    }

    console.log(`\n✓ Generated ${filesWritten.length} files`);
    filesWritten.forEach((file) => {
      console.log(`  ✓ ${path.relative(process.cwd(), file)}`);
    });

    if (branchCreated) {
      console.log(`\n✓ Created branch: ${branchCreated}`);
    }

    return {
      files,
      filesWritten,
      branchCreated,
    };
  }

  private validateConfig(config: DomainConfig): void {
    if (!config.name) {
      throw new Error('Domain name is required');
    }

    if (!config.entity) {
      throw new Error('Entity name is required');
    }

    if (!config.fields || config.fields.length === 0) {
      throw new Error('At least one field is required');
    }

    // Validate field definitions
    for (const field of config.fields) {
      if (!field.name || !field.type) {
        throw new Error('Field must have name and type');
      }
    }
  }

  private async createDirectories(outputDir: string): Promise<void> {
    await fs.mkdir(path.join(outputDir, 'dto'), { recursive: true });
    if (!await this.directoryExists(path.join(outputDir, '__tests__'))) {
      await fs.mkdir(path.join(outputDir, '__tests__'), { recursive: true });
    }
  }

  private async directoryExists(dir: string): Promise<boolean> {
    try {
      const stats = await fs.stat(dir);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  private async generateFiles(config: DomainConfig, outputDir: string): Promise<GeneratedFiles> {
    const context = {
      name: config.name,
      entity: config.entity,
      project: config.project || 'App',
      fields: config.fields,
      hasOptional: config.fields.some((f) => f.optional),
    };

    const controller = await this.templateEngine.renderAndFormat('controller.ts.hbs', context);
    const service = await this.templateEngine.renderAndFormat('service.ts.hbs', context);
    const repository = await this.templateEngine.renderAndFormat('repository.ts.hbs', context);
    const module = await this.templateEngine.renderAndFormat('module.ts.hbs', context);
    const types = await this.templateEngine.renderAndFormat('types.ts.hbs', context);
    const createDto = await this.templateEngine.renderAndFormat('dto/create.dto.ts.hbs', context);
    const updateDto = await this.templateEngine.renderAndFormat('dto/update.dto.ts.hbs', context);

    return {
      controller,
      service,
      repository,
      module,
      types,
      createDto,
      updateDto,
    };
  }

  private async writeFiles(files: GeneratedFiles): Promise<string[]> {
    const filesWritten: string[] = [];
    const outputDir = this.getCurrentOutputDir();

    const fileMap: Record<string, string> = {
      controller: `${this.kebabCase(this.currentConfig.name)}.controller.ts`,
      service: `${this.kebabCase(this.currentConfig.name)}.service.ts`,
      repository: `${this.kebabCase(this.currentConfig.name)}.repository.ts`,
      module: `${this.kebabCase(this.currentConfig.name)}.module.ts`,
      types: `${this.kebabCase(this.currentConfig.name)}.types.ts`,
      createDto: `dto/create-${this.kebabCase(this.currentConfig.entity)}.dto.ts`,
      updateDto: `dto/update-${this.kebabCase(this.currentConfig.entity)}.dto.ts`,
    };

    for (const [key, filename] of Object.entries(fileMap)) {
      const content = files[key as keyof GeneratedFiles];
      if (content) {
        const filePath = path.join(outputDir, filename);
        await fs.writeFile(filePath, content, 'utf-8');
        filesWritten.push(filePath);
      }
    }

    return filesWritten;
  }

  private currentConfig!: DomainConfig;
  private currentOutputDir!: string;

  private getCurrentOutputDir(): string {
    return this.currentOutputDir;
  }

  private kebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();
  }

  async printNextSteps(config: DomainConfig): Promise<void> {
    console.log('\nNext steps:');
    console.log(`  1. Import ${this.pascalCase(config.name)}Module in AppModule`);
    console.log(`  2. Customize the service logic in ${config.name}.service.ts`);
    console.log(`  3. Run: npm test -- ${config.name}`);
    console.log(`  4. Deploy: npm run cdk:deploy\n`);
  }

  private pascalCase(str: string): string {
    return str
      .replace(/(\w)(\w*)/g, (_, first, rest) => first.toUpperCase() + rest.toLowerCase())
      .replace(/[-_\s]/g, '');
  }

  // Store config for internal use
  async generateWithContext(config: DomainConfig): Promise<GenerateResult> {
    this.currentConfig = config;
    this.currentOutputDir =
      config.outputDir || path.join(process.cwd(), 'backend/src/domains', config.name);

    const result = await this.generate(config);
    await this.printNextSteps(config);

    return result;
  }
}

export * from './types';
export default DomainGenerator;
