# UNICEF Pacific El Niño Activity Diary

This is a static, GitHub Pages–ready dashboard for the UNICEF Pacific El Niño Activity Diary workbook. It provides an overview, management signals, monthly analysis, a combined timeline/register explorer, a country-level map, live key-message resources, country response plans, a UNICEF sector response-plan funding dashboard, a complete record view, and a print-ready country Situation Report.

## Connected supporting tabs

**Country & Sector Coverage** combines Activity Diary reporting with intervention checks from the Sector Response Plan. Choose a country marker, the regional summary, or a matrix cell, then expand an activity type to see the associated entries. The map counts distinct sectors with at least one planned, not-started, ongoing, in-progress or completed activity. It separately counts sectors with no update. Samoa is shown even with no diary records. Regional and multi-country entries have their own row and are not assigned to national totals. Where the plan loads successfully, a red **No response plan** flag means there is no listed priority intervention for the area and sector; a failed plan connection shows **Plan data unavailable** instead. These are reporting and plan checks, not assessments of unmet need.

The site reads five Google Sheet tabs whenever it loads and whenever **Refresh** is selected:

- **Activity Diary**: dashboard activities and Situation Report content.
- **Key Messages** (`gid=1470373217`): `Key Messages` and `Link`; an optional `Sector` column is supported. Without a Sector value, the site infers the sector from the resource title or filename.
- **Response Plan** (`gid=542411509`): `Country` and `Response Plan Link`.
- **UNICEF Sector Response Plan** (`gid=1281880942`): sector, country, indicator, priority activity/location/group, people in need, national and UNICEF targets, age/sex breakdown, non-person target, unit cost, total funding required, and notes.
- **Emergency Declaration** (`gid=1366090099`): `Country`, `Date` and `Source`. On the Map page, declared countries receive a red marker and badge; all non-declared activity markers use UNICEF blue. Selecting a country shows the recorded declaration date and opens its source link. The same declaration date and official source are shown inside that country's Situation Report.

The `Link` and `Response Plan Link` cells may contain either a full `https://...` address or a Google Sheets hyperlink/smart chip. The site reads the cell's actual document link and never redirects these buttons to the source Google Sheet.

## Activity date range

Use **Activity date from** and **Activity date to** for an inclusive date range. The range filters the Overview, Activity timeline, Map and Situation Report. **Clear filters** resets both dates with the other dashboard filters. On **Activity timeline**, use the **Timeline / Register** switch to move between the chronological narrative and the full audit table without changing pages.

## Response Plan

Open **Response Plan** to analyse the live sector plan by sector, country, indicator and funding-data availability. Detailed records use a compact, collapsible hierarchy that can switch between **Sector → Country** and **Country → Sector**. Expand a group to see a table with indicator, target, sex-and-age breakdown and funding. Select **View more** for the priority activity, locations, priority groups, people in need, national target, unit cost and notes. The interactive pivot can switch its rows, columns and measure between country, sector, indicator, funding, targets, people in need and record counts. Missing funding values are labelled **Not reported** rather than treated as zero. Because indicator targets may refer to overlapping people, the combined target is not a unique-beneficiary count.

The header now includes the UNICEF logo. Use of the UNICEF name and logo should remain limited to an authorised UNICEF deployment and follow current organisational brand guidance.

## Important before you publish

The uploaded workbook's **Activity Diary** table is empty. The included preview uses the five rows from **Example Entries**, which the workbook marks as illustrative. The dashboard therefore displays a prominent **Demonstration** notice.

For real reporting, enter approved rows in the Excel table named `ElNinoActivityDiary` on the **Activity Diary** sheet. Do not rename that table or its 21 column headings.

## What the dashboard uses

Every workbook field is used:

| Workbook field | Where it appears |
|---|---|
| Entry ID | Record identity and detail view |
| Activity Date | Timeline, charts, table, record detail |
| Reporting Month | Record detail and monthly analysis support |
| UNICEF Sector | Filters, charts, timeline and table. The source workbook field remains `UNICEF Unit*` for compatibility. |
| Country | Filters, map, timeline, table |
| Location / Admin Area | Map popup and record detail |
| El Niño Phase | Filters, phase chart, timeline |
| Activity Type | Timeline and record detail |
| Activity Title | Cards, timeline, table, map popup |
| What Was Done? | Timeline and record detail |
| Result / Output | Latest activity cards and record detail |
| People Reached (Total) | KPI, charts, table, map popup |
| Children Reached | KPI, timeline, record detail |
| Partners | Record detail |
| Implementation Status | Filters, status badges, management signal |
| Funding Used (USD) | KPI, table, record detail |
| Challenges | Management follow-up signal and record detail |
| Next Step | Management follow-up signal and record detail |
| Evidence Link | Record detail |
| Focal Point | Record detail |
| Submission Date | Reporting-lag signal and record detail |

