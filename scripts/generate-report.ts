#!/usr/bin/env ts-node
/**
 * Generate Report Script
 * Processes Playwright test results and contexts into a unified report
 *
 * Usage: npm run sheets:generate
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  loadPlaywrightResults,
  loadTestContexts,
  processResults,
  groupByFr,
} from '../lib/reporters/test-reporter';

const RESULTS_DIR = path.join(process.cwd(), 'test-results');
const PLAYWRIGHT_JSON = path.join(RESULTS_DIR, 'json', 'results.json');
const CONTEXTS_DIR = path.join(RESULTS_DIR, 'contexts');
const OUTPUT_FILE = path.join(RESULTS_DIR, 'sheets-report.json');

async function generateReport(): Promise<void> {
  console.log('📊 Generating test report...\n');

  if (!fs.existsSync(PLAYWRIGHT_JSON)) {
    console.error(`❌ Playwright report not found: ${PLAYWRIGHT_JSON}`);
    console.log('   Run tests first: npm run pw:test');
    process.exit(1);
  }

  // Load artifact base URL from environment or file
  let artifactBaseUrl: string | undefined;
  const artifactUrlFile = path.join(RESULTS_DIR, 'artifact-base-url.txt');
  if (fs.existsSync(artifactUrlFile)) {
    artifactBaseUrl = fs.readFileSync(artifactUrlFile, 'utf-8').trim();
  } else if (process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID) {
    artifactBaseUrl = `https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;
  }

  console.log('📂 Loading Playwright results...');
  const report = loadPlaywrightResults(PLAYWRIGHT_JSON);
  if (!report) {
    console.error('❌ Failed to load Playwright report');
    process.exit(1);
  }
  console.log(`   Report loaded (${report.stats.expected + report.stats.unexpected} tests)`);

  console.log('📂 Loading test contexts...');
  const contexts = loadTestContexts(CONTEXTS_DIR);
  console.log(`   Found ${contexts.byId.size} context file(s) (${contexts.byTitle.size} by title)`);

  console.log('\n🔄 Processing results...');
  const results = processResults(report, contexts, artifactBaseUrl);
  console.log(`   Processed ${results.length} test result(s)`);

  const grouped = groupByFr(results);
  console.log(`   Found ${grouped.size} FR group(s):`);
  grouped.forEach((tests, frNumber) => {
    const passed = tests.filter((t) => t.status === 'PASSED').length;
    const failed = tests.filter((t) => t.status === 'FAILED').length;
    console.log(`     ${frNumber}: ${tests.length} tests (${passed} passed, ${failed} failed)`);
  });

  const reportData = {
    generatedAt: new Date().toISOString(),
    artifactBaseUrl,
    summary: {
      totalTests: results.length,
      passed: results.filter((r) => r.status === 'PASSED').length,
      failed: results.filter((r) => r.status === 'FAILED').length,
      frGroups: grouped.size,
    },
    results,
  };

  // Ensure output directory exists
  const outputDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(reportData, null, 2));
  console.log(`\n✅ Report generated: ${OUTPUT_FILE}`);

  console.log('\n📈 Summary:');
  console.log(`   Total Tests: ${reportData.summary.totalTests}`);
  console.log(`   Passed: ${reportData.summary.passed}`);
  console.log(`   Failed: ${reportData.summary.failed}`);
  const passRate =
    reportData.summary.totalTests > 0
      ? ((reportData.summary.passed / reportData.summary.totalTests) * 100).toFixed(1)
      : '0.0';
  console.log(`   Pass Rate: ${passRate}%`);
}

generateReport().catch((error) => {
  console.error('❌ Failed to generate report:', error);
  process.exit(1);
});
