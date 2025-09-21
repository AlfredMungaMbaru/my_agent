# My AI Agent

A simple AI Agent built with TypeScript, Bun, Vercel AI SDK, and Google Gemini.

## 🚀 Quick Start

### 1. Prerequisites
- [Bun](https://bun.sh/) (JavaScript runtime)
- Google AI API key from [ai.google.dev](https://ai.google.dev/)

### 2. Installation
```bash
# Install dependencies
bun install
```

### 3. Configuration
Choose one method to set your API key:

**Method A: Using .env file (recommended)**
```bash
cp .env.example .env
# Edit .env and add your API key
```

**Method B: Environment variable**
```bash
export GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
```

### 4. Run the Agent
```bash
# Run the AI agent
bun run index.ts

# Or use the npm script
bun run dev
```

## 📁 Project Structure
```
my-agent/
├── index.ts          # Main AI agent code
├── package.json       # Dependencies and scripts
├── .env.example      # Environment variables template
├── .gitignore        # Git ignore rules
└── README.md         # This file
```

## 🔧 How It Works

The AI agent:
1. **Imports** the Vercel AI SDK and Google provider
2. **Configures** the Gemini model (`gemini-1.5-flash`)
3. **Generates** text using the `generateText` function
4. **Displays** the response and usage statistics

## 🎯 Features

- ✅ Clean TypeScript implementation
- ✅ Error handling with helpful messages
- ✅ Environment variable support
- ✅ Usage statistics display
- ✅ Comprehensive logging

## 🛠️ Customization

You can modify the AI behavior by changing these parameters in `index.ts`:

```typescript
const result = await generateText({
  model,
  prompt: 'Your custom prompt here',
  maxTokens: 150,        // Response length limit
  temperature: 0.7,      // Creativity level (0-1)
});
```

## 📚 Learn More

- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)
- [Google AI for Developers](https://ai.google.dev/)
- [Bun Documentation](https://bun.sh/docs)

## 🐛 Troubleshooting

**"API key not found" error:**
- Make sure you've set `GOOGLE_GENERATIVE_AI_API_KEY`
- Check that your `.env` file is in the project root
- Verify your API key is valid

**"Model not found" error:**
- Ensure you're using a valid model name (e.g., `gemini-1.5-flash`)
- Check your API key has access to the Gemini models

**Dependencies not found:**
- Run `bun install` to install required packages
- Make sure Bun is properly installed