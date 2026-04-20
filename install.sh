#!/bin/bash

set -e

echo "🚀 Installing TKH Agents..."
echo ""

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "❌ Error: Node.js 20+ is required (you have $(node -v))"
  exit 1
fi

echo "✓ Node.js version: $(node -v)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Build all packages
echo ""
echo "🔨 Building packages..."
npm run build

# Link CLI
echo ""
echo "🔗 Linking CLI globally..."
cd cli
npm link
cd ..

echo ""
echo "✨ Installation complete!"
echo ""
echo "Try it out:"
echo "  tkh --help"
echo "  tkh generate domain --help"
echo ""
echo "Next steps:"
echo "  1. Navigate to a project: cd /path/to/your/project"
echo "  2. Generate a domain: tkh generate domain notifications"
echo ""
