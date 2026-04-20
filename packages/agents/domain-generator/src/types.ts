export interface FieldDefinition {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'Date' | 'string[]';
  optional?: boolean;
  maxLength?: number;
  minLength?: number;
  max?: number;
  min?: number;
  isEmail?: boolean;
  enum?: string;
  example?: string;
}

export interface DomainConfig {
  name: string;
  entity: string;
  project?: string;
  fields: FieldDefinition[];
  endpoints?: string[];
  includeTests?: boolean;
  createBranch?: boolean;
  outputDir?: string;
}

export interface GeneratedFiles {
  controller: string;
  service: string;
  repository: string;
  module: string;
  types: string;
  createDto: string;
  updateDto: string;
  test?: string;
}

export interface GenerateResult {
  files: GeneratedFiles;
  filesWritten: string[];
  branchCreated?: string;
  testsRun?: boolean;
}
