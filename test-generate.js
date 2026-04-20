#!/usr/bin/env node

const { DomainGenerator } = require('./packages/agents/domain-generator/dist/index.js');
const path = require('path');

async function main() {
  const templatesDir = path.join(__dirname, 'templates');
  const zuricardsDir = '/Users/vtchokponhoue/Documents/personal/zuricards';

  const generator = new DomainGenerator(templatesDir, zuricardsDir);

  const config = {
    name: 'messages',
    entity: 'Message',
    project: 'Jollify',
    fields: [
      {
        name: 'celebrationId',
        type: 'string',
        optional: false,
        example: '01HXYZ123ABC'
      },
      {
        name: 'guestName',
        type: 'string',
        maxLength: 100,
        example: 'Chioma Okafor'
      },
      {
        name: 'message',
        type: 'string',
        maxLength: 500,
        example: 'Wishing you a lifetime of love and happiness!'
      },
      {
        name: 'email',
        type: 'string',
        optional: true,
        isEmail: true,
        example: 'chioma@example.com'
      },
      {
        name: 'approved',
        type: 'boolean',
        optional: true,
        example: 'false'
      },
      {
        name: 'featured',
        type: 'boolean',
        optional: true,
        example: 'false'
      }
    ],
    includeTests: true,
    createBranch: true,
    outputDir: path.join(zuricardsDir, 'backend/src/domains/messages')
  };

  console.log('🚀 Generating messages domain for ZuriCards...\n');

  try {
    const result = await generator.generateWithContext(config);

    console.log('\n✨ Success!');
    console.log(`\n📁 Generated ${result.filesWritten.length} files:`);
    result.filesWritten.forEach(file => {
      console.log(`   ✓ ${path.relative(zuricardsDir, file)}`);
    });

    if (result.branchCreated) {
      console.log(`\n🌿 Git branch created: ${result.branchCreated}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
