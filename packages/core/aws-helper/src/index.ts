import {
  CloudFormationClient,
  DescribeStacksCommand,
  Stack,
  Output,
} from '@aws-sdk/client-cloudformation';
import { DynamoDBClient, ListTablesCommand } from '@aws-sdk/client-dynamodb';
import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import axios from 'axios';

export interface AWSHelperOptions {
  region?: string;
  vercelToken?: string;
}

export interface CDKOutput {
  key: string;
  value: string;
  description?: string;
  exportName?: string;
}

export interface VercelEnvVariable {
  key: string;
  value: string;
  target: ('production' | 'preview' | 'development')[];
}

export class AWSHelper {
  private cloudformation: CloudFormationClient;
  private dynamodb: DynamoDBClient;
  private s3: S3Client;
  private sts: STSClient;
  private region: string;
  private vercelToken?: string;

  constructor(options: AWSHelperOptions = {}) {
    this.region = options.region || process.env.AWS_REGION || 'ca-central-1';
    this.vercelToken = options.vercelToken || process.env.VERCEL_TOKEN;

    const awsConfig = { region: this.region };
    this.cloudformation = new CloudFormationClient(awsConfig);
    this.dynamodb = new DynamoDBClient(awsConfig);
    this.s3 = new S3Client(awsConfig);
    this.sts = new STSClient(awsConfig);
  }

  /**
   * Get AWS account ID
   */
  async getAccountId(): Promise<string> {
    const command = new GetCallerIdentityCommand({});
    const response = await this.sts.send(command);
    return response.Account || '';
  }

  /**
   * Get CDK CloudFormation stack outputs
   */
  async getCDKOutputs(stackName: string): Promise<CDKOutput[]> {
    try {
      const command = new DescribeStacksCommand({
        StackName: stackName,
      });

      const response = await this.cloudformation.send(command);
      const stack = response.Stacks?.[0];

      if (!stack || !stack.Outputs) {
        return [];
      }

      return stack.Outputs.map((output: Output) => ({
        key: output.OutputKey || '',
        value: output.OutputValue || '',
        description: output.Description,
        exportName: output.ExportName,
      }));
    } catch (error) {
      console.error(`Failed to get outputs for stack ${stackName}:`, error);
      throw error;
    }
  }

  /**
   * Get specific output value from CDK stack
   */
  async getCDKOutput(stackName: string, outputKey: string): Promise<string | null> {
    const outputs = await this.getCDKOutputs(stackName);
    const output = outputs.find((o) => o.key === outputKey);
    return output?.value || null;
  }

  /**
   * Get all CDK stacks in the region
   */
  async listStacks(): Promise<Stack[]> {
    const command = new DescribeStacksCommand({});
    const response = await this.cloudformation.send(command);
    return response.Stacks || [];
  }

  /**
   * List DynamoDB tables with optional prefix filter
   */
  async listDynamoDBTables(options?: { prefix?: string }): Promise<string[]> {
    const command = new ListTablesCommand({});
    const response = await this.dynamodb.send(command);
    const tables = response.TableNames || [];

    if (options?.prefix) {
      return tables.filter((name) => name.startsWith(options.prefix!));
    }

    return tables;
  }

  /**
   * List S3 buckets with optional prefix filter
   */
  async listS3Buckets(options?: { prefix?: string }): Promise<string[]> {
    const command = new ListBucketsCommand({});
    const response = await this.s3.send(command);
    const buckets = response.Buckets?.map((b) => b.Name || '') || [];

    if (options?.prefix) {
      return buckets.filter((name) => name.startsWith(options.prefix!));
    }

    return buckets;
  }

  /**
   * Update Vercel environment variables for a project
   */
  async updateVercelEnv(
    projectName: string,
    envVars: Record<string, string>,
    target: ('production' | 'preview' | 'development')[] = ['production', 'preview', 'development'],
  ): Promise<void> {
    if (!this.vercelToken) {
      throw new Error('Vercel token not provided. Set VERCEL_TOKEN environment variable.');
    }

    const vercelApiUrl = 'https://api.vercel.com';

    // Get project ID
    const projectResponse = await axios.get(`${vercelApiUrl}/v9/projects/${projectName}`, {
      headers: {
        Authorization: `Bearer ${this.vercelToken}`,
      },
    });

    const projectId = projectResponse.data.id;

    // Update each environment variable
    for (const [key, value] of Object.entries(envVars)) {
      try {
        // Check if env var exists
        const existingEnvs = await axios.get(
          `${vercelApiUrl}/v9/projects/${projectId}/env`,
          {
            headers: {
              Authorization: `Bearer ${this.vercelToken}`,
            },
          },
        );

        const existingVar = existingEnvs.data.envs?.find((env: any) => env.key === key);

        if (existingVar) {
          // Update existing
          await axios.patch(
            `${vercelApiUrl}/v9/projects/${projectId}/env/${existingVar.id}`,
            {
              value,
              target,
            },
            {
              headers: {
                Authorization: `Bearer ${this.vercelToken}`,
                'Content-Type': 'application/json',
              },
            },
          );
          console.log(`✓ Updated Vercel env: ${key}`);
        } else {
          // Create new
          await axios.post(
            `${vercelApiUrl}/v9/projects/${projectId}/env`,
            {
              key,
              value,
              target,
              type: 'encrypted',
            },
            {
              headers: {
                Authorization: `Bearer ${this.vercelToken}`,
                'Content-Type': 'application/json',
              },
            },
          );
          console.log(`✓ Created Vercel env: ${key}`);
        }
      } catch (error) {
        console.error(`Failed to update Vercel env ${key}:`, error);
        throw error;
      }
    }
  }

  /**
   * Parse CDK deployment output from command stdout
   */
  parseCDKDeployOutput(stdout: string): Record<string, string> {
    const outputs: Record<string, string> = {};
    const lines = stdout.split('\n');

    let inOutputsSection = false;

    for (const line of lines) {
      if (line.includes('Outputs:')) {
        inOutputsSection = true;
        continue;
      }

      if (inOutputsSection && line.includes('=')) {
        const match = line.match(/([A-Za-z0-9-]+)\s*=\s*(.+)/);
        if (match) {
          const [, key, value] = match;
          outputs[key.trim()] = value.trim();
        }
      }

      if (inOutputsSection && line.trim() === '') {
        break;
      }
    }

    return outputs;
  }

  /**
   * Get resource name with stage and account ID
   */
  async getResourceName(
    baseName: string,
    stage: string,
    includeAccount = true,
  ): Promise<string> {
    if (includeAccount) {
      const accountId = await this.getAccountId();
      return `${baseName}-${stage}-${accountId}`;
    }
    return `${baseName}-${stage}`;
  }
}

export default AWSHelper;
