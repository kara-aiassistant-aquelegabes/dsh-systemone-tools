/**
 * Offline client test entry.
 *
 * Imports the case modules after the harness so `node --test` runs them all
 * under one process.
 */
import './client-registration.ts';
import './client-tabs.ts';
import './client-switches.ts';
import './client-web-search.ts';
import './client-model.ts';
import './client-activity.ts';
import './client-plugin-audit.ts';
import './client-activity-pagination.ts';
import './client-layout.ts';
import './client-source.ts';
