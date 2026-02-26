import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult as PwTestResult,
  FullResult,
} from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import type { TestContext, TestStep } from '../types/test-results';

const CONTEXTS_DIR = path.join(process.cwd(), 'test-results', 'contexts');

class TestContextReporter implements Reporter {
  onBegin(_config: FullConfig, _suite: Suite): void {
    if (!fs.existsSync(CONTEXTS_DIR)) {
      fs.mkdirSync(CONTEXTS_DIR, { recursive: true });
    }
  }

  onTestEnd(test: TestCase, result: PwTestResult): void {
    const testId = this.extractTestId(test);
    const startTime = result.startTime.getTime();
    const endTime = startTime + result.duration;

    const steps: TestStep[] = this.flattenSteps(result.steps, startTime);

    const context: TestContext & { savedAt: string } = {
      testId,
      testTitle: test.title,
      startTime,
      endTime,
      steps,
      consoleLogs: [],
      networkRequests: [],
      screenshots: result.attachments
        .filter((a) => a.contentType.startsWith('image/'))
        .map((a) => a.path || ''),
      videoPath: result.attachments.find((a) => a.contentType === 'video/webm')?.path,
      retryCount: result.retry,
      savedAt: new Date().toISOString(),
    };

    // Extract data from test attachments (populated by monitoring fixture)
    for (const attachment of result.attachments) {
      if (attachment.name === 'console-logs' && attachment.body) {
        try {
          context.consoleLogs = JSON.parse(attachment.body.toString());
        } catch {
          /* ignore parse errors */
        }
      }
      if (attachment.name === 'network-requests' && attachment.body) {
        try {
          context.networkRequests = JSON.parse(attachment.body.toString());
        } catch {
          /* ignore parse errors */
        }
      }
      if (attachment.name === 'dom-state' && attachment.body) {
        context.domState = attachment.body.toString().substring(0, 5000);
      }
    }

    const fileName = testId || 'unknown';
    const outputPath = path.join(CONTEXTS_DIR, `${fileName}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(context, null, 2));
  }

  onEnd(_result: FullResult): void {
    console.log(`\nTest contexts saved to: ${CONTEXTS_DIR}`);
  }

  /**
   * Flatten nested Playwright steps into a flat list of TestSteps
   */
  private flattenSteps(
    steps: PwTestResult['steps'],
    baseTime: number,
    counter = { value: 0 }
  ): TestStep[] {
    const result: TestStep[] = [];
    for (const step of steps) {
      counter.value++;
      result.push({
        stepNumber: counter.value,
        description: step.title,
        timestamp: baseTime + (step.duration || 0),
        source: 'auto',
        isFailed: step.error ? true : undefined,
      });
      // Recurse into child steps
      if (step.steps && step.steps.length > 0) {
        result.push(...this.flattenSteps(step.steps, baseTime, counter));
      }
    }
    return result;
  }

  /**
   * Extract test ID from file path or test title
   * Uses same strategies as original Cypress e2e.ts
   */
  private extractTestId(test: TestCase): string {
    const filePath = test.location.file;

    // Strategy 1: File path (e.g., FR-020-001.spec.ts)
    const fileMatch = filePath.match(/FR-(\d+)-(\d+)/);
    if (fileMatch) return `FR-${fileMatch[1]}-${fileMatch[2]}`;

    // Strategy 2: Test title bracket format [FR020-TC-015]
    const titleMatch = test.title.match(/\[FR(\d+)-TC-(\d+)\]/);
    if (titleMatch) {
      return `FR-${titleMatch[1].padStart(3, '0')}-${titleMatch[2].padStart(3, '0')}`;
    }

    // Strategy 3: Parent suite title
    const parentTitle = test.parent?.title || '';
    const suiteMatch = parentTitle.match(/FR-(\d+)-(\d+)/);
    if (suiteMatch) return `FR-${suiteMatch[1]}-${suiteMatch[2]}`;

    // Strategy 4: PD-042 format from file path
    const pdMatch = filePath.match(/PD-(\d+)/);
    if (pdMatch) {
      let hash = 0;
      for (let i = 0; i < test.title.length; i++) {
        hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
      }
      return `PD-${pdMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
    }

    // Strategy 5: FR-XXX only + hash
    const frOnlyMatch = filePath.match(/FR-(\d+)/);
    if (frOnlyMatch) {
      let hash = 0;
      for (let i = 0; i < test.title.length; i++) {
        hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
      }
      return `FR-${frOnlyMatch[1]}-${Math.abs(hash).toString(36).substring(0, 6)}`;
    }

    // Strategy 6: File basename + title hash
    const baseName = path.basename(filePath, '.spec.ts');
    let hash = 0;
    for (let i = 0; i < test.title.length; i++) {
      hash = ((hash << 5) - hash + test.title.charCodeAt(i)) | 0;
    }
    return `${baseName}-${Math.abs(hash).toString(36).substring(0, 6)}`;
  }
}

export default TestContextReporter;