## Country Situation Report

Open **Situation report** in the navigation, then select one country or **All countries**. An individual-country report is grouped by UNICEF Sector. The All countries report keeps every country separate and then groups its activities by UNICEF Sector, using the hierarchy **Country → UNICEF Sector → interventions, partners, people reached/targeted, gaps and priority actions**.

The report masthead is titled **El Niño Situation Report**. When All countries is selected, the report uses a regional-overview subtitle and labels every sector row with its actual country name, for example **Fiji · UNICEF Sector**. It does not use “All countries” as a country name inside the report.

Reach labels respond to implementation status. Records that are only Planned or On Hold are shown as **people/children targeted**. Records that are only Ongoing or Completed are shown as **people/children reached**. When both groups are present, the label becomes **reached / targeted** and the card notes that reported and planned reach are combined.

Funding labels follow the same rule. Planned or On Hold records show **Funding required**; Ongoing or Completed records show **Funding used**; and a mixed selection shows **Funding used / required**.

| Situation report section | Activity Diary source |
|---|---|
| UNICEF interventions | `Activity Title*` and `What Was Done?*` |
| Partners | `Partners` |
| Number of people and children reached / targeted | `People Reached (Total)` and `Children Reached`, labelled from `Implementation Status*` |
| Gaps & priority actions | `Challenges` and `Next Step` |
| Key figures | Activities, People Reached, Children Reached, Funding Used and Implementation Status |
| Context and assurance | Country, Location, Phase, Activity Date, Submission Date and Evidence Link |

The country selector begins with **All countries** and stays synchronized with the dashboard Country filter. The dashboard's UNICEF Sector, Phase, Status and Search filters also narrow the report. Every matching activity is listed under its country and UNICEF Sector, including separate **Activity date** and **Reporting date** fields. Select **Print / Save PDF** to open the browser print window; choose **Save as PDF** to create a landscape A4 briefing page.

For countries present in the live **Emergency Declaration** tab, the report adds a red declaration notice containing the declaration date and a link to the official source.

The report is a draft synthesized from activity records, not a replacement for a validated humanitarian needs assessment. Review the generated narrative, totals, evidence and any personal information before external circulation. With many sectors or unusually long narratives, the browser may continue the report onto a second page rather than cut content.

The workbook has no latitude or longitude columns. The map therefore places activities at country centroids and shows the reported Location / Admin Area as text. To show exact locations later, add validated `Latitude` and `Longitude` columns and extend the map logic.

The map also includes a dark-blue hazard marker for the Northern Cook Islands, recording Severe Tropical Cyclone Xavier as Category 4 on 19 November 2026 with its source link. This is configured in `config.js` under `hazardEvents`.

## Response Plan: age and sex breakdown

The cards recalculate from the filtered response-plan rows. The children (under 18) and adult (18+) shares use the sum reported as girls, boys, women or men. The within-group shares use girls plus boys, or women plus men, respectively. Blanks are not treated as reported zeroes. Targets without an age/sex breakdown are excluded, and the totals are indicator targets, not unique people. Use non-overlapping age groups in the source sheet: age 18 belongs in the adult group.

## Optional current viewer count

GitHub Pages cannot calculate concurrent viewers on its own because it is a static host. The header contains a viewer-count widget that stays hidden until `viewerCounterUrl` in `config.js` points to an approved analytics endpoint. The endpoint must allow browser access and return JSON containing `active`, `viewers`, or `count`, for example `{ "active": 12 }`. Use only an organisation-approved service because visitor counting can involve IP-address or device processing.

## Part 1 — Preview it on your computer

Because browsers block some local-file data loading, use a tiny local web server instead of double-clicking `index.html`.

1. Install Python 3 from <https://www.python.org/downloads/> if it is not already installed.
2. Unzip this package.
3. Open Terminal (macOS), PowerShell (Windows), or a terminal in VS Code.
4. Change into the unzipped folder, for example:

   ```bash
   cd path/to/UNICEF_El_Nino_Activity_Diary_Site
   ```

5. Start the server:

   ```bash
   python -m http.server 8000
   ```

6. Open <http://localhost:8000> in your browser.

