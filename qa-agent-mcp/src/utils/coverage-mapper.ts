/**
 * Coverage mapping types and utilities.
 * Maps acceptance criteria from Jira tickets to test coverage.
 */

export interface AcceptanceCriterion {
  /** Sequential ID: AC-1, AC-2, etc. */
  id: string;
  /** The raw text of the criterion */
  text: string;
  /** Whether the criterion was marked as checked (from checkbox syntax) */
  checked?: boolean;
}

export interface CoverageEntry {
  id: string;
  text: string;
  status: 'covered' | 'gap';
  testFile?: string;
  testResult?: string;
}

export interface TestFileContent {
  path: string;
  content: string;
}

/** Maximum number of characters from the AC text to use for fuzzy matching */
const TEXT_MATCH_LENGTH = 40;

/**
 * Escape special regex characters in a string so it can be used in a RegExp safely.
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Map acceptance criteria to test files.
 *
 * For each criterion, checks all test files for:
 *   1. The AC id (exact match, case-insensitive)
 *   2. The first 40 characters of the AC text (case-insensitive)
 *
 * Returns a CoverageEntry for each criterion indicating covered or gap.
 */
export function mapCoverage(
  criteria: AcceptanceCriterion[],
  testFiles: TestFileContent[]
): CoverageEntry[] {
  return criteria.map((ac) => {
    const idPattern = new RegExp(escapeRegex(ac.id), 'i');
    const textSnippet = ac.text.slice(0, TEXT_MATCH_LENGTH).trim();
    const textPattern = textSnippet.length > 0 ? new RegExp(escapeRegex(textSnippet), 'i') : null;

    for (const testFile of testFiles) {
      const matchesId = idPattern.test(testFile.content);
      const matchesText = textPattern ? textPattern.test(testFile.content) : false;

      if (matchesId || matchesText) {
        return {
          id: ac.id,
          text: ac.text,
          status: 'covered' as const,
          testFile: testFile.path,
        };
      }
    }

    return {
      id: ac.id,
      text: ac.text,
      status: 'gap' as const,
    };
  });
}
