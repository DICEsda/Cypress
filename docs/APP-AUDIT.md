# WasteHero Platform - Staging App Audit

> **Audit Date**: February 17, 2026
> **Environment**: Staging (`https://app-staging.wastehero.io`)
> **Authenticated User**: Jack Spinola (`jspinola@wastehero.io`) - Admin
> **App Title**: WasteHero Platform
> **Primary Language**: Finnish (UI), Danish/Norwegian (Metabase embeds), English (mixed)
> **Tech Stack**: React SPA, Ant Design (rc-menu), Mapbox GL, Metabase embedded dashboards

---

## Table of Contents

1. [Login Page](#1-login-page)
2. [Global Layout](#2-global-layout)
3. [Navigation Map](#3-navigation-map)
4. [Page Inventory](#4-page-inventory)
5. [Common UI Patterns](#5-common-ui-patterns)
6. [Known Bugs](#6-known-bugs)
7. [Console Errors](#7-console-errors)
8. [Settings Page Structure](#8-settings-page-structure)
9. [Selector Reference](#9-selector-reference)

---

## 1. Login Page

**URL**: `https://app-staging.wastehero.io/login` (redirects to `/` which shows the login form)

### DOM Structure

| Element        | Selector                            | Notes                                           |
| -------------- | ----------------------------------- | ----------------------------------------------- |
| Email input    | `input[placeholder="Username"]`     | Label says "Username", accepts email            |
| Password input | `input[placeholder="Password"]`     | Standard password field                         |
| Login button   | `button` containing text `"Log in"` | No `data-testid`, no `type="submit"` explicitly |
| Logo           | `img` (WasteHero logo)              | Displayed above the form                        |

### Confirmed Selectors

```typescript
// These selectors work on the live staging login page:
cy.get('input[placeholder="Username"]'); // email/username field
cy.get('input[placeholder="Password"]'); // password field
cy.contains('button', 'Log in'); // submit button
```

### Login Behavior

- Successful login redirects to `/app/dashboard`
- URL pattern: login page is at root `/` or `/login`
- After login, URL should NOT include `/login`
- Session uses cookies (mixpanel cookies present, NOT `connect.sid`)
- The app does NOT use `data-testid` attributes anywhere

---

## 2. Global Layout

Every authenticated page shares the same layout structure:

### Header Bar

| Element            | Selector / Description                                     | Finnish Label    |
| ------------------ | ---------------------------------------------------------- | ---------------- |
| Collapse sidebar   | `button[aria-label="Collapse sidebar"]`                    | -                |
| Logo               | `img[alt="Waste logo icon"]`                               | -                |
| Page title         | Static text in header (varies per page)                    | e.g. "Kojelauta" |
| Warning icon       | `img[alt="warning"]` (Ant Design icon)                     | -                |
| Search command     | `button` containing `"Search..."` and `"Ctrl+K"`           | -                |
| Notifications bell | `img[alt="bell"]`                                          | -                |
| Help icon          | `img[alt="question-circle"]`                               | -                |
| Settings link      | `a[href="/app/settings/company/Q29tcGFueVR5cGU6MTAyMA=="]` | -                |
| User avatar        | Static text `"JS"` (initials of Jack Spinola)              | -                |

### Header CSS Classes

```
header.ant-layout-header.sc-fsvrbR.kWIlgN
```

### Sidebar

| Element         | Selector                                      | Notes                   |
| --------------- | --------------------------------------------- | ----------------------- |
| Sidebar wrapper | `div.ant-layout.ant-layout-has-sider`         | Ant Design layout       |
| Search menu     | `button` containing `"Search menu..."`        | Quick menu search       |
| Menu            | `[role="menu"]` with `orientation="vertical"` | Ant Design rc-menu      |
| Menu items      | `[role="menuitem"]`                           | Each has `data-menu-id` |

### Sidebar Menu Items (data-menu-id values)

| Menu Item        | Finnish Label    | `data-menu-id`                          | Has Submenu |
| ---------------- | ---------------- | --------------------------------------- | ----------- |
| Data & Analytics | Data & Analytics | `rc-menu-uuid-*-1-dashboard`            | Yes         |
| Customers        | Asiakkaat        | `rc-menu-uuid-*-1-customer_management`  | Yes         |
| Tickets          | Tiketit          | `rc-menu-uuid-*-1-tickets`              | Yes         |
| Operations       | Operations       | `rc-menu-uuid-*-1-operation_management` | Yes         |
| Fleet            | Fleet            | `rc-menu-uuid-*-1-fleet_management`     | Yes         |
| Assets           | Omaisuuserat     | `rc-menu-uuid-*-1-asset_management`     | Yes         |
| Alerts           | Halytykset       | `rc-menu-uuid-*-1-notifications`        | No          |

> **Note**: The `rc-menu-uuid-*` prefix contains a dynamic UUID per session. Use `[data-menu-id*="dashboard"]` pattern to match.

---

## 3. Navigation Map

### Complete URL Map

```
Data & Analytics
  +-- Overview          /app/dashboard                                    WORKS (Metabase iframe)
  +-- Dashboards        /app/analytics/dashboards                         FEATURE-GATED
  +-- Data Exports      /app/analytics/exports                            WORKS (empty table)
  +-- Classic Exports   /app/analytics/classic-exports                    WORKS (via direct URL only)
  +-- Data Imports      /app/analytics/imports                            WORKS

Customers (Asiakkaat)
  +-- Properties        /app/customer-management/properties               BROKEN (TypeError crash)
  +-- Map View          /app/customer-management/properties/map           BROKEN (TypeError crash)
  +-- Groups            /app/customer-management/property-groups          WORKS (empty table)
  +-- Contacts          /app/customer-management/contacts                 BROKEN (TypeError crash)
  +-- SMS/Email Service /app/customer-management/subscriptions            WORKS

Tickets (Tiketit)
  +-- Overview          /app/tickets                                      WORKS (list view)
  +-- Map View          /app/tickets/map                                  WORKS (Mapbox map)
  +-- Kanban            /app/tickets/kanban                               WORKS (kanban board)
  +-- Customer Inbox    /app/tickets/customer-inbox                       WORKS

Operations
  +-- Routes            /app/operation-management/routes                  WORKS (empty table)
  +-- Route Schemes     /app/operation-management/route-schemes           WORKS (empty table)
  +-- Pickup History    /app/operation-management/pickup-history          WORKS (empty table)
  +-- Weight Control    /app/operation-management/weight-control/need-approval WORKS

Fleet
  +-- Vehicles          /app/fleet-management/vehicles                    WORKS (empty table)
  +-- Drivers           /app/fleet-management/drivers                     WORKS (empty table)
  +-- Locations         /app/fleet-management/locations                   WORKS (empty table)
  +-- Planning          /app/fleet-management/planning                    BROKEN (404)

Assets (Omaisuuserat)
  +-- Containers        /app/asset-management/containers                  WORKS (empty table)
  +-- Map View          /app/asset-management/containers/map              WORKS (Mapbox map)
  +-- Groups            /app/asset-management/container-group             WORKS (empty table)

Alerts (Halytykset)    /app/customer-management/properties               BROKEN (misroutes + crash)

Settings (Asetukset)   /app/settings/company/Q29tcGFueVR5cGU6MTAyMA==    WORKS (full settings hub)
```

### Page Status Summary

| Status        | Count | Pages                                                                                                        |
| ------------- | ----- | ------------------------------------------------------------------------------------------------------------ |
| WORKS         | 20    | Dashboard, Exports, Imports, Groups, SMS/Email, Tickets (4), Operations (4), Fleet (3), Assets (3), Settings |
| BROKEN        | 5     | Properties, Properties Map, Contacts, Alerts, Fleet Planning                                                 |
| FEATURE-GATED | 1     | Analytics Dashboards                                                                                         |

---

## 4. Page Inventory

### 4.1 Dashboard (Kojelauta)

**URL**: `/app/dashboard`
**Page Title**: "Kojelauta"

Contains an embedded Metabase dashboard via `<iframe>`:

| Metabase Widget              | Heading Level | Text                             |
| ---------------------------- | ------------- | -------------------------------- |
| Routes count                 | H1 + H3       | "0" / "Routes"                   |
| Containers count             | H1 + H3       | "0" / "Containers"               |
| Completed count              | H1 + H3       | "0" / "Completed"                |
| Not completed count          | H1 + H3       | "0" / "Not completed"            |
| Containers by Waste Fraction | -             | "Ingen resultater!" (No results) |
| Containers by Container Type | -             | "Ingen resultater!" (No results) |
| Tickets created over time    | -             | "Ingen resultater!" (No results) |
| Stops completed over time    | -             | (chart area)                     |
| Routes started over time     | -             | "Ingen resultater!" (No results) |

**Iframe selector**: `iframe` (there's typically one iframe on the dashboard page)
**Metabase "Download as PDF" button**: Inside iframe, `button` containing "Download som PDF"

### 4.2 Tickets - Overview (Kaikki tiketit)

**URL**: `/app/tickets`
**Page Title**: "Kaikki tiketit"

**Toolbar Elements**:

| Element             | Selector / Description                                         | Finnish Label                                               |
| ------------------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| Favorites           | `button` containing `"star"` icon + `"caret-down"`             | -                                                           |
| Filter              | `button` containing `"filter"` icon + `"caret-down"`           | -                                                           |
| Date range          | `button` containing `"calendar"` + date text + `"caret-down"`  | "Luotu Viimeiset 30 paivaa"                                 |
| Search (ticket)     | `textbox` with placeholder containing "tiketti astian"         | "Hae tiketti astian tunnisteella, kiinteiston tunnisteella" |
| Search (address)    | `textbox` with placeholder "Osoitetiedot"                      | "Osoitetiedot"                                              |
| Reset all           | `button` containing "Nollaa kaikki" (disabled when no filters) | "Nollaa kaikki"                                             |
| View toggle: List   | `radio` with `"unordered-list"` (checked by default)           | -                                                           |
| View toggle: Map    | `radio` with `"environment"`                                   | -                                                           |
| View toggle: Kanban | `radio` with `"project"`                                       | -                                                           |
| Action dropdown     | `button` containing "Toiminto"                                 | "Toiminto"                                                  |
| Column settings     | `button` containing `"insert-row-right"`                       | -                                                           |
| Select all          | `checkbox` with label "Select all" (disabled when empty)       | "Select all"                                                |

**Table Columns** (Finnish):

| Column Header (FI)   | English Equivalent |
| -------------------- | ------------------ |
| Tiketin tunniste     | Ticket ID          |
| Tikettityyppi        | Ticket type        |
| Tiketin tila         | Ticket status      |
| Tiketin prioriteetti | Ticket priority    |
| Vastuuhenkilo        | Responsible person |
| Luotu                | Created            |
| Osoitetiedot         | Address details    |
| Ilmoittaja           | Reporter           |

**Empty State**: Image + text "Ei loydetty tietoja" ("No data found")

### 4.3 Tickets - Map View

**URL**: `/app/tickets/map`
**Page Title**: "Kaikki tiketit" (same as overview)

Same toolbar as Tickets Overview, with "environment" radio checked.
Contains a Mapbox GL map with:

- Color-by legend panel
- Street/Satellite toggle

### 4.4 Tickets - Kanban (Tketti-kanban)

**URL**: `/app/tickets/kanban`
**Page Title**: "Tketti-kanban" (note the typo: should be "Tiketti-kanban")

Same toolbar, with "project" radio checked.
Shows: "Tikettityypit" ("Ticket types") label + empty state "Valitse kohde vasemmalta" ("Select an item from the left").

### 4.5 Tickets - Customer Inbox

**URL**: `/app/tickets/customer-inbox`
**Page Title**: "Asiakasviestit" ("Customer messages")

### 4.6 Operations - Routes (Kaikki reitit)

**URL**: `/app/operation-management/routes`
**Page Title**: "Kaikki reitit"

**Toolbar**: Standard (Favorites, Filter, Date range "Viimeiset 7 paivaa", Search "Hae", Address "Osoitetiedot", Reset all, Action, Column settings)

**Table Columns** (Finnish):

| Column Header (FI)      | English Equivalent |
| ----------------------- | ------------------ |
| Reitin tunniste         | Route ID           |
| Tila                    | Status             |
| Jatejae                 | Waste fraction     |
| Lopeta                  | Stop               |
| EST aloitusaika         | EST start time     |
| Suunnitellut ajoneuvot  | Planned vehicles   |
| Suunniteltu kuljettaja  | Planned driver     |
| Kuljettajat reitilla    | Drivers on route   |
| Kaytossa oleva ajoneuvo | Active vehicle     |
| Reittisuunnitelma       | Route scheme       |

### 4.7 Operations - Route Schemes

**URL**: `/app/operation-management/route-schemes`
**Page Title**: "Kaikki reittisuunnitelmat"

### 4.8 Operations - Pickup History

**URL**: `/app/operation-management/pickup-history`
**Page Title**: "Kerayshistoria"

### 4.9 Operations - Weight Control

**URL**: `/app/operation-management/weight-control/need-approval`
**Page Title**: "Painonvalvonta"

### 4.10 Fleet - Vehicles (Kaikki ajoneuvot)

**URL**: `/app/fleet-management/vehicles`
**Page Title**: "Kaikki ajoneuvot"

**Toolbar**: Standard (no date range, no address search)

**Table Columns** (Finnish):

| Column Header (FI)      | English Equivalent |
| ----------------------- | ------------------ |
| Ajoneuvon nimi          | Vehicle name       |
| Tila                    | Status             |
| Ensisijainen kuljettaja | Primary driver     |
| Kuljettajat             | Drivers            |
| Integraatio             | Integration        |

### 4.11 Fleet - Drivers

**URL**: `/app/fleet-management/drivers`
**Page Title**: "Kaikki kuljettajat"

### 4.12 Fleet - Locations

**URL**: `/app/fleet-management/locations`
**Page Title**: "Sijainnit"

### 4.13 Assets - Containers (Kaikki astiat)

**URL**: `/app/asset-management/containers`
**Page Title**: "Kaikki astiat"

**Toolbar**: Standard + view toggle (List/Map), includes specialized search fields:

| Element                | Selector / Placeholder                     | Finnish Label      |
| ---------------------- | ------------------------------------------ | ------------------ |
| Address search         | `textbox` placeholder "Astian osoite"      | Astian osoite      |
| Property number search | `textbox` placeholder "Kiinteiston numero" | Kiinteiston numero |
| Container ID search    | `textbox` placeholder "Astian ID"          | Astian ID          |

**Table Columns** (Finnish):

| Column Header (FI) | English Equivalent |
| ------------------ | ------------------ |
| Astian ID          | Container ID       |
| Tila               | Status             |
| Jatejae            | Waste fraction     |
| Astian tyyppi      | Container type     |
| Astian osoite      | Container address  |
| Keraysasetus       | Collection setting |
| Viimeinen kerays   | Last collection    |

### 4.14 Assets - Container Map View

**URL**: `/app/asset-management/containers/map`
Same toolbar as Containers, with "environment" radio checked. Mapbox map.

### 4.15 Assets - Container Groups

**URL**: `/app/asset-management/container-group`
**Page Title**: "Kaikki astiaryhmien"

### 4.16 Customers - Property Groups (Kaikki kiinteistoyryhmat)

**URL**: `/app/customer-management/property-groups`
**Page Title**: "Kaikki kiinteistoryhmit"

**Table Columns** (Finnish):

| Column Header (FI) | English Equivalent |
| ------------------ | ------------------ |
| Nimi               | Name               |
| Tyyppi             | Type               |
| Yritys             | Company            |
| Luotu              | Created            |
| Jateastiat         | Waste containers   |

### 4.17 Customers - SMS/Email Service

**URL**: `/app/customer-management/subscriptions`
**Page Title**: "SMS/Email Service"

### 4.18 Data Exports (Analytiikkaviennit)

**URL**: `/app/analytics/exports`
**Page Title**: "Analytiikkaviennit"

**Table Columns** (Finnish):

| Column Header (FI)         | English Equivalent      |
| -------------------------- | ----------------------- |
| Viennin nimi               | Export name             |
| Luonut                     | Created by              |
| Viimeksi vienyt            | Last exported by        |
| Viimeinen vienti           | Last export             |
| Ajasta vienti              | Schedule export         |
| Vientityyppi               | Export type             |
| Projekti                   | Project                 |
| Luotu                      | Created                 |
| Historiallinen vientimaara | Historical export count |
| Edistyminen                | Progress                |
| Tila                       | Status                  |

### 4.19 Data Imports

**URL**: `/app/analytics/imports`

### 4.20 Classic Exports

**URL**: `/app/analytics/classic-exports`
**Note**: Only works via direct URL navigation. SPA routing from sidebar crashes with TypeError.

---

## 5. Common UI Patterns

### 5.1 Standard List Page Toolbar

Almost every list page has this consistent toolbar:

```
[Star/Favorites] [Filter] [Date Range?] [Search?] [Address?] [Reset All] [View Toggle?] [Action] [Column Settings]
```

**Selectors for toolbar elements**:

```typescript
// Favorites button
cy.get('main').find('button').contains('star');

// Filter button
cy.get('main').find('button').contains('filter');

// Date range button (not on all pages)
cy.get('main').find('button').contains('calendar');

// Search input (varies per page)
cy.get('main').find('input[type="text"]'); // generic
cy.get('input[placeholder="Hae"]'); // simple search

// Reset all button
cy.contains('button', 'Nollaa kaikki');

// Action dropdown
cy.contains('button', 'Toiminto');

// Column settings
cy.get('button').find('img[alt="insert-row-right"]').parent();

// View toggle (List/Map/Kanban) - present on Tickets and Containers
cy.get('input[type="radio"]'); // radio group
```

### 5.2 Empty State

When a table has no data:

```typescript
// Empty state image
cy.get('img[alt="empty"]');

// Empty state text
cy.contains('Ei loydetty tietoja'); // "No data found"
```

### 5.3 Table Structure

Tables use Ant Design's Table component:

```typescript
// Table headers
cy.get('th[class*="ant-table-cell"]'); // or just 'th'
cy.get('[role="columnheader"]');

// Table rows
cy.get('table tbody tr');
cy.get('tr[class*="ant-table-row"]');

// Select all checkbox (when present)
cy.get('input[type="checkbox"][aria-label="Select all"]');
```

### 5.4 Map Views

Map pages use Mapbox GL JS:

```typescript
// Mapbox canvas
cy.get('canvas.mapboxgl-canvas');

// Map container
cy.get('.mapboxgl-map');

// Street/Satellite toggle
// (specific selectors vary)
```

### 5.5 Ant Design Component Classes

| Component    | CSS Class Prefix      |
| ------------ | --------------------- |
| Menu         | `.ant-menu-*`         |
| Layout       | `.ant-layout-*`       |
| Button       | `.ant-btn-*`          |
| Table        | `.ant-table-*`        |
| Input        | `.ant-input-*`        |
| Select       | `.ant-select-*`       |
| Checkbox     | `.ant-checkbox-*`     |
| Radio        | `.ant-radio-*`        |
| Modal        | `.ant-modal-*`        |
| Notification | `.ant-notification-*` |
| Tooltip      | `.ant-tooltip-*`      |
| Dropdown     | `.ant-dropdown-*`     |
| Tabs         | `.ant-tabs-*`         |

---

## 6. Known Bugs

### BUG-001: TypeError crash on Customer pages

**Affected Pages**: Properties, Properties Map View, Contacts, Alerts
**Error**: `TypeError: Cannot read properties of undefined (reading 'replace')`
**Frequency**: 10-20 console errors per page load
**Severity**: Critical - pages are unusable
**Impact**: Cannot test any Customer Properties or Contacts functionality

### BUG-002: SPA Router Misrouting

**Affected**: Sidebar navigation clicks
**Behavior**: Clicking sidebar menu items frequently navigates to wrong pages. The app fires automatic `pushState` with `RESET_HISTORY` actions ~5 seconds after page load, overriding the intended navigation.
**Workaround**: Use direct URL navigation (`cy.visit('/app/...')`) instead of sidebar clicks.

### BUG-003: Fleet Planning 404

**URL**: `/app/fleet-management/planning`
**Error**: "Route not found" (React Router 404)
**Severity**: Medium - feature may not be implemented yet

### BUG-004: Alerts Misrouting

**URL**: Should be `/app/notifications` or similar
**Behavior**: Clicking "Halytykset" (Alerts) in sidebar navigates to `/app/customer-management/properties` then crashes (BUG-001)
**Severity**: High

### BUG-005: Classic Exports SPA Navigation Crash

**URL**: `/app/analytics/classic-exports`
**Behavior**: Navigating via sidebar or SPA routing triggers TypeError crash. Works fine via direct URL (`cy.visit()`).
**Severity**: Medium

### BUG-006: Kanban Title Typo

**Page**: Tickets > Kanban
**Current**: "Tketti-kanban"
**Expected**: "Tiketti-kanban"
**Severity**: Low (cosmetic)

### BUG-007: Mixed Language Labels

**Behavior**: UI is Finnish, but Metabase embeds show Danish/Norwegian ("Ingen resultater!", "Download som PDF", "Klar"), and some Settings descriptions are in English.
**Severity**: Low (localization issue)

### BUG-008: Empty Staging Data

**All data tables are empty** on staging. No routes, containers, tickets, vehicles, drivers, contacts, or properties have been seeded.
**Impact**: Cannot test data-dependent features like filtering, sorting, pagination, or row interactions.

### BUG-009: Analytics Dashboards Feature-Gated

**URL**: `/app/analytics/dashboards`
**Behavior**: Page loads but shows a feature gate / "coming soon" type message.

---

## 7. Console Errors

### Recurring Errors (Every Page)

| Error                           | Type    | Description                          |
| ------------------------------- | ------- | ------------------------------------ |
| `Manifest: Line 1 Syntax error` | Warning | PWA manifest parse failure           |
| HTTP 410 (Gone)                 | Network | Deprecated API endpoint still called |
| HTTP 429 (Too Many Requests)    | Network | Rate limiting on certain API calls   |

### Page-Specific Errors

| Page                          | Error                                                                | Count |
| ----------------------------- | -------------------------------------------------------------------- | ----- |
| Properties                    | `TypeError: Cannot read properties of undefined (reading 'replace')` | 10-20 |
| Properties Map                | Same TypeError                                                       | 10-20 |
| Contacts                      | Same TypeError                                                       | 10-20 |
| Alerts                        | Same TypeError (redirected to Properties)                            | 10-20 |
| Classic Exports (via SPA nav) | TypeError                                                            | 5-10  |

---

## 8. Settings Page Structure

**URL**: `/app/settings/company/Q29tcGFueVR5cGU6MTAyMA==`
**Page Title**: "Asetukset"

### User Profile Section

| Element       | Content / Selector            |
| ------------- | ----------------------------- |
| User initials | "JS"                          |
| Greeting      | "Hei" ("Hello")               |
| User name     | "Jack Spinola"                |
| User email    | "jspinola@wastehero.io"       |
| Edit profile  | `button` containing "Muokkaa" |

### Company Section

| Element      | Content                                     |
| ------------ | ------------------------------------------- |
| Company logo | `img[alt="company-logo"]`                   |
| Label        | "Yrityksesi" ("Your company")               |
| Company name | "wastehero.io"                              |
| Address      | "Kelloportinkatu 1, 33100 Tampere, Finland" |
| Edit company | `button` containing "Muokkaa"               |

### Projects Section

| Element    | Selector                        |
| ---------- | ------------------------------- |
| Label      | "Projektit" ("Projects")        |
| Add button | `button` containing "plus" icon |
| Search     | `textbox` placeholder "Search"  |

### Settings Categories

#### Jarjestelma (System)

| Setting                 | Finnish Label                  | English Equivalent      | Icon         |
| ----------------------- | ------------------------------ | ----------------------- | ------------ |
| Company system settings | Yrityksen jarjestelmaasetukset | Company system settings | setting      |
| Email accounts          | Sahkopostitilit                | Email accounts          | mail         |
| User management         | Kayttajien hallinta            | User management         | user         |
| Alert rules             | Halytyssaannot                 | Alert rules             | notification |
| System history          | Jarjestelman historia          | System history          | history      |

#### Alusta (Platform)

| Setting              | Finnish Label       | English Equivalent     | Icon      |
| -------------------- | ------------------- | ---------------------- | --------- |
| Asset management     | Omaisuuden hallinta | Asset management       | delete    |
| Operation management | Toiminnon hallinta  | Operation management   | control   |
| Tickets              | Tiketit             | Tickets                | project   |
| Customer management  | Asiakashallinta     | Customer management    | smile     |
| Vehicle management   | Ajoneuvohallinta    | Vehicle management     | compass   |
| Documents            | Asiakirjat          | Documents              | file-text |
| Custom fields        | Mukautetut kentat   | Custom fields          | profile   |
| Contacts             | Yhteystiedot        | Contacts/Notifications | comment   |

#### Muut jarjestelmat (Other Systems)

| Setting         | Finnish Label      | English Equivalent | Icon   |
| --------------- | ------------------ | ------------------ | ------ |
| Customer portal | Asiakasportaali    | Customer portal    | smile  |
| Navigation app  | Navigointisovellus | Navigation app     | tablet |

#### Integraatiot (Integrations)

| Setting      | Finnish Label            | Icon |
| ------------ | ------------------------ | ---- |
| Criipto      | Criipto (MitID settings) | api  |
| Digital mail | Sahkoinen posti          | mail |
| KMD Easy     | KMD Easy                 | api  |
| BBR          | BBR - ja Boligregistret  | api  |
| EG Xellent   | EG Xellent               | api  |

#### Urakoitsijat (Contractors)

| Setting | Finnish Label | Icon |
| ------- | ------------- | ---- |
| Verdis  | Verdis        | api  |

#### Laitteistot (Hardware)

| Setting           | Finnish Label                     | Icon  |
| ----------------- | --------------------------------- | ----- |
| Fill level sensor | Tayttotason anturi (Tulossa pian) | block |

> "Tulossa pian" = "Coming soon"

---

## 9. Selector Reference

### Universal Selectors (work on every authenticated page)

```typescript
// === HEADER ===
cy.get('header'); // Header bar
cy.get('button[aria-label="Collapse sidebar"]'); // Sidebar toggle
cy.get('img[alt="Waste logo icon"]'); // Logo
cy.get('button').contains('Search...'); // Command palette

// === SIDEBAR ===
cy.get('[role="menu"]'); // Main menu
cy.get('[role="menuitem"]'); // All menu items

// Specific menu items (use partial data-menu-id match)
cy.get('[data-menu-id*="dashboard"]'); // Data & Analytics
cy.get('[data-menu-id*="customer_management"]'); // Customers
cy.get('[data-menu-id*="tickets"]'); // Tickets
cy.get('[data-menu-id*="operation_management"]'); // Operations
cy.get('[data-menu-id*="fleet_management"]'); // Fleet
cy.get('[data-menu-id*="asset_management"]'); // Assets
cy.get('[data-menu-id*="notifications"]'); // Alerts

// === MAIN CONTENT ===
cy.get('main'); // Main content area

// === STANDARD TOOLBAR ===
cy.contains('button', 'Nollaa kaikki'); // Reset all
cy.contains('button', 'Toiminto'); // Action dropdown
cy.get('input[placeholder="Hae"]'); // Simple search

// === TABLE ===
cy.get('[role="columnheader"]'); // Column headers
cy.get('table tbody tr'); // Table rows
cy.get('img[alt="empty"]'); // Empty state icon
cy.contains('Ei loydetty tietoja'); // "No data found"

// === VIEW TOGGLE (Tickets, Containers) ===
cy.get('input[type="radio"]'); // View mode radios
// List view:  img[alt="unordered-list"]
// Map view:   img[alt="environment"]
// Kanban view: img[alt="project"]
```

### Page-Specific Selectors

```typescript
// === LOGIN ===
cy.get('input[placeholder="Username"]');
cy.get('input[placeholder="Password"]');
cy.contains('button', 'Log in');

// === DASHBOARD ===
cy.get('iframe'); // Metabase embed

// === TICKETS ===
cy.get('input[placeholder*="tiketti astian"]'); // Ticket search
cy.get('input[placeholder="Osoitetiedot"]'); // Address search

// === CONTAINERS ===
cy.get('input[placeholder="Astian osoite"]'); // Container address search
cy.get('input[placeholder="Kiinteiston numero"]'); // Property number search
cy.get('input[placeholder="Astian ID"]'); // Container ID search

// === SETTINGS ===
cy.contains('Hei'); // Greeting
cy.contains('Jack Spinola'); // User name
cy.contains('wastehero.io'); // Company name
cy.contains('button', 'Muokkaa'); // "Edit" buttons
cy.get('img[alt="company-logo"]'); // Company logo
cy.get('input[placeholder="Search"]'); // Settings search
```

### Finnish-English Label Reference

| Finnish                 | English              | Context               |
| ----------------------- | -------------------- | --------------------- |
| Kojelauta               | Dashboard            | Page title            |
| Kaikki tiketit          | All tickets          | Tickets overview      |
| Kaikki reitit           | All routes           | Routes overview       |
| Kaikki ajoneuvot        | All vehicles         | Vehicles overview     |
| Kaikki astiat           | All containers       | Containers overview   |
| Kaikki kiinteistoryhmit | All property groups  | Property groups       |
| Analytiikkaviennit      | Analytics exports    | Data exports          |
| Asetukset               | Settings             | Settings page         |
| Asiakasviestit          | Customer messages    | Customer inbox        |
| Tketti-kanban           | Ticket kanban (typo) | Kanban board          |
| Painonvalvonta          | Weight control       | Weight control        |
| Kerayshistoria          | Collection history   | Pickup history        |
| Hae                     | Search               | Search input          |
| Nollaa kaikki           | Reset all            | Reset filters         |
| Toiminto                | Action               | Action dropdown       |
| Muokkaa                 | Edit                 | Edit button           |
| Tila                    | Status               | Column header         |
| Luotu                   | Created              | Column header         |
| Nimi                    | Name                 | Column header         |
| Jatejae                 | Waste fraction       | Column header         |
| Ei loydetty tietoja     | No data found        | Empty state           |
| Viimeiset 30 paivaa     | Last 30 days         | Date range filter     |
| Viimeiset 7 paivaa      | Last 7 days          | Date range filter     |
| Osoitetiedot            | Address details      | Address search/column |
| Jarjestelma             | System               | Settings category     |
| Alusta                  | Platform             | Settings category     |
| Integraatiot            | Integrations         | Settings category     |
| Urakoitsijat            | Contractors          | Settings category     |
| Laitteistot             | Hardware             | Settings category     |

---

## Testing Guidelines Based on Audit

### DO

1. **Use direct URL navigation** (`cy.visit('/app/...')`) for all page navigation
2. **Use text-based selectors** (`cy.contains()`) since no `data-testid` attributes exist
3. **Use Ant Design class patterns** (`[class*="ant-"]`) for component-level selectors
4. **Use `[role="menuitem"]`** for sidebar menu items
5. **Use placeholder text** for input fields (`input[placeholder="..."]`)
6. **Test toolbar presence** on every list page (standard toolbar pattern)
7. **Verify page title text** in header to confirm correct page loaded
8. **Handle empty state** since staging has no operational data
9. **Test within `main` element** scope to avoid sidebar/header interference

### DO NOT

1. **Do NOT use sidebar clicks** for navigation (BUG-002)
2. **Do NOT test Properties, Contacts, or Alerts pages** (BUG-001)
3. **Do NOT test Fleet Planning** (BUG-003 / 404)
4. **Do NOT rely on `data-testid`** attributes (none exist in the app)
5. **Do NOT use `cy.wait(ms)`** (use assertions instead)
6. **Do NOT assume English labels** (UI is Finnish)
7. **Do NOT navigate to Classic Exports via SPA** (use direct URL only)
8. **Do NOT test inside Metabase iframes** directly (cross-origin restrictions may apply)
