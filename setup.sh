#!/bin/bash

# Vibe Commerce - Quick Setup Script
# Run this script to set up the entire project

echo " Setting up Vibe Commerce..."
echo ""

# Check Node.js
if ! command -v node &> /dev/null
then
    echo " Node.js is not installed. Please install Node.js first."
    exit 1
fi

echo "Node.js version: $(node -v)"
echo ""

# Backend Setup
echo "📦 Setting up Backend..."
cd backend
npm install
if [ ! -f .env ]; then
    cp .env.example .env
    echo " Created .env file (please update with your MongoDB URI)"
fi
cd ..
echo ""

# Frontend Setup
echo "📦 Setting up Frontend..."
cd frontend
npm install
cd ..
echo ""

echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Update backend/.env with your MongoDB connection string"
echo "2. Start MongoDB (if using local): mongod"
echo "3. Start backend: cd backend && npm run dev"
echo "4. Start frontend (new terminal): cd frontend && npm start"
echo ""
echo " Visit http://localhost:3000 to view the app!"
echo ""