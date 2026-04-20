export interface SingleTableDesign {
  keyPattern: {
    PK: string;
    SK: string;
  };
  gsi1?: {
    PK: string;
    SK: string;
    usage: string;
  };
  gsi2?: {
    PK: string;
    SK: string;
    usage: string;
  };
  idGenerator: 'ulid' | 'uuid' | 'nanoid';
  timestamps: string[];
}

export const SINGLE_TABLE_DESIGN: SingleTableDesign = {
  keyPattern: {
    PK: '{ENTITY}#{id}',
    SK: 'METADATA',
  },
  gsi1: {
    PK: 'GSI1PK',
    SK: 'GSI1SK',
    usage: 'queries by foreign key (e.g., celebrationId, userId)',
  },
  idGenerator: 'ulid',
  timestamps: ['createdAt', 'updatedAt'],
};

export interface RepositoryConventions {
  clientType: 'DynamoDBDocumentClient';
  configSource: 'ConfigService';
  tableNameEnvVar: 'dynamodb.tableName';
  defaultTableName: string;
  errorHandling: 'throw' | 'return-null';
}

export const REPOSITORY_CONVENTIONS: RepositoryConventions = {
  clientType: 'DynamoDBDocumentClient',
  configSource: 'ConfigService',
  tableNameEnvVar: 'dynamodb.tableName',
  defaultTableName: 'AppTable-dev',
  errorHandling: 'throw',
};

export const DYNAMODB_IMPORTS = [
  "import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand, DeleteCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';",
  "import { Injectable } from '@nestjs/common';",
  "import { ConfigService } from '@nestjs/config';",
  "import { ulid } from 'ulid';",
];

export interface QueryPatterns {
  byPrimaryKey: string;
  byGSI1: string;
  byPrefixSK: string;
}

export const QUERY_PATTERNS: QueryPatterns = {
  byPrimaryKey: `
    const result = await this.dynamo.send(new GetCommand({
      TableName: this.table,
      Key: { PK: \`\${ENTITY}#\${id}\`, SK: 'METADATA' },
    }));
    return result.Item as Entity | null;
  `,
  byGSI1: `
    const result = await this.dynamo.send(new QueryCommand({
      TableName: this.table,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: { ':pk': \`\${FOREIGN_KEY}#\${foreignId}\` },
    }));
    return (result.Items ?? []) as Entity[];
  `,
  byPrefixSK: `
    const result = await this.dynamo.send(new QueryCommand({
      TableName: this.table,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': \`\${PARENT_ENTITY}#\${parentId}\`,
        ':sk': '\${ENTITY}#',
      },
    }));
    return (result.Items ?? []) as Entity[];
  `,
};
