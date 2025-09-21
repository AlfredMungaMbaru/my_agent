/**
 * Simple AI Agent using TypeScript + Bun + Vercel AI SDK + Google Gemini
 * 
 * SETUP INSTRUCTIONS:
 * 1. Install Bun (already done): curl -fsSL https://bun.sh/install | bash
 * 2. Install dependencies: bun install
 * 3. Set up your API key (choose one method):
 *    - Method A: Create .env file: cp .env.example .env (then edit with your key)
 *    - Method B: Export in shell: export GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
 * 4. Run the agent: bun run index.ts
 * 
 * Get your API key from: https://ai.google.dev/
 */

import { generateText } from 'ai';
import { google } from '@ai-sdk/google';

/**
 * Main function that demonstrates the AI agent functionality
 */
async function runAIAgent() {
  try {
    console.log('🤖 Starting AI Agent...\n');

    // Check if API key is available
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error('❌ Error: GOOGLE_GENERATIVE_AI_API_KEY is not set!');
      console.log('📝 Please set your API key using one of these methods:');
      console.log('   • Create .env file: cp .env.example .env (then edit)');
      console.log('   • Export in shell: export GOOGLE_GENERATIVE_AI_API_KEY=your_key');
      console.log('   • Get API key from: https://ai.google.dev/\n');
      process.exit(1);
    }

    console.log('✅ API key found, connecting to Gemini...\n');

    // Configure the Gemini model
    // Using gemini-1.5-flash for fast responses (note: gemini-2.5-flash may not be available yet)
    const model = google('models/gemini-1.5-flash');

    // Generate text using the AI model
    const result = await generateText({
      model,
      prompt: 'Hello! Please introduce yourself as an AI assistant and explain what you can help with in 2-3 sentences.',
      maxTokens: 150, // Limit response length
      temperature: 0.7, // Balance between creativity and consistency
    });

    // Display the results
    console.log('🎯 AI Response:');
    console.log('─'.repeat(50));
    console.log(result.text);
    console.log('─'.repeat(50));
    console.log(`📊 Stats: ${result.usage?.totalTokens || 'N/A'} tokens used`);
    console.log('✨ AI Agent completed successfully!\n');

  } catch (error) {
    console.error('❌ Error running AI agent:', error);
    
    // Provide helpful error messages
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        console.log('💡 Tip: Make sure your GOOGLE_GENERATIVE_AI_API_KEY is valid');
      } else if (error.message.includes('model')) {
        console.log('💡 Tip: Check if the model name is correct (try gemini-1.5-flash)');
      }
    }
    
    process.exit(1);
  }
}

// Run the AI agent
runAIAgent();

/**
 * USAGE EXAMPLES:
 * 
 * Basic usage:
 * $ bun run index.ts
 * 
 * With environment variable:
 * $ GOOGLE_GENERATIVE_AI_API_KEY=your_key bun run index.ts
 * 
 * Using .env file:
 * $ cp .env.example .env
 * $ # Edit .env with your API key
 * $ bun run index.ts
 */