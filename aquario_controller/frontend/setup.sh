#!/bin/bash

# Shelly Controller Frontend - Setup Script
# This script installs dependencies and prepares the development environment

set -e

echo "======================================"
echo "Shelly Controller Frontend Setup"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "Error: Node.js version must be 18 or higher"
    echo "Current version: $(node -v)"
    exit 1
fi

echo "Node.js version: $(node -v)"
echo "npm version: $(npm -v)"
echo ""

# Install dependencies
echo "Installing dependencies..."
npm install

# Check if installation was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "======================================"
    echo "Setup completed successfully!"
    echo "======================================"
    echo ""
    echo "Available commands:"
    echo "  npm run dev      - Start development server"
    echo "  npm run build    - Build for production"
    echo "  npm run preview  - Preview production build"
    echo ""
    echo "Development server will be available at:"
    echo "  http://localhost:3000"
    echo ""
    echo "Make sure the backend is running at:"
    echo "  http://localhost:3001"
    echo ""
else
    echo ""
    echo "Error: Installation failed"
    exit 1
fi
