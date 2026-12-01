# The Sunday Scroll v2.2 · Owner’s guide

**Start with the Week 12 PDF.** You can read the HTML by double-clicking it. No account, installation, API key or payment is required to review the correction. The original issue went live December 1, 2026 at 8 AM Eastern. The supplied revision was prepared that morning. If you publish later, enter the actual correction date when staging.

## What went wrong

The public report returned HTTP 200 and identified itself as 2026 Week 12. Its own footer dates generation to 13:00:42 UTC and identifies its commentary as template-based. The public league endpoint confirmed final week 12 and a successful refresh at 13:15:30 UTC. The code on GitHub used the same report and sync functions as the handoff. Its published homepage differed, so this package starts from the actual main tree (29af99da0358dcf2d4093a5a2be5133f8531a9e0). The supplied build log records compilation and earlier tests. Private runtime logs and Blob contents were unavailable.

| Desk | Week 11 benchmark | December 1 original | Revised Week 12 |
|---|---|---|---|
| Front page | Illustrated feature, historical stakes, teasers | One predetermined biggest-margin lead | Opening-day rematch, forecast accountability and a twelve-club score graphic |
| Games | A story about both sides of each pairing | Six scoreboard rows | Six reported stories and six box scores |
| People and decisions | Awards, player focus, bench context | Starter, bench and lineup tables | Gibbs feature, Milton counterfactual, awards and two player registers |
| Race and franchises | Standings, postseason implications, power discussion, equal franchise files | Combined standings/power table | Updated simulation, prior/current power ranks, twelve columns and form strips |
| Next week and dynasty | Six previews, draft board and long view | No preview desk or draft board | Six previews, three rounds of pick ownership and transaction reporting |
| Presentation | Eleven designed pages, supplied photography | Continuous statistical web page | Nine Letter pages with mobile layout, original graphics and no recycled game photos |

The existing scheduler skips editions that already have a report key. Deploying new code alone cannot correct a published issue.

## What the data represents

The public issue is preserved as served in editorial/week12/original-served.html. Netlify can add markup in transit. The correction command independently archives the exact original HTML **from the production Blob** before approval. The file called backup-reconstruction.json is the public HQ snapshot from 8:15 AM Eastern, fifteen minutes after press time. It is distinct from the inaccessible private backup. Independent Sleeper Week 12 scores and pairing IDs, twelve official records and PF totals, the transaction leg, next-week pairings and traded picks agreed with the working evidence. The program reconciles PA and all completed regular-season games as well. Next-week data was used only for scheduled opponents. The corrected issue uses the current weekly roster name for the down arrow, identified by stable roster ID with last week’s Njigba please.

Source endpoints under https://api.sleeper.app/v1/league/1312450168351641600 include /matchups/12, /matchups/13, /rosters, /transactions/12 and /traded_picks. Week 11 forecasts come from page 8 of the supplied balanced edition. The historical champions were checked against the 2024 and 2025 winners brackets and owner directory. Weekly playoff estimates use 5,000 seeded simulations rather than the earlier 50,000. Treat small differences and rounded zeroes with care. No one supplied a verified photograph from Week 12.

## Put the changes on a review branch

1. Open https://github.com/tfitzpatrick-shoough/FredCo-Dynasty. Click the branch selector showing **main**, type **sunday-scroll-v2-2**, and choose **Create branch from main**. Confirm the branch selector now says **sunday-scroll-v2-2**.
2. On your computer, extract **FDL_v2_2_changed_files.zip**. Open the extracted folder. It contains files such as package.json and folders such as lib and editorial. The full source ZIP is a backup for Linux or another case-sensitive filesystem. The repository already contains both Index.html and index.html, so the changed-files ZIP is the reliable Windows upload.
3. On the review branch choose **Add file → Upload files**. Drag the *contents* of the extracted folder onto GitHub, preserving the directories. Confirm paths include **netlify/functions/editor-background.mjs** and **lib/newsroom.mjs**. Use the commit message **Stage Sunday Scroll editorial upgrade**. Commit to the review branch.
4. Open **Compare & pull request** with base **main**. The branch may generate a Netlify Deploy Preview if that feature is enabled. Opening a PR is optional until you authorize any associated preview build. Leave production-scoped settings unset during review. Check the build log for passing tests and all functions packaged.
5. In the preview check homepage navigation, mobile layout, historical 2024 and 2025 pages, report archive, download button and special-edition navigation. Preview stores can be separate. The standalone Week 12 files let you review the newspaper independently.
6. **Merging the pull request deploys the existing Netlify project.** Do this only after approving production deployment. In Netlify open **fredco-dynasty2024 → Deploys**, verify the expected Git commit and a Published deploy. Build command is npm test && npm run build, publish folder public, functions folder netlify/functions. Use Node 22.17 or newer in the 22.x line. No new site is needed.

