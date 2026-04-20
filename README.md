# TKH Agents

Automated code generation and workflow orchestration for TKH Tech projects.

## Overview

TKH Agents is a modular agent framework designed to eliminate repetitive work across TKH Tech's NestJS + Next.js + DynamoDB + AWS CDK stack. It provides:

- **Code Generation:** Scaffold NestJS domains, Next.js templates, DTOs
- **Deployment Automation:** Full-stack orchestration (CDK + Vercel)
- **i18n Management:** Translation sync and AI-powered generation
- **API Sync:** Auto-generate typed frontend clients from backend

**Estimated Time Savings:** ~66.5 hours/year per project

## Architecture

```
tkhagents/
├── packages/
│   ├── core/              # Shared infrastructure
│   │   ├── ast-analyzer/  # TypeScript AST parsing
│   │   ├── template-engine/  # Code generation
│   │   ├── git-helper/    # Git automation
│   │   ├── aws-helper/    # AWS integration
│   │   └── test-runner/   # Test execution
│   ├── conventions/       # TKH Tech patterns
│   └── agents/           # Agent implementations
│       ├── domain-generator/
│       ├── deployment-orchestrator/
│       ├── i18n-manager/
│       └── template-generator/
├── cli/                  # Command-line interface
└── templates/           # Code generation templates
```

## Installation

```bash
npm install -g @tkhagents/cli
```

## Quick Start

```bash
# Generate a new NestJS domain
tkh generate domain notifications

# Deploy full-stack application
tkh deploy dev

# Check for missing translations
tkh i18n check

# Sync API client from backend
tkh sync api-client
```

## Commands

- `tkh generate domain <name>` - Generate NestJS domain module
- `tkh generate template <name>` - Generate celebration template
- `tkh deploy <stage>` - Full-stack deployment orchestrator
- `tkh i18n check` - Find missing translations
- `tkh i18n sync` - Synchronize language files
- `tkh sync api-client` - Generate frontend API client

## Configuration

Create `.tkhagents.json` in your project root:

```json
{
  "project": "zuricards",
  "conventions": {
    "backend": {
      "framework": "nestjs",
      "database": "dynamodb-single-table"
    },
    "frontend": {
      "framework": "nextjs",
      "router": "app-router"
    }
  }
}
```

## Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm run test

# Lint code
npm run lint
```

## License

MIT © TKH Tech Inc
