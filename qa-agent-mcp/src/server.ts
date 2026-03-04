import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

// Tool registrations
import { registerReadConventions } from './tools/read-conventions.js';
import { registerListPageObjects } from './tools/list-page-objects.js';
import { registerWriteTestFile } from './tools/write-test-file.js';
import { registerValidateTypescript } from './tools/validate-typescript.js';
import { registerGetCoverageMap } from './tools/get-coverage-map.js';
import { registerFetchJiraTicket } from './tools/fetch-jira-ticket.js';
import { registerInspectPage } from './tools/inspect-page.js';
import { registerRefreshAuth } from './tools/refresh-auth.js';
import { registerRunTests } from './tools/run-tests.js';
import { registerGetTestResults } from './tools/get-test-results.js';
import { registerGetFailureDetails } from './tools/get-failure-details.js';
import { registerGenerateAuditHtml } from './tools/generate-audit-html.js';
import { registerPublishReport } from './tools/publish-report.js';

const server = new McpServer(
  {
    name: 'qa-agent',
    version: '0.1.0',
  },
  {
    capabilities: { logging: {} },
  }
);

// Phase 3: Simple tools
registerReadConventions(server);
registerListPageObjects(server);
registerWriteTestFile(server);
registerValidateTypescript(server);
registerGetCoverageMap(server);

// Phase 4: External integration tools
registerFetchJiraTicket(server);
registerInspectPage(server);
registerRefreshAuth(server);

// Phase 5: Execution tools
registerRunTests(server);
registerGetTestResults(server);
registerGetFailureDetails(server);

// Phase 6: Reporting tools
registerGenerateAuditHtml(server);
registerPublishReport(server);

// Connect via stdio
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('QA Agent MCP Server v0.1.0 running on stdio');
