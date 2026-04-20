import * as ts from 'typescript';
import * as fs from 'fs/promises';
import * as path from 'path';
import { glob } from 'glob';

export interface ControllerEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  methodName: string;
  parameters: ParameterInfo[];
  returnType: string;
  decorators: string[];
}

export interface ParameterInfo {
  name: string;
  type: string;
  decorator?: string;
}

export interface ControllerInfo {
  name: string;
  path: string;
  filePath: string;
  basePath: string;
  endpoints: ControllerEndpoint[];
  decorators: string[];
}

export interface InterfaceInfo {
  name: string;
  filePath: string;
  properties: PropertyInfo[];
}

export interface PropertyInfo {
  name: string;
  type: string;
  optional: boolean;
}

export class ASTAnalyzer {
  /**
   * Find all NestJS controllers in a directory
   */
  async findControllers(directory: string): Promise<ControllerInfo[]> {
    const files = await glob('**/*.controller.ts', {
      cwd: directory,
      absolute: true,
    });

    const controllers: ControllerInfo[] = [];

    for (const file of files) {
      const controller = await this.analyzeController(file);
      if (controller) {
        controllers.push(controller);
      }
    }

    return controllers;
  }

  /**
   * Analyze a single controller file
   */
  async analyzeController(filePath: string): Promise<ControllerInfo | null> {
    const content = await fs.readFile(filePath, 'utf-8');
    const sourceFile = ts.createSourceFile(
      filePath,
      content,
      ts.ScriptTarget.Latest,
      true,
    );

    let controllerInfo: ControllerInfo | null = null;

    const visit = (node: ts.Node) => {
      if (ts.isClassDeclaration(node) && node.name) {
        const className = node.name.text;

        if (className.endsWith('Controller')) {
          const decorators = this.getDecoratorNames(node);
          const basePath = this.getControllerPath(node);

          const endpoints: ControllerEndpoint[] = [];

          node.members.forEach((member) => {
            if (ts.isMethodDeclaration(member) && member.name) {
              const endpoint = this.extractEndpoint(member, basePath);
              if (endpoint) {
                endpoints.push(endpoint);
              }
            }
          });

          controllerInfo = {
            name: className,
            path: basePath,
            filePath,
            basePath,
            endpoints,
            decorators,
          };
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return controllerInfo;
  }

  /**
   * Extract endpoint information from a method
   */
  private extractEndpoint(
    method: ts.MethodDeclaration,
    basePath: string,
  ): ControllerEndpoint | null {
    const decorators = this.getDecoratorNames(method);

    let httpMethod: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | null = null;
    let routePath = '';

    for (const decorator of decorators) {
      if (['Get', 'Post', 'Put', 'Patch', 'Delete'].includes(decorator)) {
        httpMethod = decorator.toUpperCase() as any;
      }
    }

    if (!httpMethod) {
      return null;
    }

    // Extract method name
    const methodName = method.name.getText();

    // Extract parameters
    const parameters: ParameterInfo[] = [];
    method.parameters.forEach((param) => {
      const paramName = param.name.getText();
      const paramType = param.type ? param.type.getText() : 'any';
      const paramDecorator = this.getDecoratorNames(param)[0];

      parameters.push({
        name: paramName,
        type: paramType,
        decorator: paramDecorator,
      });
    });

    // Extract return type
    const returnType = method.type ? method.type.getText() : 'any';

    return {
      method: httpMethod,
      path: `${basePath}${routePath}`,
      methodName,
      parameters,
      returnType,
      decorators,
    };
  }

  /**
   * Get controller base path from @Controller decorator
   */
  private getControllerPath(node: ts.ClassDeclaration): string {
    if (!node.modifiers) {
      return '';
    }

    for (const modifier of node.modifiers) {
      if (ts.isDecorator(modifier) && ts.isCallExpression(modifier.expression)) {
        const decoratorName = modifier.expression.expression.getText();
        if (decoratorName === 'Controller') {
          const args = modifier.expression.arguments;
          if (args.length > 0 && ts.isStringLiteral(args[0])) {
            return args[0].text;
          }
        }
      }
    }

    return '';
  }

  /**
   * Get decorator names from a node
   */
  private getDecoratorNames(node: ts.Node): string[] {
    const decorators: string[] = [];

    if ('modifiers' in node && node.modifiers) {
      for (const modifier of node.modifiers as ts.NodeArray<ts.ModifierLike>) {
        if (ts.isDecorator(modifier)) {
          if (ts.isCallExpression(modifier.expression)) {
            decorators.push(modifier.expression.expression.getText());
          } else {
            decorators.push(modifier.expression.getText());
          }
        }
      }
    }

    return decorators;
  }

  /**
   * Extract TypeScript interfaces from a file
   */
  async extractInterfaces(filePath: string): Promise<InterfaceInfo[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    const sourceFile = ts.createSourceFile(
      filePath,
      content,
      ts.ScriptTarget.Latest,
      true,
    );

    const interfaces: InterfaceInfo[] = [];

    const visit = (node: ts.Node) => {
      if (ts.isInterfaceDeclaration(node)) {
        const properties: PropertyInfo[] = [];

        node.members.forEach((member) => {
          if (ts.isPropertySignature(member) && member.name) {
            const propName = member.name.getText();
            const propType = member.type ? member.type.getText() : 'any';
            const optional = !!member.questionToken;

            properties.push({
              name: propName,
              type: propType,
              optional,
            });
          }
        });

        interfaces.push({
          name: node.name.text,
          filePath,
          properties,
        });
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return interfaces;
  }

  /**
   * Find all NestJS domains in a directory
   */
  async findNestJSDomains(directory: string): Promise<string[]> {
    const domains: string[] = [];
    const entries = await fs.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const domainPath = path.join(directory, entry.name);
        const hasController = await this.fileExists(
          path.join(domainPath, `${entry.name}.controller.ts`),
        );
        const hasService = await this.fileExists(
          path.join(domainPath, `${entry.name}.service.ts`),
        );

        if (hasController && hasService) {
          domains.push(entry.name);
        }
      }
    }

    return domains;
  }

  /**
   * Find all DynamoDB repositories in a directory
   */
  async findRepositories(directory: string): Promise<string[]> {
    const files = await glob('**/*.repository.ts', {
      cwd: directory,
      absolute: false,
    });

    return files;
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

export default ASTAnalyzer;