## Publish the Week 12 correction after approval

These steps use your own computer and your existing Netlify account. A production code deployment and approval of a specific edition are separate actions. This procedure checks the protected backup before any public switch.

1. Install Node.js 22.17+ or 24 LTS from https://nodejs.org/. To get a writable local copy on Windows, extract **only the changed-files ZIP** into a new folder and work there for the correction commands. It includes all new code; additionally copy the unchanged **lib/analysis.mjs**, **lib/engine.mjs** and **lib/seed.mjs** from the full source ZIP into its lib folder. Alternatively use the full source on a case-sensitive filesystem.
2. Open that folder in File Explorer, type **powershell** in the address bar, and press Enter. Run the following to install the pinned dependencies.

~~~powershell
npm.cmd ci
~~~

3. In the existing Netlify project's configuration, copy its **Project ID**. In your Netlify user settings open **Applications → Personal access tokens** and create a temporary token for your account. In PowerShell run the following. Enter the values when prompted. The secret input is masked. Keep the token local.

~~~powershell
$env:NETLIFY_SITE_ID = Read-Host "Existing Netlify Project ID"
$secureToken = Read-Host "Netlify token" -AsSecureString
$env:NETLIFY_AUTH_TOKEN = [System.Net.NetworkCredential]::new("", $secureToken).Password
node scripts/correction.mjs inspect 2026 12
~~~

4. Stage the issue, replacing the correction date with its actual date. This creates a private immutable version and writes a **staged-…html** file beside the command. The original stays public. If the protected backup differs from the reviewed facts, the command stops. Compare desk-packet.json to editorial/week12/packet.json and reconcile any changed facts or names before approving revised copy.

~~~powershell
node scripts/correction.mjs stage 2026 12 editorial/week12/copy.json "December 1, 2026 • Revised December 1, 2026"
~~~

5. Open the staged HTML, print preview at **Letter**, default scale and browser headers/footers off. Read all nine pages. Compare the scorelines, coverage, headline and revision date. Copy the 64-character review digest printed in the terminal.
6. **Only when you approve this exact issue**, enter the digest when prompted.

~~~powershell
$digest = Read-Host "Reviewed edition digest"
node scripts/correction.mjs approve 2026 12 $digest
~~~

7. Open the existing report URL below in a private window. Verify the headline **The second-best score in Frederick lost by 86**, the revised date, the 246.64–160.74 final and Print/Save as PDF. Also check the HQ download link. An older response can survive its original one-hour cache lifetime. Try a fresh query parameter such as &verify=2 and recheck the ordinary URL before declaring success.

https://fredco-dynasty2024.netlify.app/.netlify/functions/report?year=2026&week=12

8. If the displayed issue is wrong and you authorize restoring the prior version, run **node scripts/correction.mjs rollback 2026 12** and verify the original headline at the same URL. This switches the version pointer. It preserves archived HTML, review metadata and original data backup. To undo the application release separately, restore the previous deploy in Netlify and revert the merge in GitHub before the next deployment.
9. Close PowerShell and revoke the temporary Netlify token.

## Choose the future writing mode

**Manual, with zero OpenAI API charges.** Leave the editorial variables unset. The normal sync freezes new verified weekly inputs. Use the inspect command with the desired year and week to export desk-packet.json. Use the editable editorial/CHARTER.md, editorial/DESK.md and Week 11 benchmark to write articles in the same JSON structure as Week 12. Use one game and preview key per actual pairing and one beat key per roster ID. Review locally with the following command, then stage and approve using that week's numbers. For a first publication, the report is created once at the existing URL. The Week 12 rollback example applies to corrections of existing editions.

~~~powershell
node scripts/preview.mjs desk-packet.json desk-copy.json review.html "Your actual publication date"
~~~

**Paid drafting, only after you approve billing.** ChatGPT Plus and API billing are separate. Create a project on https://platform.openai.com/, enable billing, check your access to gpt-4.1-2025-04-14 and create a project API key. Set project usage alerts. Netlify usage depends on your own plan. Estimate two model calls per issue, one for writing and one for copy editing. At $2 per million input tokens and $8 per million output tokens, 35,000 input plus 6,000 output across both calls costs $0.118; 65,000 input plus 9,000 output costs $0.202. Seventeen comparable issues would cost about $2.01–$3.43 for text generation. Actual usage varies. This estimate is not a billing cap. Each call caps output at 8,500 tokens and rejects oversized inputs.

