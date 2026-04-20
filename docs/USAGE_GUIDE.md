# TKH Agents - Complete Usage Guide

**Version:** 0.1.0  
**Last Updated:** April 20, 2026

---

## 📖 Table of Contents

1. [Installation](#installation)
2. [Domain Generator - Use Cases & Examples](#domain-generator)
3. [Deployment Orchestrator - Use Cases & Examples](#deployment-orchestrator)
4. [Common Workflows](#common-workflows)
5. [Troubleshooting](#troubleshooting)
6. [Best Practices](#best-practices)
7. [FAQ](#faq)

---

## Installation

### Prerequisites

- Node.js 20+ installed
- AWS credentials configured (for deployments)
- Git repository initialized
- npm or pnpm installed

### Quick Install

```bash
# Clone or navigate to tkhagents
cd /Users/vtchokponhoue/Documents/personal/tkhagents

# Install and build
./install.sh

# Verify installation
tkh --version
# Should output: 0.1.0
```

### Manual Install

```bash
cd /Users/vtchokponhoue/Documents/personal/tkhagents

# Install dependencies
npm install

# Build all packages
npm run build

# Link CLI globally
cd cli
npm link
```

---

## Domain Generator

### Use Case 1: Adding a New Feature to Existing Project

**Scenario:** You need to add a "reviews" feature to ZuriCards where guests can review events.

#### Step-by-Step

```bash
# 1. Navigate to project
cd /Users/vtchokponhoue/Documents/personal/zuricards

# 2. Run domain generator
tkh generate domain reviews

# 3. Interactive prompts will appear:
```

**Prompt 1: Entity name**
```
? Entity name: Review
```

**Prompt 2: Project name**
```
? Project name (for DynamoDB table): Jollify
```

**Prompt 3: Add custom fields**
```
? Add custom fields? Yes
```

**Field 1:**
```
? Field name: celebrationId
? Field type: string
? Optional field? No
? Example value (for Swagger docs): 01HXYZ123ABC
? Add another field? Yes
```

**Field 2:**
```
? Field name: rating
? Field type: number
? Optional field? No
? Max value: 5
? Min value: 1
? Example value (for Swagger docs): 5
? Add another field? Yes
```

**Field 3:**
```
? Field name: comment
? Field type: string
? Optional field? Yes
? Max length (for strings): 500
? Example value (for Swagger docs): Amazing event!
? Add another field? No
```

**Generation Options:**
```
? Generate test files? Yes
? Create Git feature branch? Yes
```

#### What Gets Generated

```
✓ backend/src/domains/reviews/reviews.controller.ts
✓ backend/src/domains/reviews/reviews.service.ts
✓ backend/src/domains/reviews/reviews.repository.ts
✓ backend/src/domains/reviews/reviews.module.ts
✓ backend/src/domains/reviews/reviews.types.ts
✓ backend/src/domains/reviews/dto/create-review.dto.ts
✓ backend/src/domains/reviews/dto/update-review.dto.ts

✓ Created branch: feat/reviews-domain
```

#### Next Steps

```bash
# 1. Import the module
# Edit: backend/src/nest/app.module.ts
```

```typescript
import { ReviewsModule } from '@/domains/reviews/reviews.module';

@Module({
  imports: [
    // ... existing modules
    ReviewsModule,
  ],
})
export class AppModule {}
```

```bash
# 2. Test locally
cd backend
npm run dev

# 3. Test the API
curl http://localhost:3001/api/v1/reviews
```

**Time Saved:** 55 minutes

---

### Use Case 2: Building a New Microservice

**Scenario:** You're building a new "invoices" microservice for the Kaba accounting platform.

```bash
cd /Users/vtchokponhoue/Documents/personal/kaba

# Generate invoice domain
tkh generate domain invoices
```

**Fields to configure:**
- `customerId` (string, required)
- `amount` (number, required, min: 0)
- `currency` (string, required, example: "XOF")
- `status` (string, required, example: "pending")
- `dueDate` (Date, required)
- `items` (string[], optional)

**Result:**
- Full CRUD API at `/api/v1/invoices`
- DynamoDB single-table design
- Automatic validation
- Swagger documentation

---

### Use Case 3: Rapid Prototyping for Client Demo

**Scenario:** Client wants to see a "wishlist" feature prototype for EdSaaS by tomorrow.

```bash
cd /Users/vtchokponhoue/Documents/personal/edusaas/apps/api

# Generate quickly with defaults
tkh generate domain wishlists

# Use simple fields:
# - userId (string)
# - courseId (string)
# - items (string[])

# Total time: 5 minutes
```

**Customize service logic (10 minutes):**

```typescript
// wishlists.service.ts
async addCourse(userId: string, courseId: string): Promise<Wishlist> {
  const wishlist = await this.repository.findByUser(userId);
  
  if (!wishlist) {
    return this.create(userId, { items: [courseId] });
  }
  
  wishlist.items.push(courseId);
  await this.repository.update(wishlist.id, { items: wishlist.items });
  return wishlist;
}
```

**Demo ready in 15 minutes total!**

---

### Use Case 4: Multi-Domain Setup for New Project

**Scenario:** Starting a new project and need multiple related domains.

```bash
cd /Users/vtchokponhoue/Documents/personal/new-project

# Generate core domains
tkh generate domain users
tkh generate domain organizations  
tkh generate domain subscriptions
tkh generate domain billing

# All 4 domains ready in 20 minutes
# Manual would take 4 hours
```

---

### Use Case 5: Standardizing Legacy Code

**Scenario:** TeleMed has inconsistent repository patterns across domains.

```bash
cd /Users/vtchokponhoue/Documents/personal/telemed

# Generate new domain with correct pattern
tkh generate domain appointments --dry-run

# Review generated code as reference
# Use patterns to refactor existing domains
```

---

## Deployment Orchestrator

### Use Case 1: Daily Development Deployment

**Scenario:** You've finished implementing the reviews feature and want to deploy to dev for testing.

#### Step-by-Step

```bash
# 1. Navigate to project
cd /Users/vtchokponhoue/Documents/personal/zuricards

# 2. Ensure changes are committed
git status
# If uncommitted changes:
git add .
git commit -m "feat: add reviews feature"

# 3. Deploy to dev
tkh deploy dev
```

**What Happens:**

```
🚀 TKH Tech Deployment Orchestrator
Project: zuricards
Stage: dev
Region: ca-central-1

? Does this project have a Vercel frontend? Yes
? Vercel project name: zuricards

[1/8] Validating environment...
    ✓ AWS credentials configured (Account: 873998455576)
    ✓ Git working tree clean
    ✓ Node version v20.12.0
    ✓ Dependencies installed

[2/8] Running tests...
    ✓ Backend unit tests (47 passed)

[3/8] Bundling Lambda...
    ✓ Lambda bundle created

[4/8] Deploying infrastructure (CDK)...
    ✓ Stack deployed: JollifyApiStack-dev
    ✓ API URL: https://abc123.execute-api.ca-central-1.amazonaws.com/dev

[5/8] Updating Vercel environment...
    ✓ NEXT_PUBLIC_API_URL updated
    ✓ Vercel env updated

[6/8] Deploying frontend...
    ✓ Frontend deployment triggered

[7/8] Running post-deployment verification...
    ✓ API health check passed

[8/8] Creating deployment record...
    ✓ Created deployment tag: deploy/dev/2026-04-20

✅ Deployment complete! 🚀
  Backend API: https://abc123.execute-api.ca-central-1.amazonaws.com/dev
  Frontend: https://zuricards-dev.vercel.app
  Duration: 4m 32s
```

**Time Saved:** 35-40 minutes

---

### Use Case 2: Production Deployment with Approval

**Scenario:** You're ready to deploy the reviews feature to production.

```bash
cd /Users/vtchokponhoue/Documents/personal/zuricards

# Deploy to production with approval gate
tkh deploy prod --require-approval

# You'll get a confirmation prompt:
# ⚠ Deploy to PROD? (y/N)
```

**Best Practice:** Always use `--require-approval` for production deployments.

---

### Use Case 3: Fast Staging Deployment (Skip Tests)

**Scenario:** You need to quickly deploy to staging for QA testing.

```bash
# Skip tests for faster deployment
tkh deploy staging --skip-tests

# Deployment completes in ~3 minutes instead of 5
```

**When to use `--skip-tests`:**
- ✅ Deploying to staging/dev for quick testing
- ✅ Tests already passed in CI/CD
- ✅ Emergency hotfix deployment
- ❌ Never for production

---

### Use Case 4: Backend-Only Deployment

**Scenario:** You only changed backend code and don't need frontend deployment.

```bash
# When prompted:
? Does this project have a Vercel frontend? No

# Skips steps 5-6 (Vercel env update and frontend deployment)
```

---

### Use Case 5: Multiple Projects Daily Deployment

**Scenario:** You work on 3 projects daily and need to deploy each one.

```bash
# Monday morning routine:

# Deploy Kaba
cd /Users/vtchokponhoue/Documents/personal/kaba
tkh deploy dev

# Deploy EdSaaS  
cd /Users/vtchokponhoue/Documents/personal/edusaas
tkh deploy dev

# Deploy ZuriCards
cd /Users/vtchokponhoue/Documents/personal/zuricards
tkh deploy dev

# All 3 deployed in ~15 minutes
# Manual would take ~2 hours
```

---

### Use Case 6: Troubleshooting Failed Deployment

**Scenario:** Deployment failed at CDK step.

```bash
tkh deploy dev

# If it fails:
[4/8] Deploying infrastructure (CDK) failed
  Error: Stack already exists

# Fix: Check CDK stack status
aws cloudformation describe-stacks --stack-name JollifyApiStack-dev

# Re-run deployment
tkh deploy dev
```

---

## Common Workflows

### Workflow 1: Feature Development (Full Cycle)

```bash
# Day 1: Start new feature
cd /Users/vtchokponhoue/Documents/personal/zuricards
tkh generate domain notifications

# Edit files to customize
code backend/src/domains/notifications/

# Day 2: Test locally
cd backend
npm run dev
curl http://localhost:3001/api/v1/notifications

# Day 3: Deploy to dev
tkh deploy dev

# Day 4: Deploy to staging
tkh deploy staging

# Week 2: Deploy to prod
tkh deploy prod --require-approval
```

**Total time:** 30 minutes of automation work
**Saved:** 1.5 hours

---

### Workflow 2: Multi-Domain Feature

```bash
# Feature: Add complete booking system to TeleMed

# Generate 3 related domains
cd /Users/vtchokponhoue/Documents/personal/telemed
tkh generate domain appointments
tkh generate domain schedules
tkh generate domain availability

# Customize business logic
# ... edit service files

# Deploy all at once
tkh deploy dev

# All 3 domains deployed in one go
```

---

### Workflow 3: Hotfix Deployment

```bash
# Emergency: Production bug in celebrations domain

# 1. Fix the bug
cd /Users/vtchokponhoue/Documents/personal/zuricards
code backend/src/domains/celebrations/celebrations.service.ts

# 2. Commit fix
git add .
git commit -m "fix: celebration date validation"

# 3. Fast deploy (skip tests since it's urgent)
tkh deploy prod --skip-tests --require-approval

# Deployed in 3 minutes
```

---

### Workflow 4: New Developer Onboarding

**Day 1: New developer joins**

```bash
# 1. Clone tkhagents
git clone /path/to/tkhagents
cd tkhagents
./install.sh

# 2. Try domain generator to learn patterns
cd ~/practice
tkh generate domain todos

# 3. Study generated code
# New dev learns:
# - NestJS patterns
# - DynamoDB single-table design
# - DTO validation
# - Error handling
```

**Learning time:** 1 day vs 2 weeks

---

### Workflow 5: Client Demo Preparation

```bash
# Thursday afternoon: Client wants demo Friday morning

# Generate missing features
cd /Users/vtchokponhoue/Documents/personal/edusaas
tkh generate domain progress-tracking
tkh generate domain achievements

# Customize UI
# ... edit frontend

# Deploy to demo environment
tkh deploy staging

# Demo ready Friday 9am
```

---

## Troubleshooting

### Issue 1: `tkh: command not found`

**Problem:** CLI not installed

**Solution:**
```bash
cd /Users/vtchokponhoue/Documents/personal/tkhagents/cli
npm link

# Verify
tkh --version
```

---

### Issue 2: TypeScript Errors in Generated Code

**Problem:** Generated code has import errors

**Solution:**
```bash
# Check if you imported the module
# Edit: backend/src/nest/app.module.ts

import { MessagesModule } from '@/domains/messages/messages.module';

@Module({
  imports: [MessagesModule],
})
```

---

### Issue 3: Deployment Fails - AWS Credentials

**Problem:** 
```
[1/8] Validating environment failed
  Error: AWS credentials not configured
```

**Solution:**
```bash
# Configure AWS credentials
aws configure

# Or set environment variables
export AWS_ACCESS_KEY_ID=your-key
export AWS_SECRET_ACCESS_KEY=your-secret
export AWS_REGION=ca-central-1

# Retry
tkh deploy dev
```

---

### Issue 4: Deployment Fails - Lambda Bundle Error

**Problem:**
```
[3/8] Bundling Lambda failed
  Error: bundle script not found
```

**Solution:**
```bash
# Check package.json has bundle script
cd backend
cat package.json | grep bundle

# If missing, add to package.json:
"scripts": {
  "bundle": "node scripts/bundle-lambda.js"
}
```

---

### Issue 5: Vercel Environment Update Fails

**Problem:**
```
[5/8] Updating Vercel environment failed
  Error: Vercel token not provided
```

**Solution:**
```bash
# Set Vercel token
export VERCEL_TOKEN=your-vercel-token

# Or skip Vercel steps
? Does this project have a Vercel frontend? No
```

---

### Issue 6: Generated Files Already Exist

**Problem:** Domain already exists

**Solution:**
```bash
# Option 1: Use different name
tkh generate domain messages-v2

# Option 2: Delete old domain
rm -rf backend/src/domains/messages

# Option 3: Use different output directory
tkh generate domain messages --output backend/src/domains/guest-messages
```

---

## Best Practices

### Domain Generator Best Practices

#### ✅ DO

1. **Use descriptive field names**
   ```
   ✅ celebrationId
   ❌ id1
   ```

2. **Set proper validation**
   ```
   ✅ maxLength: 500 for text fields
   ✅ isEmail: true for email fields
   ✅ min: 0 for positive numbers
   ```

3. **Provide good examples**
   ```
   ✅ example: "chioma@example.com"
   ❌ example: "test"
   ```

4. **Create Git branch**
   - Always say "Yes" to branch creation
   - Makes it easy to review changes

5. **Generate tests**
   - Always say "Yes" to test generation
   - Provides test skeleton

#### ❌ DON'T

1. **Don't skip entity name**
   - Entity name is required for proper naming

2. **Don't add too many fields initially**
   - Start with 3-5 core fields
   - Add more later by editing files

3. **Don't use special characters**
   - Avoid: `user-id`, `user.id`
   - Use: `userId`

---

### Deployment Best Practices

#### ✅ DO

1. **Always test locally first**
   ```bash
   npm run dev
   # Test endpoints
   # THEN deploy
   ```

2. **Commit changes before deploying**
   ```bash
   git status
   git add .
   git commit -m "feat: add feature"
   tkh deploy dev
   ```

3. **Use approval for production**
   ```bash
   tkh deploy prod --require-approval
   ```

4. **Deploy to dev/staging first**
   ```bash
   tkh deploy dev
   # Test
   tkh deploy staging  
   # Test
   tkh deploy prod
   ```

5. **Check deployment logs**
   - Read each step output
   - Verify URLs are correct

#### ❌ DON'T

1. **Don't skip tests in production**
   ```bash
   ❌ tkh deploy prod --skip-tests
   ✅ tkh deploy prod
   ```

2. **Don't deploy with uncommitted changes**
   - Commit first
   - Then deploy

3. **Don't ignore errors**
   - If a step fails, investigate
   - Don't just retry blindly

4. **Don't deploy multiple times simultaneously**
   - Wait for first deployment to complete
   - Then deploy next project

---

## FAQ

### General Questions

**Q: Can I use TKH Agents on existing projects?**

A: Yes! Just navigate to the project and run commands. Works on any NestJS + DynamoDB project.

---

**Q: Does it work with other databases besides DynamoDB?**

A: Currently optimized for DynamoDB single-table design. For other databases, you'll need to customize the generated repository code.

---

**Q: Can I customize the generated code?**

A: Absolutely! The generated code is a starting point. Edit any file to add custom business logic.

---

**Q: Will updates overwrite my customizations?**

A: No. TKH Agents only generates new files. It never overwrites existing files.

---

### Domain Generator Questions

**Q: Can I add fields after generation?**

A: Yes! Just edit the types file and DTOs manually:
```typescript
// messages.types.ts
export interface Message {
  // ... existing fields
  newField: string; // Add this
}
```

---

**Q: How do I add custom endpoints?**

A: Edit the controller file:
```typescript
// messages.controller.ts
@Get('by-celebration/:id')
async findByCelebration(@Param('id') celebrationId: string) {
  return this.service.findByCelebration(celebrationId);
}
```

---

**Q: Can I generate domains without Git branch?**

A: Yes:
```bash
tkh generate domain messages --no-branch
```

---

**Q: What if I want different DynamoDB key structure?**

A: Edit the repository file after generation:
```typescript
// Change from:
PK: `MESSAGE#${id}`

// To your pattern:
PK: `CELEBRATION#${celebrationId}`
SK: `MESSAGE#${id}`
```

---

### Deployment Questions

**Q: Can I deploy without Vercel?**

A: Yes! When prompted:
```
? Does this project have a Vercel frontend? No
```

---

**Q: How do I deploy to different AWS regions?**

A: Set environment variable:
```bash
export AWS_REGION=us-east-1
tkh deploy dev
```

---

**Q: Can I deploy only backend?**

A: Yes, answer "No" when asked about Vercel frontend.

---

**Q: What if CDK stack doesn't exist yet?**

A: The deployment will create it on first run.

---

**Q: Can I customize the deployment steps?**

A: Yes! Fork the deployment-orchestrator package and modify the steps in `src/index.ts`.

---

**Q: How do I rollback a failed deployment?**

A: Use Git tags created by deployment:
```bash
# List deployment tags
git tag -l "deploy/*"

# Rollback to previous deployment
git checkout deploy/dev/2026-04-19

# Re-deploy
tkh deploy dev
```

---

## Advanced Usage

### Custom Templates

Create your own templates:

```bash
# 1. Create custom template
mkdir -p ~/.tkhagents/templates/nestjs/domain
cp tkhagents/templates/nestjs/domain/controller.ts.hbs ~/.tkhagents/templates/nestjs/domain/

# 2. Edit template
code ~/.tkhagents/templates/nestjs/domain/controller.ts.hbs

# 3. Point to custom templates
export TKH_TEMPLATES_DIR=~/.tkhagents/templates
```

---

### Project-Specific Configuration

Create `.tkhagents.json` in project root:

```json
{
  "project": "zuricards",
  "conventions": {
    "backend": {
      "framework": "nestjs",
      "database": "dynamodb-single-table"
    }
  },
  "agents": {
    "domainGenerator": {
      "autoTests": true,
      "createBranch": true
    },
    "deploymentOrchestrator": {
      "requireApproval": {
        "dev": false,
        "prod": true
      }
    }
  }
}
```

---

### Scripted Generation (Non-Interactive)

For CI/CD or scripts:

```javascript
// generate-domain.js
const { DomainGenerator } = require('@tkhagents/domain-generator');

const generator = new DomainGenerator('./templates');

generator.generate({
  name: 'notifications',
  entity: 'Notification',
  fields: [
    { name: 'message', type: 'string', maxLength: 500 },
    { name: 'read', type: 'boolean', optional: true }
  ],
  createBranch: true
});
```

---

## Support & Contributing

### Getting Help

1. **Check this guide first**
2. **Review generated code examples**
3. **Check PROJECT_STATUS.md** for roadmap
4. **Check TEST_REPORT.md** for test results

### Reporting Issues

```bash
# Provide:
- Command you ran
- Error message
- Project details (framework versions)
- Expected vs actual behavior
```

---

## Quick Reference

### Commands Cheat Sheet

```bash
# Domain Generation
tkh generate domain <name>                    # Interactive
tkh generate domain <name> --entity <Entity>  # Specify entity
tkh generate domain <name> --no-branch        # Skip Git branch
tkh generate domain <name> --dry-run          # Preview only

# Deployment
tkh deploy dev                                # Dev deployment
tkh deploy staging                            # Staging deployment
tkh deploy prod --require-approval            # Prod with approval
tkh deploy dev --skip-tests                   # Skip tests
tkh deploy dev --skip-verify                  # Skip verification

# Help
tkh --help                                    # Show all commands
tkh generate domain --help                    # Domain gen help
tkh deploy --help                             # Deploy help
tkh --version                                 # Show version
```

---

**Next:** Check out [COMPLETE_FEATURES.md](../COMPLETE_FEATURES.md) for full feature list and ROI details.
