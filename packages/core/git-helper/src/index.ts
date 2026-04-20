import simpleGit, { SimpleGit } from 'simple-git';
import { Octokit } from '@octokit/rest';
import * as path from 'path';

export interface CommitOptions {
  type: 'feat' | 'fix' | 'chore' | 'docs' | 'refactor' | 'test';
  scope?: string;
  message: string;
  body?: string;
  footer?: string;
}

export interface PullRequestOptions {
  title: string;
  body: string;
  base?: string;
  draft?: boolean;
}

export interface GitHelperOptions {
  cwd?: string;
  githubToken?: string;
}

export class GitHelper {
  private git: SimpleGit;
  private octokit?: Octokit;
  private cwd: string;

  constructor(options: GitHelperOptions = {}) {
    this.cwd = options.cwd || process.cwd();
    this.git = simpleGit(this.cwd);

    if (options.githubToken) {
      this.octokit = new Octokit({
        auth: options.githubToken,
      });
    }
  }

  async getCurrentBranch(): Promise<string> {
    const status = await this.git.status();
    return status.current || 'main';
  }

  async createFeatureBranch(branchName: string): Promise<string> {
    // Ensure we're on latest main/dev
    const currentBranch = await this.getCurrentBranch();

    // Create and checkout new branch
    await this.git.checkoutLocalBranch(branchName);

    console.log(`Created and checked out branch: ${branchName}`);
    return branchName;
  }

  async stageFiles(files: string | string[]): Promise<void> {
    const fileArray = Array.isArray(files) ? files : [files];
    await this.git.add(fileArray);
    console.log(`Staged ${fileArray.length} file(s)`);
  }

  async stageAll(): Promise<void> {
    await this.git.add('.');
    console.log('Staged all changes');
  }

  async commit(options: CommitOptions): Promise<string> {
    const { type, scope, message, body, footer } = options;

    // Build semantic commit message
    let commitMessage = `${type}`;
    if (scope) {
      commitMessage += `(${scope})`;
    }
    commitMessage += `: ${message}`;

    if (body) {
      commitMessage += `\n\n${body}`;
    }

    if (footer) {
      commitMessage += `\n\n${footer}`;
    }

    await this.git.commit(commitMessage);
    console.log(`Committed: ${commitMessage.split('\n')[0]}`);

    return commitMessage;
  }

  async push(remote = 'origin', branch?: string): Promise<void> {
    const currentBranch = branch || (await this.getCurrentBranch());

    // Push and set upstream
    await this.git.push(['-u', remote, currentBranch]);
    console.log(`Pushed to ${remote}/${currentBranch}`);
  }

  async createPullRequest(options: PullRequestOptions): Promise<string> {
    if (!this.octokit) {
      throw new Error('GitHub token not provided. Cannot create PR.');
    }

    // Get current branch
    const head = await this.getCurrentBranch();

    // Get repository info from remote
    const remoteUrl = await this.git.getRemotes(true);
    const origin = remoteUrl.find((r) => r.name === 'origin');

    if (!origin?.refs.push) {
      throw new Error('Could not find origin remote');
    }

    // Parse owner/repo from GitHub URL
    const match = origin.refs.push.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
    if (!match) {
      throw new Error('Could not parse GitHub repository from remote URL');
    }

    const [, owner, repo] = match;

    // Create PR
    const { data } = await this.octokit.pulls.create({
      owner,
      repo,
      title: options.title,
      body: options.body,
      head,
      base: options.base || 'main',
      draft: options.draft || false,
    });

    console.log(`Created PR #${data.number}: ${data.html_url}`);
    return data.html_url;
  }

  async hasUncommittedChanges(): Promise<boolean> {
    const status = await this.git.status();
    return !status.isClean();
  }

  async getChangedFiles(): Promise<string[]> {
    const status = await this.git.status();
    return [
      ...status.created,
      ...status.modified,
      ...status.deleted,
      ...status.renamed.map((r) => r.to),
    ];
  }

  async getLastCommitMessage(): Promise<string> {
    const log = await this.git.log({ maxCount: 1 });
    return log.latest?.message || '';
  }

  async isGitRepository(): Promise<boolean> {
    try {
      await this.git.revparse(['--git-dir']);
      return true;
    } catch {
      return false;
    }
  }

  async getRemoteUrl(remote = 'origin'): Promise<string | null> {
    try {
      const remotes = await this.git.getRemotes(true);
      const remoteInfo = remotes.find((r) => r.name === remote);
      return remoteInfo?.refs.fetch || null;
    } catch {
      return null;
    }
  }

  async getDiff(cached = false): Promise<string> {
    const options = cached ? ['--cached'] : [];
    return await this.git.diff(options);
  }

  async branchExists(branchName: string): Promise<boolean> {
    try {
      const branches = await this.git.branchLocal();
      return branches.all.includes(branchName);
    } catch {
      return false;
    }
  }

  async switchBranch(branchName: string): Promise<void> {
    await this.git.checkout(branchName);
    console.log(`Switched to branch: ${branchName}`);
  }

  async deleteBranch(branchName: string, force = false): Promise<void> {
    const flags = force ? ['-D'] : ['-d'];
    await this.git.branch([...flags, branchName]);
    console.log(`Deleted branch: ${branchName}`);
  }
}

export default GitHelper;
