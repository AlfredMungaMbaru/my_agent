/**
 * Tools for the Code Review Agent
 * Includes file analysis, commit message generation, and markdown output tools
 */

import { tool } from 'ai';
import { z } from 'zod';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

/**
 * Tool to get file changes in a directory using git diff
 */
export const getFileChangesInDirectoryTool = tool({
  description: 'Get git diff of file changes in a specified directory for code review',
  parameters: z.object({
    directoryPath: z.string().describe('Path to the directory to analyze for changes'),
    includeUntracked: z.boolean().default(false).describe('Include untracked files in the analysis'),
  }),
  execute: async ({ directoryPath, includeUntracked }) => {
    try {
      // Resolve the absolute path
      const absolutePath = path.resolve(directoryPath);
      
      // Check if directory exists
      if (!fs.existsSync(absolutePath)) {
        return `Error: Directory '${directoryPath}' does not exist.`;
      }

      // Check if it's a git repository
      const gitDir = path.join(absolutePath, '.git');
      if (!fs.existsSync(gitDir)) {
        return `Error: Directory '${directoryPath}' is not a git repository.`;
      }

      let changes = '';
      
      // Get staged changes
      try {
        const stagedDiff = execSync('git diff --cached', { 
          cwd: absolutePath, 
          encoding: 'utf8',
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer
        });
        if (stagedDiff.trim()) {
          changes += '=== STAGED CHANGES ===\n' + stagedDiff + '\n';
        }
      } catch (error) {
        // No staged changes or git error
      }

      // Get unstaged changes
      try {
        const unstagedDiff = execSync('git diff', { 
          cwd: absolutePath, 
          encoding: 'utf8',
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer
        });
        if (unstagedDiff.trim()) {
          changes += '=== UNSTAGED CHANGES ===\n' + unstagedDiff + '\n';
        }
      } catch (error) {
        // No unstaged changes
      }

      // Get untracked files if requested
      if (includeUntracked) {
        try {
          const untrackedFiles = execSync('git ls-files --others --exclude-standard', { 
            cwd: absolutePath, 
            encoding: 'utf8' 
          });
          
          if (untrackedFiles.trim()) {
            changes += '=== UNTRACKED FILES ===\n';
            const files = untrackedFiles.trim().split('\n');
            
            for (const file of files.slice(0, 10)) { // Limit to first 10 files
              const filePath = path.join(absolutePath, file);
              try {
                const content = fs.readFileSync(filePath, 'utf8');
                // Only include text files and limit size
                if (content.length < 50000 && !isBinaryFile(content)) {
                  changes += `\n--- NEW FILE: ${file} ---\n${content}\n`;
                }
              } catch (err) {
                changes += `\n--- NEW FILE: ${file} (unable to read) ---\n`;
              }
            }
          }
        } catch (error) {
          // No untracked files
        }
      }

      if (!changes.trim()) {
        return 'No changes detected in the repository. The working directory is clean.';
      }

      return changes;
    } catch (error) {
      return `Error analyzing directory: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
});

/**
 * Tool to generate conventional commit messages from git diff
 */
export const generateCommitMessageTool = tool({
  description: 'Generate a conventional commit message based on git diff content',
  parameters: z.object({
    gitDiff: z.string().describe('Git diff content to analyze for commit message generation'),
    maxLength: z.number().default(72).describe('Maximum length for the commit message'),
  }),
  execute: async ({ gitDiff, maxLength }) => {
    try {
      if (!gitDiff.trim()) {
        return 'No changes provided to generate commit message.';
      }

      // Simple analysis of the diff to determine commit type
      const diff = gitDiff.toLowerCase();
      let type = 'chore';
      let scope = '';
      let description = '';

      // Determine commit type based on diff content
      if (diff.includes('package.json') && diff.includes('"version"')) {
        type = 'chore';
        description = 'bump version';
      } else if (diff.includes('test') || diff.includes('spec')) {
        type = 'test';
        description = 'add/update tests';
      } else if (diff.includes('readme') || diff.includes('doc')) {
        type = 'docs';
        description = 'update documentation';
      } else if (diff.includes('fix') || diff.includes('bug') || diff.includes('error')) {
        type = 'fix';
        description = 'resolve issues';
      } else if (diff.includes('add') || diff.includes('new') || diff.includes('feat')) {
        type = 'feat';
        description = 'add new functionality';
      } else if (diff.includes('refactor') || diff.includes('rename') || diff.includes('move')) {
        type = 'refactor';
        description = 'improve code structure';
      } else if (diff.includes('style') || diff.includes('format')) {
        type = 'style';
        description = 'improve code formatting';
      }

      // Extract scope from file paths
      const fileMatches = gitDiff.match(/\+\+\+ b\/([^\/\n]+)/g);
      if (fileMatches && fileMatches.length > 0) {
        const dirs = fileMatches.map(match => match.replace(/\+\+\+ b\//, '').split('/')[0]);
        const uniqueDirs = [...new Set(dirs)];
        if (uniqueDirs.length === 1 && uniqueDirs[0] !== '') {
          scope = uniqueDirs[0];
        }
      }

      // Count changes for more specific description
      const addedLines = (gitDiff.match(/^\+[^+]/gm) || []).length;
      const removedLines = (gitDiff.match(/^-[^-]/gm) || []).length;
      const modifiedFiles = (gitDiff.match(/\+\+\+ b\//g) || []).length;

      // Enhance description based on change analysis
      if (modifiedFiles === 1) {
        const fileName = gitDiff.match(/\+\+\+ b\/([^\n]+)/)?.[1];
        if (fileName) {
          const baseName = path.basename(fileName, path.extname(fileName));
          description = `update ${baseName}`;
        }
      } else if (modifiedFiles > 1) {
        description = `update ${modifiedFiles} files`;
      }

      // Construct the commit message
      const scopeStr = scope ? `(${scope})` : '';
      let commitMessage = `${type}${scopeStr}: ${description}`;

      // Truncate if too long
      if (commitMessage.length > maxLength) {
        const availableLength = maxLength - type.length - scopeStr.length - 2; // 2 for ": "
        description = description.substring(0, availableLength - 3) + '...';
        commitMessage = `${type}${scopeStr}: ${description}`;
      }

      return commitMessage;
    } catch (error) {
      return `Error generating commit message: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
});

/**
 * Tool to write markdown review content to a file
 */
export const writeMarkdownReviewTool = tool({
  description: 'Write code review content to a markdown file',
  parameters: z.object({
    reviewContent: z.string().describe('The markdown content to write to the file'),
    fileName: z.string().default('CODE_REVIEW.md').describe('Name of the file to write the review to'),
    outputDirectory: z.string().default('.').describe('Directory to write the file to'),
  }),
  execute: async ({ reviewContent, fileName, outputDirectory }) => {
    try {
      // Resolve the output path
      const outputPath = path.resolve(outputDirectory);
      const filePath = path.join(outputPath, fileName);

      // Ensure the output directory exists
      if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
      }

      // Add timestamp header to the review
      const timestamp = new Date().toISOString();
      const fullContent = `# Code Review Report

**Generated:** ${timestamp}
**File:** ${fileName}

---

${reviewContent}

---

*This review was generated automatically by the Code Review Agent*
`;

      // Write the file
      fs.writeFileSync(filePath, fullContent, 'utf8');

      return `✅ Code review successfully written to: ${filePath}
📄 File size: ${Buffer.byteLength(fullContent, 'utf8')} bytes
📅 Generated: ${timestamp}`;
    } catch (error) {
      return `❌ Error writing review file: ${error instanceof Error ? error.message : String(error)}`;
    }
  },
});

/**
 * Helper function to detect binary files
 */
function isBinaryFile(content: string): boolean {
  // Simple heuristic: if content contains null bytes or high percentage of non-printable chars
  if (content.includes('\0')) return true;
  
  const nonPrintable = content.split('').filter(char => {
    const code = char.charCodeAt(0);
    return code < 32 && code !== 9 && code !== 10 && code !== 13; // Exclude tab, LF, CR
  }).length;
  
  return nonPrintable / content.length > 0.1; // More than 10% non-printable
}