## Part 2 — Publish it with GitHub Pages

1. Create a free GitHub account at <https://github.com/>.
2. Select **New repository**.
3. Name it, for example, `unicef-el-nino-diary`.
4. Choose **Public** only if UNICEF has approved making the site code public. The included demonstration data are illustrative; never put confidential workbook data in `data/activities.json`.
5. Select **Create repository**.
6. Choose **Add file → Upload files**.
7. Upload the *contents* of this folder—`index.html`, `app.js`, `styles.css`, `config.js`, `README.md`, `GOOGLE_SHEETS_SETUP.md`, and the `data` folder—not a parent folder around them.
8. Commit the files to the `main` branch.
9. In the repository, open **Settings → Pages**.
10. Under **Build and deployment**, choose **Deploy from a branch**.
11. Select branch `main`, folder `/(root)`, then **Save**.
12. After a few minutes, GitHub shows a URL similar to:

    `https://YOUR-GITHUB-NAME.github.io/unicef-el-nino-diary/`

At this point the site reads the configured live Google Sheet.

## Part 3 — Google Sheets updates

The dashboard is already configured to read this workbook:

```text
https://docs.google.com/spreadsheets/d/1x0kGVCRSWDESMxIMSiLlYj6bwV217AZ_wRXRVMIPxZk/edit
```

Set the Google Sheet's General access to **Anyone with the link — Viewer**. The dashboard downloads the current workbook, reads the **Activity Diary** sheet, and refreshes every five minutes or whenever **Refresh** is selected. See [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md).

Important: link-accessible Google Sheets are not suitable for confidential or personally identifiable data. Use an authenticated internal application if UNICEF policy requires restricted access.

The site displays **UNICEF Sector** throughout. Keep the workbook header `UNICEF Unit*` unchanged because the template instructs users to preserve column names. The Excel loader also accepts `UNICEF Sector*`, `UNICEF Sectors*`, or `UNICEF Unit / Sector*` if a future workbook version uses one of those headings.

## Part 4 — Add the dashboard to a SharePoint page

1. Open the SharePoint communication or team site page.
2. Select **Edit**.
3. Select the **+** where the dashboard should appear.
4. Add the **Embed** web part.
5. Paste the GitHub Pages URL.
6. Make the web part wide or full-width if that layout is available.
7. Publish or republish the SharePoint page.

If SharePoint blocks the embedded URL, ask the site administrator to allow your `github.io` domain in SharePoint HTML Field Security. The dashboard itself no longer uses SharePoint for data.

## Regular reporting workflow

1. Staff update approved rows in the shared Google Sheet.
2. Keep one activity per row and retain the exact headers.
3. The dashboard reads the saved table after its next refresh.
4. Users can filter by UNICEF sector, country, phase, status, date-related text, partners, results, challenges, next steps, focal point, and any other field through search.
5. Select any timeline or register record to review all 21 fields.

## Files

- `index.html` — page structure
- `styles.css` — responsive UNICEF-inspired visual design
- `app.js` — analysis, timeline, map, filters, detail view, and Google Sheets sync
- `config.js` — connection settings
- `data/activities.json` — clearly labelled demonstration data only
- `GOOGLE_SHEETS_SETUP.md` — live-source setup, update steps and security notes

## Support and safety

- The dashboard's live connection is read-only; editors change data directly in Google Sheets.
- Anyone who can access the public dashboard may be able to retrieve the link-accessible source workbook.
- Do not publish personal, sensitive, or programme-confidential content without UNICEF approval.
- Review evidence URLs and personal information before enabling a public-facing deployment.
# v34 — Fiji WASH Hotspots

**To install:** Extract the ZIP and upload its contents to the GitHub Pages publishing folder (usually the existing site root). Keep `tikina-map.js` and `data/fiji-tikina.geojson` at their supplied paths. Commit together. After deployment, hard-refresh and check for **Build v44** in the footer. For a site with its own edits, compare them before replacing files.

The current assessment feed is the WASH Cluster Fiji tab (gid `455281444`). It refreshes with the dashboard and reads the spreadsheet at runtime; no assessment records are shipped in this ZIP. The current sheet has `Division`, `Province`, `Tikina`, `Community/School/HCF`, `Priority`, `Survey findings`, `List of AssessmentType values`, `Latitude` and `Longitude`. Keep these headers in a replacement feed. Division, Province (Admin 2) and Tikina (Admin 3) filters cascade.

