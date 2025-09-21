/**
 * Code Review Agent using TypeScript + Bun + Vercel AI SDK + Google Gemini
 * 
 * SETUP INSTRUCTIONS:
 * 1. Install Bun: curl -fsSL https://bun.sh/install | bash
 * 2. Install dependencies: bun install
 * 3. Set up your API key (choose one method):
 *    - Method A: Create .env file: cp .env.example .env (then edit with your key)
 *    - Method B: Export in shell: export GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
 * 4. Run the agent: bun run index.ts
 * 
 * USAGE EXAMPLES:
 * - Review changes in current directory: bun run index.ts
 * - Review specific directory: bun run index.ts ../other-project
 * - Custom prompt: bun run index.ts "Review the code changes and focus on security issues"
 * 
 * Get your API key from: https://ai.google.dev/
 */

import { generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { SYSTEM_PROMPT } from './prompts.js';
import { 
  getFileChangesInDirectoryTool, 
  generateCommitMessageTool, 
  writeMarkdownReviewTool 
} from './tools.js';

/**
 * Main Code Review Agent function
 */
async function runCodeReviewAgent() {
  try {
    console.log('🔍 Starting Code Review Agent...\n');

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

    // Parse command line arguments
    const args = process.argv.slice(2);
    let targetDirectory = '.';
    let userPrompt = '';

    // Determine if first argument is a directory or custom prompt
    if (args.length > 0) {
      if (args[0].includes('/') || args[0] === '.' || args[0] === '..') {
        targetDirectory = args[0];
        userPrompt = args.slice(1).join(' ');
      } else {
        userPrompt = args.join(' ');
      }
    }

    // Default prompt if none provided
    if (!userPrompt) {
      userPrompt = `Review the code changes in '${targetDirectory}' directory. Analyze for code quality, security issues, and best practices. Generate a commit message and write the review to CODE_REVIEW.md`;
    }

    console.log(`📂 Target directory: ${targetDirectory}`);
    console.log(`📝 Prompt: ${userPrompt}\n`);

    // Configure the Gemini model with tools
    const model = google('models/gemini-1.5-flash');

    // Generate response using AI with tools
    console.log('🤖 Analyzing code changes...\n');
    
    const result = await generateText({
      model,
      system: SYSTEM_PROMPT,
      prompt: userPrompt,
      tools: {
        getFileChanges: getFileChangesInDirectoryTool,
        generateCommitMessage: generateCommitMessageTool,
        writeMarkdownReview: writeMarkdownReviewTool,
      },
      maxToolRoundtrips: 5, // Allow multiple tool calls
      temperature: 0.3, // Lower temperature for more consistent code review
    });

    // Display the final review
    console.log('📋 Code Review Complete!');
    console.log('═'.repeat(60));
    console.log(result.text);
    console.log('═'.repeat(60));
    
    // Display tool usage statistics
    if (result.toolCalls && result.toolCalls.length > 0) {
      console.log(`\n� Tools used: ${result.toolCalls.length}`);
      result.toolCalls.forEach((call, index) => {
        console.log(`   ${index + 1}. ${call.toolName}`);
      });
    }

    console.log(`\n�📊 Stats: ${result.usage?.totalTokens || 'N/A'} tokens used`);
    console.log('✨ Code Review Agent completed successfully!\n');

  } catch (error) {
    console.error('❌ Error running Code Review Agent:', error);
    
    // Provide helpful error messages
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        console.log('💡 Tip: Make sure your GOOGLE_GENERATIVE_AI_API_KEY is valid');
      } else if (error.message.includes('model')) {
        console.log('💡 Tip: Check if the model name is correct (using gemini-1.5-flash)');
      } else if (error.message.includes('git')) {
        console.log('💡 Tip: Make sure you\'re in a git repository with changes to review');
      } else if (error.message.includes('permission')) {
        console.log('💡 Tip: Check file permissions in the target directory');
      }
    }
    
    process.exit(1);
  }
}

// Run the Code Review Agent
runCodeReviewAgent();

/**
 * USAGE EXAMPLES:
 * 
 * Basic usage (current directory):
 * $ bun run index.ts
 * 
 * Review specific directory:
 * $ bun run index.ts ../my-project
 * 
 * Custom prompt:
 * $ bun run index.ts "Focus on security vulnerabilities and performance issues"
 * 
 * Directory + custom prompt:
 * $ bun run index.ts ../my-project "Review for TypeScript best practices"
 * 
 * With environment variable:
 * $ GOOGLE_GENERATIVE_AI_API_KEY=your_key bun run index.ts
 * 
 * Using .env file:
 * $ cp .env.example .env
 * $ # Edit .env with your API key
 * $ bun run index.ts
 */