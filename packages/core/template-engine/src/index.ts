import Handlebars from 'handlebars';
import { format } from 'prettier';
import { pascalCase, camelCase, snakeCase, kebabCase } from 'change-case';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface TemplateEngineOptions {
  templatesDir: string;
  prettierConfig?: object;
}

export interface RenderContext {
  [key: string]: unknown;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export class TemplateEngine {
  private handlebars: typeof Handlebars;
  private templatesDir: string;
  private prettierConfig: object;

  constructor(options: TemplateEngineOptions) {
    this.templatesDir = options.templatesDir;
    this.prettierConfig = options.prettierConfig || {
      semi: true,
      singleQuote: true,
      trailingComma: 'all',
      printWidth: 100,
      tabWidth: 2,
      arrowParens: 'always',
      parser: 'typescript',
    };

    this.handlebars = Handlebars.create();
    this.registerHelpers();
  }

  private registerHelpers(): void {
    // Case conversion helpers
    this.handlebars.registerHelper('pascalCase', (str: string) => pascalCase(str));
    this.handlebars.registerHelper('camelCase', (str: string) => camelCase(str));
    this.handlebars.registerHelper('snakeCase', (str: string) => snakeCase(str));
    this.handlebars.registerHelper('kebabCase', (str: string) => kebabCase(str));
    this.handlebars.registerHelper('upperCase', (str: string) => str.toUpperCase());
    this.handlebars.registerHelper('lowerCase', (str: string) => str.toLowerCase());

    // Conditional helpers
    this.handlebars.registerHelper('eq', (a: unknown, b: unknown) => a === b);
    this.handlebars.registerHelper('ne', (a: unknown, b: unknown) => a !== b);
    this.handlebars.registerHelper('includes', (arr: unknown[], val: unknown) =>
      Array.isArray(arr) ? arr.includes(val) : false,
    );

    // Array helpers
    this.handlebars.registerHelper('join', (arr: unknown[], separator: string) =>
      Array.isArray(arr) ? arr.join(separator) : '',
    );
    this.handlebars.registerHelper('length', (arr: unknown[]) =>
      Array.isArray(arr) ? arr.length : 0,
    );

    // String helpers
    this.handlebars.registerHelper('replace', (str: string, search: string, replace: string) =>
      str.replace(new RegExp(search, 'g'), replace),
    );
    this.handlebars.registerHelper('trim', (str: string) => str.trim());

    // Code generation helpers
    this.handlebars.registerHelper('importPath', (modulePath: string, isRelative: boolean) =>
      isRelative ? `./${modulePath}` : modulePath,
    );
  }

  async loadTemplate(templatePath: string): Promise<HandlebarsTemplateDelegate> {
    const fullPath = path.join(this.templatesDir, templatePath);
    const content = await fs.readFile(fullPath, 'utf-8');
    return this.handlebars.compile(content);
  }

  async render(templatePath: string, context: RenderContext): Promise<string> {
    const template = await this.loadTemplate(templatePath);
    const rendered = template(context);
    return rendered;
  }

  async renderAndFormat(
    templatePath: string,
    context: RenderContext,
    parser: 'typescript' | 'json' | 'markdown' = 'typescript',
  ): Promise<string> {
    const rendered = await this.render(templatePath, context);

    try {
      return await format(rendered, {
        ...this.prettierConfig,
        parser,
      });
    } catch (error) {
      console.warn(`Failed to format template ${templatePath}:`, error);
      return rendered; // Return unformatted if formatting fails
    }
  }

  async renderFile(
    templatePath: string,
    outputPath: string,
    context: RenderContext,
  ): Promise<GeneratedFile> {
    const parser = this.inferParser(outputPath);
    const content = await this.renderAndFormat(templatePath, context, parser);

    return {
      path: outputPath,
      content,
    };
  }

  async writeFile(file: GeneratedFile): Promise<void> {
    await fs.mkdir(path.dirname(file.path), { recursive: true });
    await fs.writeFile(file.path, file.content, 'utf-8');
  }

  async renderAndWriteFile(
    templatePath: string,
    outputPath: string,
    context: RenderContext,
  ): Promise<void> {
    const file = await this.renderFile(templatePath, outputPath, context);
    await this.writeFile(file);
  }

  private inferParser(filePath: string): 'typescript' | 'json' | 'markdown' {
    const ext = path.extname(filePath);
    switch (ext) {
      case '.ts':
      case '.tsx':
        return 'typescript';
      case '.json':
        return 'json';
      case '.md':
        return 'markdown';
      default:
        return 'typescript';
    }
  }

  registerHelper(name: string, helper: Handlebars.HelperDelegate): void {
    this.handlebars.registerHelper(name, helper);
  }

  registerPartial(name: string, partial: string | HandlebarsTemplateDelegate): void {
    this.handlebars.registerPartial(name, partial);
  }
}

export default TemplateEngine;