**Public data check before deployment:** GitHub Pages runs this app in each visitor’s browser. It cannot make a raw CSV private or hide cells in the browser network request. The current feed is readable without a sign-in and includes raw coordinates, including household assessment coordinates. For public use, first create a separate, cleared export of the tab with household names, coordinates, and household-level findings removed (keep its area, priority and assessment type for counts). Also remove confidential fields from the Activity Diary public export and use a separate public workbook if the source workbook contains internal tabs. Point `googleSheets.washHotspots.dataUrl` and `sourceUrl` in `config.js` at the cleared assessment export. Do not use hidden columns/tabs as access control. If precise household data is needed operationally, keep it in a restricted system.

### Counting, mapping, and linking

- **Priority KPI cards:** Urgent or High only. Named communities/villages, schools and health facilities are deduplicated by site ID or normalized name, site type and admin area. Household figures are **assessment row counts**, not verified unique households. Verify is shown separately. Cards follow the assessment geography, site type, priority and text search filters; diary filters and the follow-up filter narrow the register/map, not the assessment KPIs.
- **Map precision:** An explicit `Publish exact point` (Yes/Approved) is needed for an exact non-household pin. Others with usable GPS are grouped to a roughly 11 km grid; approximate symbols may be offset visually to keep types selectable. Household observations use division reference markers and are grouped in the register by admin area, with no household names, coordinate points, or narrative findings shown. Unmappable or conflicting sites remain in the register. No address geocoding or estimated facility coordinates.
- **Future matching:** In the Activity Diary, enter one site per entry in `Community/School/ Health Facility Name (if Applicable)`, plus `Location / Admin Area` including a province or tikina (or optional columns `Division`, `Province`, `Tikina`). The header supports the current line break and extra spaces. For stronger matches, give the site the same optional `Site ID` in both feeds. Links are restricted to Fiji and use a unique ID or a name plus agreeing geography. Ambiguous, conflicting or absent matches stay in the review queue. To link a site outside the assessment, it needs an authoritative, approved location record; an unmatched diary name alone does not generate a pin.
- **Interpretation:** A WASH priority does not imply a response is underway. “No matched diary update” is a reporting/linkage flag, not proof of no intervention. The site details show sector, activity, phase, date and implementation status from the diary; planned entries are not counted as implemented. The original Pacific country map, plans, declarations, country/sector coverage and the Situation Report remain available. The Situation Report keeps Activity date, removes per-entry Reporting date, and shows its generated date in Fiji time.

# v36 — assessment report links and household GPS coverage

WASH Hotspots and the Fiji site map now list Power BI reports from the **Assessments / Link** tab (gid `1625158709`). The selected-location panel shows the source types reported in the assessment rows, tags findings with those types, and links to matching reports when available. KII and WAF 2022 remain identified as sources on records that cite them, even if the links tab does not contain a dedicated report.

On either Fiji map, filter **Site type → Household GPS coverage (aggregated)**. **H** marks the centre of an approximately 11 km cell with at least five distinct household GPS locations in the selected area and priority band. **H*** is a division reference point for records without usable coordinates or with too few points to show as a GPS cell. These are assessment record counts, not audited unique household totals. The precise points are not rendered or included in the ZIP. Do not publish raw household coordinates in a public feed; for public deployment use a cleared source, or keep the GPS-bearing feed and map on an access-controlled system.

# v37 — one household legend and clickable marker lists

The current build supersedes older instructions about division reference markers. Both Fiji maps use a single **Household assessments (H)** legend entry, and there are no division reference pins. Public mode still aggregates eligible GPS into approximately 11 km cells; records not shown on the map remain in the register and KPI counts. Hover over a marker for a summary and select it for the clickable list, including when only one location is listed.

Exact household GPS is available **only for an authorized, access-controlled deployment**. Keep `restrictedHouseholdDataUrl` empty on public deployments. On a genuinely restricted HTTPS host, set it in `config.js` to an authenticated, same-origin CSV endpoint that returns the full assessment feed with the same headers as the current feed. The setting selects the exact coordinates from that feed; it does not provide authentication. The host and endpoint must both enforce access; a public custom domain is not private. Verify that signed-out visitors cannot fetch the CSV. No exact coordinates or household identifiers are included in the archive. Use only a cleared feed for any public deployment.
# v38 — map selection and assessment priority

The WASH maps distinguish location type by symbol and assessment priority by color (red Urgent, orange High, blue Verify). Public household grid markers now group by Division, Province, Tikina, and priority separately. Each displayed group must meet the five-distinct-location threshold on its own. A grid marker is not a household GPS point or an administrative centroid. Co-located icons may be offset on screen so each can be selected. Small groups remain in the register.