In **Netlify → fredco-dynasty2024 → Project configuration → Environment variables**, choose **Add a variable** for each of these. Select **Functions** scope where offered and set values **only for Production**. Mark secret values sensitive. Changes require a new approved deploy.

| Variable | Value |
|---|---|
| OPENAI_API_KEY | The project API key, entered directly in Netlify |
| EDITOR_TRIGGER | A new random password of at least 32 characters from your password manager |
| FDL_EDITORIAL_PRODUCTION | yes |
| EDITOR_MODE | draft for the first live trial |

The scheduled function checks every 15 minutes. On Tuesdays it may prepare the final current issue from 7 AM Eastern. The worker requests structured JSON, runs an article-by-article editorial audit, checks required coverage, escapes text, renders a PDF and checks mobile widths and printed page count. The schedule can release an approved-by-policy, ready issue at the first run at or after **8 AM America/New_York**. Delayed data, a failed proof or a delayed platform invocation can delay publication. In **draft** mode it stops before public release. Use inspect and review desk-copy.json, then stage and approve manually. For **unattended publication**, explicitly approve the model, budget and quality of the trial, then change EDITOR_MODE to **auto** and authorize a new deployment. This allows release of an already prepared, passing current draft. Turning the variable back to manual/off takes effect with the next deploy.

Runtime status and audit are available via the inspect command. The worker claims each week once before submitting paid work. A timeout or interrupted response holds the issue; repeated scheduler invocations cannot submit a second paid attempt for that week. A stuck writing state is visible via inspect. Finish a held issue manually using the existing input and staging procedure. Successful automated drafts also keep a private PDF proof at editorial/YEAR-WEEK/proof.pdf in the existing Blob store. An unready issue never replaces the previous good edition with template text.

Official references: https://developers.openai.com/api/docs/models/gpt-4.1 · https://developers.openai.com/api/docs/guides/structured-outputs · https://help.openai.com/en/articles/8156019 · https://docs.netlify.com/build/functions/configuration/ · https://docs.netlify.com/build/functions/environment-variables/

## Acceptance and limits

The newsroom separates calculated facts from authored copy. Regular-season records and PF/PA reconcile to official rosters. Power uses the existing all-play method. Input validation, escaping, concurrency controls and print checks are deterministic. The second model's factual and editorial judgment can still miss an error. Use the first real draft as an editorial acceptance test, especially for playoff bracket labels, year transitions and changes in franchise names.

The supplied PDF and HTML passed local print and responsive checks at 320, 390, 768 and 1280 px. Tests exercise archived data, DST, all four special-edition generators, correction and rollback, API errors, concurrent writers and timed publication. Model calls in the tests are mocked. Background functions have a documented 15-minute execution limit; scheduled functions have 30 seconds. Long writing and print work run in the background. The account's function packaging, memory, billing, real-model prose, secrets, protected Blob contents and production switch still require the approved deployment/trial. The live stats snapshot showed no special-edition Blob entries at retrieval; the existing embedded historical archive and special-edition code are preserved.

## Release inventory

The changed-files ZIP uses these exact repository paths. The full ZIP also contains every file from the verified GitHub tree.

- IMPLEMENTATION.md
- editorial/CHARTER.md
- editorial/DESK.md
- editorial/The_Sunday_Scroll_Week_11_Balanced_Photo_Edition.pdf
- editorial/week12/backup-reconstruction.json
- editorial/week12/copy.json
- editorial/week12/matchups.json
- editorial/week12/matchups_13.json
- editorial/week12/original-served.html
- editorial/week12/packet.json
- editorial/week12/rosters.json
- editorial/week12/traded_picks.json
- editorial/week12/transactions.json
- lib/corrections.mjs
- lib/editor-job.mjs
- lib/newsroom.mjs
- lib/press.mjs
- lib/proof.mjs
- lib/weekly-cycle.mjs
- netlify/functions/editor-background.mjs
- netlify/functions/report.mjs
- netlify/functions/sync.mjs
- netlify.toml
- package-lock.json
- package.json
- scripts/correction.mjs
- scripts/preview.mjs
- tests/weekly.test.mjs

Final local run: 21 tests passed, zero failed. All six functions packaged.
