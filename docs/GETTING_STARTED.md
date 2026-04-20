# Getting Started with TKH Agents

## Installation

### From Source (Development)

```bash
# Clone the repository
git clone https://github.com/tkhtechinc/tkhagents.git
cd tkhagents

# Install dependencies
npm install

# Build all packages
npm run build

# Link CLI globally for development
cd cli
npm link
```

### From npm (Production)

```bash
npm install -g @tkhagents/cli
```

## Quick Start

### 1. Generate a NestJS Domain

Create a complete NestJS domain module with controller, service, repository, and DTOs:

```bash
tkh generate domain notifications
```

This will prompt you interactively for:
- Entity name
- Field definitions (name, type, validation rules)
- Test generation preference
- Git branch creation

**Example output:**
```
✓ backend/src/domains/notifications/notifications.controller.ts
✓ backend/src/domains/notifications/notifications.service.ts
✓ backend/src/domains/notifications/notifications.repository.ts
✓ backend/src/domains/notifications/notifications.module.ts
✓ backend/src/domains/notifications/notifications.types.ts
✓ backend/src/domains/notifications/dto/create-notification.dto.ts
✓ backend/src/domains/notifications/dto/update-notification.dto.ts
```

### 2. Non-Interactive Mode

You can also generate domains with predefined configuration:

```bash
tkh generate domain notifications \
  --entity Notification \
  --no-tests \
  --no-branch \
  --output custom/path
```

### 3. Dry Run Mode

Preview what will be generated without writing files:

```bash
tkh generate domain tasks --dry-run
```

## Project Structure

After installation, TKH Agents expects your project to follow this structure:

```
your-project/
├── backend/
│   └── src/
│       └── domains/          # Generated domains go here
│           ├── auth/
│           ├── celebrations/
│           └── <new-domain>/
└── frontend/
    └── src/
```

## Configuration

Create a `.tkhagents.json` file in your project root to customize conventions:

```json
{
  "project": "zuricards",
  "conventions": {
    "backend": {
      "framework": "nestjs",
      "domainPattern": "ddd",
      "database": "dynamodb-single-table",
      "auth": "@tkhtechinc/nest-auth"
    },
    "frontend": {
      "framework": "nextjs",
      "router": "app-router",
      "ui": "shadcn"
    },
    "infrastructure": {
      "iac": "aws-cdk",
      "region": "ca-central-1"
    }
  }
}
```

## Next Steps

1. **Import the Module**: Add the generated module to your `AppModule`:
   ```typescript
   import { NotificationsModule } from './domains/notifications/notifications.module';
   
   @Module({
     imports: [NotificationsModule, ...],
   })
   export class AppModule {}
   ```

2. **Customize Service Logic**: Edit the service file to add business logic

3. **Run Tests**: `npm test -- notifications`

4. **Deploy**: `npm run cdk:deploy`

## Advanced Usage

### Field Validation

When defining fields interactively, you can specify:

- **Type**: `string`, `number`, `boolean`, `Date`, `string[]`
- **Validation**: `maxLength`, `minLength`, `isEmail`, `min`, `max`
- **Optional**: Whether the field can be undefined
- **Example**: Swagger documentation example value

### Custom Templates

You can override default templates by creating custom ones in your project:

```
your-project/
└── .tkhagents/
    └── templates/
        └── nestjs/
            └── domain/
                └── controller.ts.hbs  # Your custom template
```

## Troubleshooting

### Command not found

If `tkh` command is not found after installation:

```bash
# Check if CLI is linked
npm list -g @tkhagents/cli

# Re-link if needed
cd tkhagents/cli
npm link
```

### Git branch creation fails

Ensure you have a clean working tree:

```bash
git status
```

Commit or stash changes before running the generator with `--branch` option.

## Getting Help

```bash
# View all commands
tkh --help

# View command-specific help
tkh generate domain --help
```

## Examples

See the [examples/](../examples) directory for complete generated domains.