Select a marker to filter the register to its entries; select an entry in the popup to narrow further. Household row counts then reflect the selected cell, area and priority rather than the total for the area. Clear the map selection to restore the current dashboard filters. The protected exact-GPS option is unchanged.
# v39 — restricted household cluster drill-down

When an authorized HTTPS deployment is configured with the authenticated, same-origin `restrictedHouseholdDataUrl` CSV feed, household markers start as clusters. Select a cluster to zoom into its exact recorded GPS points. Selecting a point displays its coordinates, area, priority, and record count. Repeated coordinates show one point with a count; records with missing GPS stay in the register. **Collapse GPS points** returns to the cluster view. Cluster selection continues to filter the register.

Public deployments do not expose individual GPS points or offer this drill-down. Keep the restricted setting blank on public sites and use only a cleared public feed. The ZIP does not contain raw household records.
# v40 — map and register cross-filtering

Clicking a map marker filters the register to its records. Selecting a register row isolates and zooms the map to that location or selected cluster. Clear the selection to restore the current dashboard filters. The legend includes the definitions for Urgent, High, and Verify.

The access-controlled version adds an expandable row for each household assessment in a selected GPS cluster. A GPS point filters the individual assessment rows to that coordinate, and clicking a row's coordinate focuses the map there. Records at identical coordinates remain separate assessment rows but share a map pin. The public map still shows group totals only.
# v41 — WASH priority chart

Both Fiji WASH map views show a stacked priority chart below **Selected Location**. It follows the existing filters at the top (including Division → Province → Tikina); no duplicate controls were added. The chart displays the filtered assessment scope before an individual map or register selection. It counts distinct communities/villages, schools and health facilities by their recorded site priority, and household assessment records by each record's priority. Unmapped assessments remain included if they match the page filters. The public/restricted GPS settings are unchanged.
# v42 — deploy the WASH priority chart

1. Extract the ZIP. Replace `index.html`, `styles.css`, and `wash-hotspots.js` **together** in the folder your GitHub Pages workflow actually publishes. For branch-based publishing, confirm the branch and folder in **Settings → Pages**. For an Actions-based site, update the source folder used by that workflow. Do not upload only the ZIP or put its contents in a new nested folder.
2. Keep your existing `config.js` if it contains custom feeds. No config changes are required for an existing v40 or v41 deployment.
3. After the Pages deployment finishes, hard refresh the website and confirm the footer says **Build v44**. In **WASH Hotspots**, the stacked chart appears below **Selected Location** (beside the map on desktop and below it on small screens). It follows the existing page filters.

## Fiji Tikina interventions and WASH matching (v44)

- WASH Hotspots uses the Fiji diary’s **Community/School/ Health Facility Name (if Applicable)** and the WASH sheet’s **Community/School/HCF**. A unique normalized name can match without a local admin label in the diary. Use matching names; formatting differences are normalized, but spelling differences are not guessed. Duplicate names use admin information to disambiguate when possible. Explicit conflicts and ambiguous links are not assigned.
- On **Map → Fiji · Tikina interventions**, both the counts and sector choices come from diary entries, including sites not assessed by WASH. The named location shown in the list is the diary field, and clicking an activity opens its original diary record.
- The map uses a Tikina recorded in the diary first. When it is absent, a confirmed match to a named community, school or health facility in `Hotspots_WASH` provides Division, Province and Tikina automatically. Using this geography does not add WASH assessment records to the intervention counts. Household records are not used for this lookup.
- For sites outside `Hotspots_WASH`, record **Tikina** (optional column, alias **Admin 3**), plus **Province** and **Division** when needed to distinguish duplicate names. Alternatively enter `Tikina: Ba` in **Location / Admin Area**. An optional `fijiTikinaSiteDirectory` in `config.js` can hold extra verified names. Unconfirmed entries are listed separately and not counted on the map.
- The simplified public tikina polygons are sourced from [UNOSAT’s Fiji administrative boundary layer](https://unosat-geodrr.cern.ch/data/rest/services/Hosted/FJI_Admin_HDX/FeatureServer/3) (POPGIS, Fiji Islands Bureau of Statistics, PCRAFI). Boundaries are for reference, not a facility GPS location. No WASH records or household GPS points are bundled.
4. If the footer still shows an older build or no build number, the new HTML is not being served. If it shows v42 but the chart is absent, check that `wash-hotspots.js` and `styles.css` were replaced in the same folder.

